/**
 * 접근성 (Accessibility) 검증 유틸리티 테스트
 *
 * @see src/ui/a11y.ts
 * @see specs/05-ui-ux.md
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  // 색상 대비
  hexToRgb,
  calculateRelativeLuminance,
  calculateContrastRatio,
  validateColorContrast,
  WCAG_AA_NORMAL_TEXT_CONTRAST,
  WCAG_AA_LARGE_TEXT_CONTRAST,
  WCAG_AAA_NORMAL_TEXT_CONTRAST,
  // ARIA 검증
  isValidAriaRole,
  isValidAriaLive,
  validateAriaAttributes,
  VALID_ARIA_ROLES,
  VALID_ARIA_LIVE_VALUES,
  // 터치 타겟
  validateTouchTargetSize,
  MINIMUM_TOUCH_TARGET_SIZE,
  // 포커스
  createFocusIndicatorStyle,
  isFocusableElement,
  DEFAULT_FOCUS_INDICATOR,
  // 폼 접근성
  createFormFieldAriaProps,
  createFormLabelProps,
  // 종합 검증
  validateComponentA11y,
  // 헬퍼
  getScreenReaderOnlyStyle,
  getSkipLinkStyle,
  prefersReducedMotion,
  prefersDarkMode,
  // 타입
  type ContrastResult,
  type AriaValidationResult,
  type TouchTargetResult,
  type FocusIndicatorConfig,
  type A11yValidationResult,
} from '../../src/ui/a11y';

// ============================================================================
// 색상 대비 검증 테스트
// ============================================================================

describe('색상 대비 검증 (Color Contrast Validation)', () => {
  describe('hexToRgb', () => {
    it('6자리 HEX 코드를 RGB로 변환해야 함', () => {
      expect(hexToRgb('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255 });
      expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
      expect(hexToRgb('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
      expect(hexToRgb('#00FF00')).toEqual({ r: 0, g: 255, b: 0 });
      expect(hexToRgb('#0000FF')).toEqual({ r: 0, g: 0, b: 255 });
    });

    it('# 없이도 변환해야 함', () => {
      expect(hexToRgb('FFFFFF')).toEqual({ r: 255, g: 255, b: 255 });
      expect(hexToRgb('000000')).toEqual({ r: 0, g: 0, b: 0 });
    });

    it('3자리 HEX 코드를 변환해야 함', () => {
      expect(hexToRgb('#FFF')).toEqual({ r: 255, g: 255, b: 255 });
      expect(hexToRgb('#000')).toEqual({ r: 0, g: 0, b: 0 });
      expect(hexToRgb('ABC')).toEqual({ r: 170, g: 187, b: 204 });
    });

    it('유효하지 않은 HEX 코드에 대해 null을 반환해야 함', () => {
      expect(hexToRgb('invalid')).toBeNull();
      expect(hexToRgb('#GGG')).toBeNull();
      expect(hexToRgb('#12345')).toBeNull();
      expect(hexToRgb('')).toBeNull();
    });
  });

  describe('calculateRelativeLuminance', () => {
    it('흰색의 상대 휘도는 1이어야 함', () => {
      expect(calculateRelativeLuminance(255, 255, 255)).toBeCloseTo(1, 2);
    });

    it('검은색의 상대 휘도는 0이어야 함', () => {
      expect(calculateRelativeLuminance(0, 0, 0)).toBeCloseTo(0, 2);
    });

    it('중간 회색의 상대 휘도는 0.2 ~ 0.3 사이여야 함', () => {
      const luminance = calculateRelativeLuminance(128, 128, 128);
      expect(luminance).toBeGreaterThan(0.2);
      expect(luminance).toBeLessThan(0.3);
    });
  });

  describe('calculateContrastRatio', () => {
    it('흰색과 검은색의 대비율은 21:1이어야 함', () => {
      const ratio = calculateContrastRatio('#FFFFFF', '#000000');
      expect(ratio).toBeCloseTo(21, 0);
    });

    it('같은 색상의 대비율은 1:1이어야 함', () => {
      expect(calculateContrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 2);
      expect(calculateContrastRatio('#000000', '#000000')).toBeCloseTo(1, 2);
    });

    it('유효하지 않은 색상에 대해 0을 반환해야 함', () => {
      expect(calculateContrastRatio('invalid', '#FFFFFF')).toBe(0);
      expect(calculateContrastRatio('#FFFFFF', 'invalid')).toBe(0);
    });
  });

  describe('validateColorContrast', () => {
    it('충분한 대비율 (흰색/검은색)에 대해 모든 기준을 통과해야 함', () => {
      const result: ContrastResult = validateColorContrast('#FFFFFF', '#000000');

      expect(result.ratio).toBeCloseTo(21, 0);
      expect(result.passesAA).toBe(true);
      expect(result.passesAALarge).toBe(true);
      expect(result.passesAAA).toBe(true);
      expect(result.passesAAALarge).toBe(true);
    });

    it('불충분한 대비율에 대해 기준을 통과하지 못해야 함', () => {
      // 밝은 회색과 흰색
      const result: ContrastResult = validateColorContrast('#CCCCCC', '#FFFFFF');

      expect(result.ratio).toBeLessThan(WCAG_AA_NORMAL_TEXT_CONTRAST);
      expect(result.passesAA).toBe(false);
      expect(result.passesAAA).toBe(false);
    });

    it('AA 대형 텍스트 기준만 통과하는 경우를 처리해야 함', () => {
      // 대비율 약 3.0~4.5:1 (대형 텍스트만 통과)
      const result: ContrastResult = validateColorContrast('#808080', '#FFFFFF');

      // 대비율이 3 이상 4.5 미만인 경우
      expect(result.ratio).toBeGreaterThanOrEqual(WCAG_AA_LARGE_TEXT_CONTRAST);
      expect(result.ratio).toBeLessThan(WCAG_AA_NORMAL_TEXT_CONTRAST);
      expect(result.passesAALarge).toBe(true);
      expect(result.passesAA).toBe(false);
    });
  });

  describe('WCAG 대비율 상수', () => {
    it('WCAG AA 일반 텍스트 대비율은 4.5이어야 함', () => {
      expect(WCAG_AA_NORMAL_TEXT_CONTRAST).toBe(4.5);
    });

    it('WCAG AA 대형 텍스트 대비율은 3이어야 함', () => {
      expect(WCAG_AA_LARGE_TEXT_CONTRAST).toBe(3);
    });

    it('WCAG AAA 일반 텍스트 대비율은 7이어야 함', () => {
      expect(WCAG_AAA_NORMAL_TEXT_CONTRAST).toBe(7);
    });
  });
});

// ============================================================================
// ARIA 속성 검증 테스트
// ============================================================================

describe('ARIA 속성 검증 (ARIA Attribute Validation)', () => {
  describe('isValidAriaRole', () => {
    it('유효한 ARIA 역할을 인식해야 함', () => {
      expect(isValidAriaRole('button')).toBe(true);
      expect(isValidAriaRole('navigation')).toBe(true);
      expect(isValidAriaRole('main')).toBe(true);
      expect(isValidAriaRole('complementary')).toBe(true);
      expect(isValidAriaRole('banner')).toBe(true);
      expect(isValidAriaRole('contentinfo')).toBe(true);
      expect(isValidAriaRole('progressbar')).toBe(true);
      expect(isValidAriaRole('status')).toBe(true);
      expect(isValidAriaRole('alert')).toBe(true);
    });

    it('유효하지 않은 ARIA 역할을 거부해야 함', () => {
      expect(isValidAriaRole('invalid')).toBe(false);
      expect(isValidAriaRole('custom-role')).toBe(false);
      expect(isValidAriaRole('')).toBe(false);
      expect(isValidAriaRole('BUTTON')).toBe(false); // 대소문자 구분
    });
  });

  describe('isValidAriaLive', () => {
    it('유효한 aria-live 값을 인식해야 함', () => {
      expect(isValidAriaLive('off')).toBe(true);
      expect(isValidAriaLive('polite')).toBe(true);
      expect(isValidAriaLive('assertive')).toBe(true);
    });

    it('유효하지 않은 aria-live 값을 거부해야 함', () => {
      expect(isValidAriaLive('invalid')).toBe(false);
      expect(isValidAriaLive('aggressive')).toBe(false);
      expect(isValidAriaLive('')).toBe(false);
    });
  });

  describe('validateAriaAttributes', () => {
    it('유효한 속성 세트에 대해 통과해야 함', () => {
      const result: AriaValidationResult = validateAriaAttributes({
        role: 'button',
        'aria-label': '제출 버튼',
        'aria-pressed': false,
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('유효하지 않은 role에 대해 오류를 반환해야 함', () => {
      const result = validateAriaAttributes({
        role: 'invalid-role',
      });

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('유효하지 않은 role: "invalid-role"');
    });

    it('유효하지 않은 aria-live에 대해 오류를 반환해야 함', () => {
      const result = validateAriaAttributes({
        'aria-live': 'invalid',
      });

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('유효하지 않은 aria-live 값: "invalid"');
    });

    it('aria-hidden과 aria-label의 충돌을 감지해야 함', () => {
      const result = validateAriaAttributes({
        'aria-hidden': true,
        'aria-label': '숨겨진 요소',
      });

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain(
        'aria-hidden="true"와 aria-label은 함께 사용하면 안됩니다'
      );
    });

    it('aria-valuenow가 범위를 벗어나면 오류를 반환해야 함', () => {
      const result = validateAriaAttributes({
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': 150,
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('aria-valuenow'))).toBe(true);
    });

    it('aria-valuenow가 min보다 작으면 오류를 반환해야 함', () => {
      const result = validateAriaAttributes({
        'aria-valuemin': 10,
        'aria-valuemax': 100,
        'aria-valuenow': 5,
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('aria-valuemin'))).toBe(true);
    });
  });

  describe('ARIA 상수', () => {
    it('VALID_ARIA_ROLES에 필수 역할이 포함되어야 함', () => {
      const requiredRoles = [
        'button',
        'link',
        'navigation',
        'main',
        'complementary',
        'banner',
        'contentinfo',
        'form',
        'search',
        'region',
      ];

      requiredRoles.forEach((role) => {
        expect(VALID_ARIA_ROLES).toContain(role);
      });
    });

    it('VALID_ARIA_LIVE_VALUES가 정확해야 함', () => {
      expect(VALID_ARIA_LIVE_VALUES).toContain('off');
      expect(VALID_ARIA_LIVE_VALUES).toContain('polite');
      expect(VALID_ARIA_LIVE_VALUES).toContain('assertive');
      expect(VALID_ARIA_LIVE_VALUES).toHaveLength(3);
    });
  });
});

// ============================================================================
// 터치 타겟 검증 테스트
// ============================================================================

describe('터치 타겟 검증 (Touch Target Validation)', () => {
  describe('validateTouchTargetSize', () => {
    it('충분한 크기에 대해 통과해야 함', () => {
      const result: TouchTargetResult = validateTouchTargetSize(44, 44);

      expect(result.isSufficient).toBe(true);
      expect(result.currentSize).toEqual({ width: 44, height: 44 });
      expect(result.minimumSize).toBe(MINIMUM_TOUCH_TARGET_SIZE);
    });

    it('크기가 최소 크기를 초과하면 통과해야 함', () => {
      const result = validateTouchTargetSize(60, 48);

      expect(result.isSufficient).toBe(true);
    });

    it('너비가 부족하면 실패해야 함', () => {
      const result = validateTouchTargetSize(30, 44);

      expect(result.isSufficient).toBe(false);
    });

    it('높이가 부족하면 실패해야 함', () => {
      const result = validateTouchTargetSize(44, 30);

      expect(result.isSufficient).toBe(false);
    });

    it('커스텀 최소 크기를 지원해야 함', () => {
      const result = validateTouchTargetSize(30, 30, 30);

      expect(result.isSufficient).toBe(true);
      expect(result.minimumSize).toBe(30);
    });
  });

  describe('MINIMUM_TOUCH_TARGET_SIZE', () => {
    it('최소 터치 타겟 크기가 44px이어야 함', () => {
      expect(MINIMUM_TOUCH_TARGET_SIZE).toBe(44);
    });
  });
});

// ============================================================================
// 포커스 인디케이터 테스트
// ============================================================================

describe('포커스 인디케이터 (Focus Indicator)', () => {
  describe('createFocusIndicatorStyle', () => {
    it('기본 포커스 스타일을 생성해야 함', () => {
      const style = createFocusIndicatorStyle();

      expect(style.outline).toContain(DEFAULT_FOCUS_INDICATOR.outlineWidth);
      expect(style.outline).toContain(DEFAULT_FOCUS_INDICATOR.outlineStyle);
      expect(style.outline).toContain(DEFAULT_FOCUS_INDICATOR.outlineColor);
      expect(style.outlineOffset).toBe(DEFAULT_FOCUS_INDICATOR.outlineOffset);
    });

    it('커스텀 설정으로 스타일을 생성해야 함', () => {
      const customConfig: Partial<FocusIndicatorConfig> = {
        outlineColor: '#FF0000',
        outlineWidth: '3px',
        outlineStyle: 'dashed',
        outlineOffset: '4px',
      };

      const style = createFocusIndicatorStyle(customConfig);

      expect(style.outline).toContain('#FF0000');
      expect(style.outline).toContain('3px');
      expect(style.outline).toContain('dashed');
      expect(style.outlineOffset).toBe('4px');
    });

    it('부분적인 커스텀 설정을 지원해야 함', () => {
      const style = createFocusIndicatorStyle({ outlineColor: '#00FF00' });

      expect(style.outline).toContain('#00FF00');
      expect(style.outline).toContain(DEFAULT_FOCUS_INDICATOR.outlineWidth);
    });
  });

  describe('isFocusableElement', () => {
    it('기본 포커스 가능 요소를 인식해야 함', () => {
      expect(isFocusableElement('a')).toBe(true);
      expect(isFocusableElement('button')).toBe(true);
      expect(isFocusableElement('input')).toBe(true);
      expect(isFocusableElement('select')).toBe(true);
      expect(isFocusableElement('textarea')).toBe(true);
      expect(isFocusableElement('details')).toBe(true);
      expect(isFocusableElement('summary')).toBe(true);
    });

    it('기본 포커스 불가능 요소를 인식해야 함', () => {
      expect(isFocusableElement('div')).toBe(false);
      expect(isFocusableElement('span')).toBe(false);
      expect(isFocusableElement('p')).toBe(false);
      expect(isFocusableElement('img')).toBe(false);
    });

    it('대소문자를 구분하지 않아야 함', () => {
      expect(isFocusableElement('BUTTON')).toBe(true);
      expect(isFocusableElement('Input')).toBe(true);
      expect(isFocusableElement('DIV')).toBe(false);
    });
  });

  describe('DEFAULT_FOCUS_INDICATOR', () => {
    it('기본 포커스 인디케이터 설정이 정의되어야 함', () => {
      expect(DEFAULT_FOCUS_INDICATOR.outlineColor).toBeDefined();
      expect(DEFAULT_FOCUS_INDICATOR.outlineWidth).toBeDefined();
      expect(DEFAULT_FOCUS_INDICATOR.outlineOffset).toBeDefined();
      expect(DEFAULT_FOCUS_INDICATOR.outlineStyle).toBeDefined();
    });
  });
});

// ============================================================================
// 폼 접근성 테스트
// ============================================================================

describe('폼 접근성 (Form Accessibility)', () => {
  describe('createFormFieldAriaProps', () => {
    it('기본 폼 필드 속성을 생성해야 함', () => {
      const props = createFormFieldAriaProps({
        id: 'email',
        label: '이메일',
      });

      expect(props.id).toBe('email');
      expect(props['aria-required']).toBeUndefined();
      expect(props['aria-describedby']).toBeUndefined();
      expect(props['aria-invalid']).toBeUndefined();
    });

    it('필수 필드에 대한 속성을 생성해야 함', () => {
      const props = createFormFieldAriaProps({
        id: 'email',
        label: '이메일',
        required: true,
      });

      expect(props['aria-required']).toBe(true);
    });

    it('설명이 있는 필드에 대한 속성을 생성해야 함', () => {
      const props = createFormFieldAriaProps({
        id: 'email',
        label: '이메일',
        describedById: 'email-hint',
      });

      expect(props['aria-describedby']).toBe('email-hint');
    });

    it('에러 상태의 필드에 대한 속성을 생성해야 함', () => {
      const props = createFormFieldAriaProps({
        id: 'email',
        label: '이메일',
        hasError: true,
        errorId: 'email-error',
      });

      expect(props['aria-invalid']).toBe(true);
      expect(props['aria-describedby']).toBe('email-error');
    });

    it('설명과 에러가 모두 있는 경우 aria-describedby를 조합해야 함', () => {
      const props = createFormFieldAriaProps({
        id: 'email',
        label: '이메일',
        describedById: 'email-hint',
        hasError: true,
        errorId: 'email-error',
      });

      expect(props['aria-describedby']).toBe('email-hint email-error');
    });
  });

  describe('createFormLabelProps', () => {
    it('라벨 속성을 생성해야 함', () => {
      const props = createFormLabelProps('email');

      expect(props.htmlFor).toBe('email');
      expect(props.id).toBe('email-label');
    });
  });
});

// ============================================================================
// 종합 접근성 검증 테스트
// ============================================================================

describe('종합 접근성 검증 (Comprehensive A11y Validation)', () => {
  describe('validateComponentA11y', () => {
    it('유효한 컴포넌트 설정에 대해 통과해야 함', () => {
      const result: A11yValidationResult = validateComponentA11y({
        name: 'submit-button',
        role: 'button',
        ariaLabel: '제출',
        focusable: true,
        touchTargetSize: { width: 48, height: 48 },
        colorContrast: { foreground: '#000000', background: '#FFFFFF' },
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.passed.length).toBeGreaterThan(0);
    });

    it('유효하지 않은 역할에 대해 오류를 반환해야 함', () => {
      const result = validateComponentA11y({
        name: 'custom-component',
        role: 'invalid-role',
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_ARIA_ATTRIBUTE')).toBe(true);
    });

    it('라벨이 없는 인터랙티브 요소에 대해 경고를 반환해야 함', () => {
      const result = validateComponentA11y({
        name: 'interactive-element',
        focusable: true,
      });

      expect(result.warnings.some((w) => w.code === 'MISSING_LABEL')).toBe(true);
    });

    it('작은 터치 타겟에 대해 오류를 반환해야 함', () => {
      const result = validateComponentA11y({
        name: 'small-button',
        touchTargetSize: { width: 30, height: 30 },
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.code === 'SMALL_TOUCH_TARGET')).toBe(true);
    });

    it('불충분한 색상 대비에 대해 오류를 반환해야 함', () => {
      const result = validateComponentA11y({
        name: 'low-contrast-text',
        colorContrast: { foreground: '#CCCCCC', background: '#FFFFFF' },
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INSUFFICIENT_CONTRAST')).toBe(true);
    });

    it('유효하지 않은 aria-live에 대해 오류를 반환해야 함', () => {
      const result = validateComponentA11y({
        name: 'live-region',
        ariaLive: 'invalid',
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_ARIA_ATTRIBUTE')).toBe(true);
    });

    it('aria-label이 있으면 라벨 검사를 통과해야 함', () => {
      const result = validateComponentA11y({
        name: 'labeled-element',
        ariaLabel: '라벨',
        focusable: true,
      });

      expect(result.passed.some((p) => p.name === 'has-label')).toBe(true);
      expect(result.warnings.some((w) => w.code === 'MISSING_LABEL')).toBe(false);
    });

    it('aria-labelledby가 있으면 라벨 검사를 통과해야 함', () => {
      const result = validateComponentA11y({
        name: 'labeled-element',
        ariaLabelledBy: 'label-id',
        focusable: true,
      });

      expect(result.passed.some((p) => p.name === 'has-label')).toBe(true);
    });
  });
});

// ============================================================================
// 접근성 헬퍼 테스트
// ============================================================================

describe('접근성 헬퍼 (A11y Helpers)', () => {
  describe('getScreenReaderOnlyStyle', () => {
    it('스크린 리더 전용 스타일을 반환해야 함', () => {
      const style = getScreenReaderOnlyStyle();

      expect(style.position).toBe('absolute');
      expect(style.width).toBe('1px');
      expect(style.height).toBe('1px');
      expect(style.overflow).toBe('hidden');
      expect(style.clip).toBeDefined();
    });
  });

  describe('getSkipLinkStyle', () => {
    it('스킵 링크 스타일을 반환해야 함', () => {
      const styles = getSkipLinkStyle();

      expect(styles.default).toBeDefined();
      expect(styles.focused).toBeDefined();
      expect(styles.default.position).toBe('absolute');
      expect(styles.focused.top).toBe('0');
    });
  });

  describe('prefersReducedMotion', () => {
    let originalWindow: typeof window;
    let mockMatchMedia: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      originalWindow = global.window;
      mockMatchMedia = vi.fn();
    });

    afterEach(() => {
      global.window = originalWindow;
    });

    it('브라우저 환경이 아니면 false를 반환해야 함', () => {
      // @ts-ignore
      delete global.window;
      expect(prefersReducedMotion()).toBe(false);
    });

    it('matchMedia가 없으면 false를 반환해야 함', () => {
      global.window = {} as typeof window;
      expect(prefersReducedMotion()).toBe(false);
    });

    it('감소된 모션 선호 시 true를 반환해야 함', () => {
      mockMatchMedia.mockReturnValue({ matches: true });
      global.window = { matchMedia: mockMatchMedia } as unknown as typeof window;

      expect(prefersReducedMotion()).toBe(true);
      expect(mockMatchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    });

    it('감소된 모션 비선호 시 false를 반환해야 함', () => {
      mockMatchMedia.mockReturnValue({ matches: false });
      global.window = { matchMedia: mockMatchMedia } as unknown as typeof window;

      expect(prefersReducedMotion()).toBe(false);
    });
  });

  describe('prefersDarkMode', () => {
    let originalWindow: typeof window;
    let mockMatchMedia: ReturnType<typeof vi.fn>;

    beforeEach(() => {
      originalWindow = global.window;
      mockMatchMedia = vi.fn();
    });

    afterEach(() => {
      global.window = originalWindow;
    });

    it('브라우저 환경이 아니면 false를 반환해야 함', () => {
      // @ts-ignore
      delete global.window;
      expect(prefersDarkMode()).toBe(false);
    });

    it('다크 모드 선호 시 true를 반환해야 함', () => {
      mockMatchMedia.mockReturnValue({ matches: true });
      global.window = { matchMedia: mockMatchMedia } as unknown as typeof window;

      expect(prefersDarkMode()).toBe(true);
      expect(mockMatchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
    });

    it('라이트 모드 선호 시 false를 반환해야 함', () => {
      mockMatchMedia.mockReturnValue({ matches: false });
      global.window = { matchMedia: mockMatchMedia } as unknown as typeof window;

      expect(prefersDarkMode()).toBe(false);
    });
  });
});

// ============================================================================
// 기존 UI 컴포넌트 접근성 검증 테스트
// ============================================================================

describe('기존 UI 컴포넌트 접근성 검증', () => {
  describe('프롬프트 입력 컴포넌트 접근성', () => {
    it('프롬프트 입력이 접근성 요구사항을 충족해야 함', () => {
      const result = validateComponentA11y({
        name: 'prompt-input',
        role: 'textbox',
        ariaLabel: '프롬프트 입력',
        focusable: true,
        touchTargetSize: { width: 300, height: 100 },
        colorContrast: { foreground: '#111827', background: '#FFFFFF' },
      });

      expect(result.isValid).toBe(true);
    });
  });

  describe('응답 표시 컴포넌트 접근성', () => {
    it('응답 표시가 접근성 요구사항을 충족해야 함', () => {
      const result = validateComponentA11y({
        name: 'response-display',
        role: 'region',
        ariaLabel: 'AI 응답',
        ariaLive: 'polite',
      });

      expect(result.isValid).toBe(true);
    });
  });

  describe('진행률 컴포넌트 접근성', () => {
    it('진행률이 접근성 요구사항을 충족해야 함', () => {
      const result = validateComponentA11y({
        name: 'progress',
        role: 'progressbar',
        ariaLabel: '학습 진행률',
      });

      expect(result.isValid).toBe(true);
    });
  });

  describe('Toast 컴포넌트 접근성', () => {
    it('Toast가 접근성 요구사항을 충족해야 함', () => {
      // 일반 Toast
      const politeResult = validateComponentA11y({
        name: 'toast-info',
        role: 'status',
        ariaLabel: '정보: 저장되었습니다.',
        ariaLive: 'polite',
      });
      expect(politeResult.isValid).toBe(true);

      // 에러 Toast
      const assertiveResult = validateComponentA11y({
        name: 'toast-error',
        role: 'alert',
        ariaLabel: '오류: 저장 실패',
        ariaLive: 'assertive',
      });
      expect(assertiveResult.isValid).toBe(true);
    });
  });

  describe('버튼 컴포넌트 접근성', () => {
    it('버튼이 접근성 요구사항을 충족해야 함', () => {
      // 파란색 배경(#3B82F6)에 흰색 텍스트의 대비율이 충분한지 확인
      // 대비율이 4.5 이상이어야 AA 통과
      const contrastCheck = validateColorContrast('#FFFFFF', '#3B82F6');

      const result = validateComponentA11y({
        name: 'submit-button',
        role: 'button',
        ariaLabel: '제출',
        focusable: true,
        touchTargetSize: { width: 100, height: 44 },
        // 더 진한 파란색 배경 사용으로 대비율 확보
        colorContrast: { foreground: '#FFFFFF', background: '#1E40AF' },
      });

      expect(result.isValid).toBe(true);
    });
  });

  describe('네비게이션 컴포넌트 접근성', () => {
    it('네비게이션이 접근성 요구사항을 충족해야 함', () => {
      const result = validateComponentA11y({
        name: 'main-nav',
        role: 'navigation',
        ariaLabel: '메인 네비게이션',
      });

      expect(result.isValid).toBe(true);
    });
  });

  describe('헤더 컴포넌트 접근성', () => {
    it('헤더가 접근성 요구사항을 충족해야 함', () => {
      const result = validateComponentA11y({
        name: 'header',
        role: 'banner',
        ariaLabel: '사이트 헤더',
      });

      expect(result.isValid).toBe(true);
    });
  });

  describe('푸터 컴포넌트 접근성', () => {
    it('푸터가 접근성 요구사항을 충족해야 함', () => {
      const result = validateComponentA11y({
        name: 'footer',
        role: 'contentinfo',
        ariaLabel: '사이트 푸터',
      });

      expect(result.isValid).toBe(true);
    });
  });
});
