/**
 * 접근성 (Accessibility) 검증 유틸리티
 *
 * WCAG 2.1 AA 준수를 위한 접근성 검증 유틸리티 함수들입니다.
 * 색상 대비, 키보드 네비게이션, 스크린 리더 호환성 등을 검증합니다.
 *
 * @see specs/05-ui-ux.md
 */

// ============================================================================
// 타입 정의 (Types)
// ============================================================================

/**
 * 접근성 검증 결과
 */
export interface A11yValidationResult {
  /** 유효 여부 */
  isValid: boolean;
  /** 오류 목록 */
  errors: A11yError[];
  /** 경고 목록 */
  warnings: A11yWarning[];
  /** 통과한 검사 항목 */
  passed: A11yCheck[];
}

/**
 * 접근성 오류
 */
export interface A11yError {
  /** 오류 코드 */
  code: A11yErrorCode;
  /** 오류 메시지 */
  message: string;
  /** 영향받는 요소 설명 */
  element?: string;
  /** WCAG 기준 */
  wcagCriteria?: string;
  /** 해결 방법 제안 */
  suggestion?: string;
}

/**
 * 접근성 경고
 */
export interface A11yWarning {
  /** 경고 코드 */
  code: string;
  /** 경고 메시지 */
  message: string;
  /** 영향받는 요소 설명 */
  element?: string;
}

/**
 * 통과한 접근성 검사
 */
export interface A11yCheck {
  /** 검사 이름 */
  name: string;
  /** 설명 */
  description: string;
}

/**
 * 접근성 오류 코드
 */
export type A11yErrorCode =
  | 'MISSING_ALT_TEXT'
  | 'MISSING_LABEL'
  | 'INSUFFICIENT_CONTRAST'
  | 'MISSING_FOCUS_INDICATOR'
  | 'INVALID_ARIA_ATTRIBUTE'
  | 'MISSING_ARIA_LABEL'
  | 'INVALID_HEADING_ORDER'
  | 'MISSING_SKIP_LINK'
  | 'SMALL_TOUCH_TARGET'
  | 'MISSING_FORM_LABEL';

/**
 * 색상 대비 결과
 */
export interface ContrastResult {
  /** 대비율 */
  ratio: number;
  /** AA 통과 (일반 텍스트) */
  passesAA: boolean;
  /** AA 통과 (대형 텍스트) */
  passesAALarge: boolean;
  /** AAA 통과 (일반 텍스트) */
  passesAAA: boolean;
  /** AAA 통과 (대형 텍스트) */
  passesAAALarge: boolean;
}

/**
 * ARIA 속성 검증 결과
 */
export interface AriaValidationResult {
  /** 유효 여부 */
  isValid: boolean;
  /** 오류 목록 */
  errors: string[];
}

/**
 * 터치 타겟 크기 검증 결과
 */
export interface TouchTargetResult {
  /** 충분한 크기 여부 */
  isSufficient: boolean;
  /** 현재 크기 */
  currentSize: { width: number; height: number };
  /** 최소 권장 크기 */
  minimumSize: number;
}

/**
 * 포커스 인디케이터 설정
 */
export interface FocusIndicatorConfig {
  /** 아웃라인 색상 */
  outlineColor: string;
  /** 아웃라인 너비 */
  outlineWidth: string;
  /** 아웃라인 오프셋 */
  outlineOffset: string;
  /** 아웃라인 스타일 */
  outlineStyle: 'solid' | 'dashed' | 'dotted';
}

// ============================================================================
// 상수 (Constants)
// ============================================================================

/**
 * WCAG 2.1 AA 최소 대비율 (일반 텍스트)
 */
export const WCAG_AA_NORMAL_TEXT_CONTRAST = 4.5;

/**
 * WCAG 2.1 AA 최소 대비율 (대형 텍스트: 18pt 이상 또는 14pt 볼드 이상)
 */
export const WCAG_AA_LARGE_TEXT_CONTRAST = 3;

/**
 * WCAG 2.1 AAA 최소 대비율 (일반 텍스트)
 */
export const WCAG_AAA_NORMAL_TEXT_CONTRAST = 7;

/**
 * WCAG 2.1 AAA 최소 대비율 (대형 텍스트)
 */
export const WCAG_AAA_LARGE_TEXT_CONTRAST = 4.5;

/**
 * 최소 터치 타겟 크기 (px)
 */
export const MINIMUM_TOUCH_TARGET_SIZE = 44;

/**
 * 기본 포커스 인디케이터 설정
 */
export const DEFAULT_FOCUS_INDICATOR: FocusIndicatorConfig = {
  outlineColor: '#3B82F6',
  outlineWidth: '2px',
  outlineOffset: '2px',
  outlineStyle: 'solid',
};

/**
 * 유효한 ARIA 역할
 */
export const VALID_ARIA_ROLES = [
  'alert',
  'alertdialog',
  'application',
  'article',
  'banner',
  'button',
  'cell',
  'checkbox',
  'columnheader',
  'combobox',
  'complementary',
  'contentinfo',
  'definition',
  'dialog',
  'directory',
  'document',
  'feed',
  'figure',
  'form',
  'grid',
  'gridcell',
  'group',
  'heading',
  'img',
  'link',
  'list',
  'listbox',
  'listitem',
  'log',
  'main',
  'marquee',
  'math',
  'menu',
  'menubar',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'navigation',
  'none',
  'note',
  'option',
  'presentation',
  'progressbar',
  'radio',
  'radiogroup',
  'region',
  'row',
  'rowgroup',
  'rowheader',
  'scrollbar',
  'search',
  'searchbox',
  'separator',
  'slider',
  'spinbutton',
  'status',
  'switch',
  'tab',
  'table',
  'tablist',
  'tabpanel',
  'term',
  'textbox',
  'timer',
  'toolbar',
  'tooltip',
  'tree',
  'treegrid',
  'treeitem',
] as const;

/**
 * 유효한 aria-live 값
 */
export const VALID_ARIA_LIVE_VALUES = ['off', 'polite', 'assertive'] as const;

// ============================================================================
// 색상 대비 검증 (Color Contrast Validation)
// ============================================================================

/**
 * HEX 색상을 RGB로 변환
 *
 * @param hex - HEX 색상 코드 (예: '#FFFFFF' 또는 'FFFFFF')
 * @returns RGB 객체
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  // # 제거
  const cleanHex = hex.replace('#', '');

  // 3자리 HEX 처리
  const fullHex =
    cleanHex.length === 3
      ? cleanHex
          .split('')
          .map((c) => c + c)
          .join('')
      : cleanHex;

  // 유효성 검사
  if (fullHex.length !== 6) {
    return null;
  }

  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);

  if (!result) {
    return null;
  }

  return {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16),
  };
}

/**
 * 상대 휘도 계산 (WCAG 2.1 공식)
 *
 * @param r - 빨강 값 (0-255)
 * @param g - 초록 값 (0-255)
 * @param b - 파랑 값 (0-255)
 * @returns 상대 휘도 (0-1)
 */
export function calculateRelativeLuminance(r: number, g: number, b: number): number {
  // sRGB를 선형 RGB로 변환
  const [R, G, B] = [r, g, b].map((v) => {
    const srgb = v / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });

  // 상대 휘도 계산
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/**
 * 두 색상 간의 대비율 계산 (WCAG 2.1)
 *
 * @param foreground - 전경색 HEX 코드
 * @param background - 배경색 HEX 코드
 * @returns 대비율 (1:1 ~ 21:1)
 */
export function calculateContrastRatio(foreground: string, background: string): number {
  const fgRgb = hexToRgb(foreground);
  const bgRgb = hexToRgb(background);

  if (!fgRgb || !bgRgb) {
    return 0;
  }

  const fgLuminance = calculateRelativeLuminance(fgRgb.r, fgRgb.g, fgRgb.b);
  const bgLuminance = calculateRelativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);

  const lighter = Math.max(fgLuminance, bgLuminance);
  const darker = Math.min(fgLuminance, bgLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * 색상 대비 검증
 *
 * @param foreground - 전경색 HEX 코드
 * @param background - 배경색 HEX 코드
 * @returns 대비 검증 결과
 */
export function validateColorContrast(foreground: string, background: string): ContrastResult {
  const ratio = calculateContrastRatio(foreground, background);

  return {
    ratio: Math.round(ratio * 100) / 100,
    passesAA: ratio >= WCAG_AA_NORMAL_TEXT_CONTRAST,
    passesAALarge: ratio >= WCAG_AA_LARGE_TEXT_CONTRAST,
    passesAAA: ratio >= WCAG_AAA_NORMAL_TEXT_CONTRAST,
    passesAAALarge: ratio >= WCAG_AAA_LARGE_TEXT_CONTRAST,
  };
}

// ============================================================================
// ARIA 속성 검증 (ARIA Attribute Validation)
// ============================================================================

/**
 * ARIA 역할 유효성 검증
 *
 * @param role - 검증할 역할
 * @returns 유효 여부
 */
export function isValidAriaRole(role: string): boolean {
  return VALID_ARIA_ROLES.includes(role as (typeof VALID_ARIA_ROLES)[number]);
}

/**
 * aria-live 값 유효성 검증
 *
 * @param value - 검증할 값
 * @returns 유효 여부
 */
export function isValidAriaLive(value: string): boolean {
  return VALID_ARIA_LIVE_VALUES.includes(value as (typeof VALID_ARIA_LIVE_VALUES)[number]);
}

/**
 * ARIA 속성 세트 검증
 *
 * @param attributes - ARIA 속성 객체
 * @returns 검증 결과
 */
export function validateAriaAttributes(
  attributes: Record<string, string | boolean | number>
): AriaValidationResult {
  const errors: string[] = [];

  for (const [key, value] of Object.entries(attributes)) {
    // role 검증
    if (key === 'role' && typeof value === 'string' && !isValidAriaRole(value)) {
      errors.push(`유효하지 않은 role: "${value}"`);
    }

    // aria-live 검증
    if (key === 'aria-live' && typeof value === 'string' && !isValidAriaLive(value)) {
      errors.push(`유효하지 않은 aria-live 값: "${value}"`);
    }

    // aria-hidden과 aria-label 충돌 검증
    if (key === 'aria-hidden' && value === true && attributes['aria-label']) {
      errors.push('aria-hidden="true"와 aria-label은 함께 사용하면 안됩니다');
    }

    // aria-labelledby와 aria-label 중복 검증 (경고 수준)
    // 둘 다 있는 것은 허용되지만 aria-labelledby가 우선함

    // aria-valuemin, aria-valuemax, aria-valuenow 관계 검증
    if (key === 'aria-valuenow') {
      const min = attributes['aria-valuemin'];
      const max = attributes['aria-valuemax'];
      const now = value as number;

      if (typeof min === 'number' && now < min) {
        errors.push(`aria-valuenow(${now})가 aria-valuemin(${min})보다 작습니다`);
      }
      if (typeof max === 'number' && now > max) {
        errors.push(`aria-valuenow(${now})가 aria-valuemax(${max})보다 큽니다`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// ============================================================================
// 터치 타겟 검증 (Touch Target Validation)
// ============================================================================

/**
 * 터치 타겟 크기 검증
 *
 * @param width - 너비 (px)
 * @param height - 높이 (px)
 * @param minimumSize - 최소 크기 (기본: 44px)
 * @returns 검증 결과
 */
export function validateTouchTargetSize(
  width: number,
  height: number,
  minimumSize: number = MINIMUM_TOUCH_TARGET_SIZE
): TouchTargetResult {
  const isSufficient = width >= minimumSize && height >= minimumSize;

  return {
    isSufficient,
    currentSize: { width, height },
    minimumSize,
  };
}

// ============================================================================
// 포커스 인디케이터 (Focus Indicator)
// ============================================================================

/**
 * 포커스 인디케이터 스타일 생성
 *
 * @param config - 포커스 인디케이터 설정
 * @returns CSS 스타일 객체
 */
export function createFocusIndicatorStyle(
  config: Partial<FocusIndicatorConfig> = {}
): Record<string, string> {
  const finalConfig = { ...DEFAULT_FOCUS_INDICATOR, ...config };

  return {
    outline: `${finalConfig.outlineWidth} ${finalConfig.outlineStyle} ${finalConfig.outlineColor}`,
    outlineOffset: finalConfig.outlineOffset,
  };
}

/**
 * 포커스 가능 요소 확인
 *
 * 주어진 태그가 기본적으로 포커스 가능한지 확인합니다.
 *
 * @param tagName - HTML 태그 이름
 * @returns 포커스 가능 여부
 */
export function isFocusableElement(tagName: string): boolean {
  const focusableElements = [
    'a',
    'button',
    'input',
    'select',
    'textarea',
    'details',
    'summary',
  ];

  return focusableElements.includes(tagName.toLowerCase());
}

// ============================================================================
// 폼 접근성 검증 (Form Accessibility)
// ============================================================================

/**
 * 폼 필드 접근성 설정
 */
export interface FormFieldA11yConfig {
  /** 필드 ID */
  id: string;
  /** 라벨 텍스트 */
  label: string;
  /** 필수 여부 */
  required?: boolean;
  /** 설명 텍스트 ID */
  describedById?: string;
  /** 에러 메시지 ID */
  errorId?: string;
  /** 현재 에러 상태 */
  hasError?: boolean;
}

/**
 * 폼 필드 ARIA 속성 생성
 *
 * @param config - 폼 필드 설정
 * @returns ARIA 속성 객체
 */
export function createFormFieldAriaProps(
  config: FormFieldA11yConfig
): Record<string, string | boolean> {
  const props: Record<string, string | boolean> = {
    id: config.id,
  };

  // 필수 필드
  if (config.required) {
    props['aria-required'] = true;
  }

  // 설명 연결
  const describedByIds: string[] = [];

  if (config.describedById) {
    describedByIds.push(config.describedById);
  }

  if (config.hasError && config.errorId) {
    describedByIds.push(config.errorId);
  }

  if (describedByIds.length > 0) {
    props['aria-describedby'] = describedByIds.join(' ');
  }

  // 에러 상태
  if (config.hasError) {
    props['aria-invalid'] = true;
  }

  return props;
}

/**
 * 폼 라벨 속성 생성
 *
 * @param forId - 연결할 입력 필드 ID
 * @returns 라벨 속성 객체
 */
export function createFormLabelProps(forId: string): Record<string, string> {
  return {
    htmlFor: forId,
    id: `${forId}-label`,
  };
}

// ============================================================================
// 접근성 검증 종합 (Comprehensive A11y Validation)
// ============================================================================

/**
 * 컴포넌트 접근성 설정
 */
export interface ComponentA11yConfig {
  /** 컴포넌트 이름 */
  name: string;
  /** 역할 */
  role?: string;
  /** aria-label */
  ariaLabel?: string;
  /** aria-labelledby */
  ariaLabelledBy?: string;
  /** aria-describedby */
  ariaDescribedBy?: string;
  /** aria-live */
  ariaLive?: string;
  /** 터치 타겟 크기 */
  touchTargetSize?: { width: number; height: number };
  /** 색상 대비 */
  colorContrast?: { foreground: string; background: string };
  /** 포커스 가능 여부 */
  focusable?: boolean;
}

/**
 * 컴포넌트 접근성 검증
 *
 * @param config - 컴포넌트 접근성 설정
 * @returns 검증 결과
 */
export function validateComponentA11y(config: ComponentA11yConfig): A11yValidationResult {
  const errors: A11yError[] = [];
  const warnings: A11yWarning[] = [];
  const passed: A11yCheck[] = [];

  // 역할 검증
  if (config.role) {
    if (isValidAriaRole(config.role)) {
      passed.push({
        name: 'valid-role',
        description: `유효한 ARIA 역할: ${config.role}`,
      });
    } else {
      errors.push({
        code: 'INVALID_ARIA_ATTRIBUTE',
        message: `유효하지 않은 ARIA 역할: ${config.role}`,
        element: config.name,
        wcagCriteria: 'WCAG 4.1.2',
        suggestion: '유효한 WAI-ARIA 역할을 사용하세요.',
      });
    }
  }

  // aria-label 또는 aria-labelledby 검증
  if (!config.ariaLabel && !config.ariaLabelledBy) {
    // 인터랙티브 요소는 라벨이 필요
    if (config.focusable) {
      warnings.push({
        code: 'MISSING_LABEL',
        message: '인터랙티브 요소에 라벨이 없습니다.',
        element: config.name,
      });
    }
  } else {
    passed.push({
      name: 'has-label',
      description: 'aria-label 또는 aria-labelledby가 설정되어 있습니다.',
    });
  }

  // aria-live 검증
  if (config.ariaLive) {
    if (isValidAriaLive(config.ariaLive)) {
      passed.push({
        name: 'valid-aria-live',
        description: `유효한 aria-live 값: ${config.ariaLive}`,
      });
    } else {
      errors.push({
        code: 'INVALID_ARIA_ATTRIBUTE',
        message: `유효하지 않은 aria-live 값: ${config.ariaLive}`,
        element: config.name,
        wcagCriteria: 'WCAG 4.1.3',
        suggestion: '"off", "polite", 또는 "assertive"를 사용하세요.',
      });
    }
  }

  // 터치 타겟 크기 검증
  if (config.touchTargetSize) {
    const touchResult = validateTouchTargetSize(
      config.touchTargetSize.width,
      config.touchTargetSize.height
    );

    if (touchResult.isSufficient) {
      passed.push({
        name: 'touch-target-size',
        description: `터치 타겟 크기가 충분합니다: ${config.touchTargetSize.width}x${config.touchTargetSize.height}px`,
      });
    } else {
      errors.push({
        code: 'SMALL_TOUCH_TARGET',
        message: `터치 타겟 크기가 너무 작습니다: ${config.touchTargetSize.width}x${config.touchTargetSize.height}px`,
        element: config.name,
        wcagCriteria: 'WCAG 2.5.5',
        suggestion: `최소 ${MINIMUM_TOUCH_TARGET_SIZE}x${MINIMUM_TOUCH_TARGET_SIZE}px 이상으로 설정하세요.`,
      });
    }
  }

  // 색상 대비 검증
  if (config.colorContrast) {
    const contrastResult = validateColorContrast(
      config.colorContrast.foreground,
      config.colorContrast.background
    );

    if (contrastResult.passesAA) {
      passed.push({
        name: 'color-contrast',
        description: `색상 대비율이 충분합니다: ${contrastResult.ratio}:1`,
      });
    } else {
      errors.push({
        code: 'INSUFFICIENT_CONTRAST',
        message: `색상 대비율이 부족합니다: ${contrastResult.ratio}:1 (최소 ${WCAG_AA_NORMAL_TEXT_CONTRAST}:1 필요)`,
        element: config.name,
        wcagCriteria: 'WCAG 1.4.3',
        suggestion: '전경색과 배경색의 대비를 높이세요.',
      });
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    passed,
  };
}

// ============================================================================
// 접근성 헬퍼 (A11y Helpers)
// ============================================================================

/**
 * 스크린 리더 전용 텍스트 스타일
 *
 * 시각적으로는 숨기되 스크린 리더는 읽을 수 있는 스타일입니다.
 *
 * @returns CSS 스타일 객체
 */
export function getScreenReaderOnlyStyle(): Record<string, string> {
  return {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: '0',
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: '0',
  };
}

/**
 * 스킵 네비게이션 링크 스타일
 *
 * 평소에는 숨겨져 있다가 포커스 시 나타나는 스타일입니다.
 *
 * @returns CSS 스타일 객체
 */
export function getSkipLinkStyle(): {
  default: Record<string, string>;
  focused: Record<string, string>;
} {
  return {
    default: {
      position: 'absolute',
      top: '-40px',
      left: '0',
      backgroundColor: '#000000',
      color: '#FFFFFF',
      padding: '8px',
      zIndex: '100',
      transition: 'top 0.2s ease',
    },
    focused: {
      top: '0',
    },
  };
}

/**
 * 감소된 모션 환경 확인
 *
 * 사용자가 감소된 모션을 선호하는지 확인합니다.
 *
 * @returns 감소된 모션 선호 여부
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }

  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * 다크 모드 환경 확인
 *
 * 사용자가 다크 모드를 선호하는지 확인합니다.
 *
 * @returns 다크 모드 선호 여부
 */
export function prefersDarkMode(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

// ============================================================================
// 기본 내보내기
// ============================================================================

export default {
  // 색상 대비
  hexToRgb,
  calculateRelativeLuminance,
  calculateContrastRatio,
  validateColorContrast,
  // ARIA 검증
  isValidAriaRole,
  isValidAriaLive,
  validateAriaAttributes,
  // 터치 타겟
  validateTouchTargetSize,
  // 포커스
  createFocusIndicatorStyle,
  isFocusableElement,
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
};
