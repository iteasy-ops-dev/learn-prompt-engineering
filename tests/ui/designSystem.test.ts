/**
 * 디자인 시스템 기초 테스트
 * - 디자인 토큰 정의 검증
 * - 테마 설정 검증
 * - 유틸리티 함수 검증
 */

import { describe, it, expect } from 'vitest';
import {
  colors,
  typography,
  spacing,
  breakpoints,
  transitions,
  shadows,
  borderRadius,
  DesignTokens,
  getCssVariable,
  generateCssVariables,
  getResponsiveValue,
} from '../../src/ui/designSystem';

describe('DesignSystem', () => {
  describe('Colors', () => {
    it('should have primary colors defined', () => {
      expect(colors.primary).toBeDefined();
      expect(colors.primary.main).toBe('#3B82F6');
      expect(colors.primary.hover).toBe('#2563EB');
      expect(colors.primary.light).toBe('#DBEAFE');
    });

    it('should have status colors defined', () => {
      expect(colors.status).toBeDefined();
      expect(colors.status.success).toBe('#10B981');
      expect(colors.status.warning).toBe('#F59E0B');
      expect(colors.status.error).toBe('#EF4444');
      expect(colors.status.info).toBe('#6366F1');
    });

    it('should have neutral colors defined', () => {
      expect(colors.neutral).toBeDefined();
      expect(colors.neutral['50']).toBe('#F9FAFB');
      expect(colors.neutral['100']).toBe('#F3F4F6');
      expect(colors.neutral['200']).toBe('#E5E7EB');
      expect(colors.neutral['500']).toBe('#6B7280');
      expect(colors.neutral['700']).toBe('#374151');
      expect(colors.neutral['900']).toBe('#111827');
    });

    it('should have background colors defined', () => {
      expect(colors.background).toBeDefined();
      expect(colors.background.primary).toBe('#FFFFFF');
      expect(colors.background.secondary).toBe('#F9FAFB');
      expect(colors.background.code).toBe('#1F2937');
    });
  });

  describe('Typography', () => {
    it('should have font families defined', () => {
      expect(typography.fontFamily).toBeDefined();
      expect(typography.fontFamily.sans).toContain('Pretendard');
      expect(typography.fontFamily.mono).toContain('JetBrains Mono');
    });

    it('should have font sizes defined', () => {
      expect(typography.fontSize).toBeDefined();
      expect(typography.fontSize.xs).toBe('0.75rem');
      expect(typography.fontSize.sm).toBe('0.875rem');
      expect(typography.fontSize.base).toBe('1rem');
      expect(typography.fontSize.lg).toBe('1.125rem');
      expect(typography.fontSize.xl).toBe('1.25rem');
      expect(typography.fontSize['2xl']).toBe('1.5rem');
      expect(typography.fontSize['3xl']).toBe('1.875rem');
    });

    it('should have line heights defined', () => {
      expect(typography.lineHeight).toBeDefined();
      expect(typography.lineHeight.tight).toBe('1.25');
      expect(typography.lineHeight.normal).toBe('1.5');
      expect(typography.lineHeight.relaxed).toBe('1.75');
    });

    it('should have font weights defined', () => {
      expect(typography.fontWeight).toBeDefined();
      expect(typography.fontWeight.normal).toBe('400');
      expect(typography.fontWeight.medium).toBe('500');
      expect(typography.fontWeight.semibold).toBe('600');
      expect(typography.fontWeight.bold).toBe('700');
    });
  });

  describe('Spacing', () => {
    it('should have spacing scale defined', () => {
      expect(spacing).toBeDefined();
      expect(spacing['1']).toBe('0.25rem');
      expect(spacing['2']).toBe('0.5rem');
      expect(spacing['3']).toBe('0.75rem');
      expect(spacing['4']).toBe('1rem');
      expect(spacing['6']).toBe('1.5rem');
      expect(spacing['8']).toBe('2rem');
      expect(spacing['12']).toBe('3rem');
    });

    it('should have zero spacing', () => {
      expect(spacing['0']).toBe('0');
    });
  });

  describe('Breakpoints', () => {
    it('should have breakpoints defined', () => {
      expect(breakpoints).toBeDefined();
      expect(breakpoints.sm).toBe('640px');
      expect(breakpoints.md).toBe('768px');
      expect(breakpoints.lg).toBe('1024px');
      expect(breakpoints.xl).toBe('1280px');
    });
  });

  describe('Transitions', () => {
    it('should have transition durations defined', () => {
      expect(transitions).toBeDefined();
      expect(transitions.fast).toBe('150ms ease');
      expect(transitions.base).toBe('200ms ease');
      expect(transitions.slow).toBe('300ms ease');
    });
  });

  describe('Shadows', () => {
    it('should have shadow styles defined', () => {
      expect(shadows).toBeDefined();
      expect(shadows.sm).toBeDefined();
      expect(shadows.md).toBeDefined();
      expect(shadows.lg).toBeDefined();
      expect(shadows.none).toBe('none');
    });
  });

  describe('BorderRadius', () => {
    it('should have border radius values defined', () => {
      expect(borderRadius).toBeDefined();
      expect(borderRadius.none).toBe('0');
      expect(borderRadius.sm).toBe('0.125rem');
      expect(borderRadius.md).toBe('0.375rem');
      expect(borderRadius.lg).toBe('0.5rem');
      expect(borderRadius.xl).toBe('0.75rem');
      expect(borderRadius['2xl']).toBe('1rem');
      expect(borderRadius.full).toBe('9999px');
    });

    it('should have default card border radius (12px)', () => {
      // 12px = 0.75rem = xl
      expect(borderRadius.xl).toBe('0.75rem');
    });
  });

  describe('DesignTokens Type', () => {
    it('should export a complete DesignTokens type', () => {
      const tokens: DesignTokens = {
        colors,
        typography,
        spacing,
        breakpoints,
        transitions,
        shadows,
        borderRadius,
      };

      expect(tokens.colors).toBeDefined();
      expect(tokens.typography).toBeDefined();
      expect(tokens.spacing).toBeDefined();
      expect(tokens.breakpoints).toBeDefined();
      expect(tokens.transitions).toBeDefined();
      expect(tokens.shadows).toBeDefined();
      expect(tokens.borderRadius).toBeDefined();
    });
  });

  describe('getCssVariable', () => {
    it('should convert token path to CSS variable name', () => {
      expect(getCssVariable('colors.primary.main')).toBe('var(--colors-primary-main)');
      expect(getCssVariable('spacing.4')).toBe('var(--spacing-4)');
      expect(getCssVariable('typography.fontSize.lg')).toBe('var(--typography-fontSize-lg)');
    });
  });

  describe('generateCssVariables', () => {
    it('should generate CSS variables string from tokens', () => {
      const cssVars = generateCssVariables();

      // 기본 색상 변수 확인
      expect(cssVars).toContain('--colors-primary-main: #3B82F6');
      expect(cssVars).toContain('--colors-status-success: #10B981');

      // 타이포그래피 변수 확인
      expect(cssVars).toContain('--typography-fontSize-base: 1rem');

      // 간격 변수 확인
      expect(cssVars).toContain('--spacing-4: 1rem');

      // 브레이크포인트 변수 확인
      expect(cssVars).toContain('--breakpoints-md: 768px');
    });

    it('should generate valid CSS root selector', () => {
      const cssVars = generateCssVariables();
      expect(cssVars).toMatch(/^:root\s*\{/);
      expect(cssVars).toMatch(/\}$/);
    });
  });

  describe('getResponsiveValue', () => {
    it('should return value for matching breakpoint', () => {
      const values = {
        base: '100%',
        md: '50%',
        lg: '33%',
      };

      // 기본값
      expect(getResponsiveValue(values, 'base')).toBe('100%');
      // md 브레이크포인트
      expect(getResponsiveValue(values, 'md')).toBe('50%');
      // lg 브레이크포인트
      expect(getResponsiveValue(values, 'lg')).toBe('33%');
    });

    it('should fallback to smaller breakpoint if not defined', () => {
      const values = {
        base: '100%',
        lg: '33%',
      };

      // sm은 정의되지 않았으므로 base로 폴백
      expect(getResponsiveValue(values, 'sm')).toBe('100%');
      // md도 정의되지 않았으므로 base로 폴백
      expect(getResponsiveValue(values, 'md')).toBe('100%');
    });

    it('should return base value for xl if not defined', () => {
      const values = {
        base: '100%',
      };

      expect(getResponsiveValue(values, 'xl')).toBe('100%');
    });
  });
});

describe('Layout Constants', () => {
  it('should export layout constants', async () => {
    const { layout } = await import('../../src/ui/designSystem');

    expect(layout).toBeDefined();
    expect(layout.header.height).toBe('64px');
    expect(layout.sidebar.width).toBe('280px');
    expect(layout.content.maxWidth).toBe('1200px');
  });
});

describe('Component Defaults', () => {
  it('should export component default styles', async () => {
    const { componentDefaults } = await import('../../src/ui/designSystem');

    expect(componentDefaults).toBeDefined();
    expect(componentDefaults.card).toBeDefined();
    expect(componentDefaults.card.borderRadius).toBe('0.75rem'); // 12px
    expect(componentDefaults.button).toBeDefined();
    expect(componentDefaults.input).toBeDefined();
  });
});

describe('Accessibility', () => {
  it('should have focus ring styles', async () => {
    const { focusRing } = await import('../../src/ui/designSystem');

    expect(focusRing).toBeDefined();
    expect(focusRing.default).toBeDefined();
    expect(focusRing.offset).toBeDefined();
  });

  it('should have minimum touch target size', async () => {
    const { a11y } = await import('../../src/ui/designSystem');

    expect(a11y).toBeDefined();
    expect(a11y.minTouchTarget).toBe('44px');
  });
});
