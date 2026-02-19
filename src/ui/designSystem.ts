/**
 * 디자인 시스템 기초 설정
 *
 * 이 파일은 애플리케이션 전체에서 사용되는 디자인 토큰을 정의합니다.
 * 색상, 타이포그래피, 간격, 브레이크포인트 등의 일관된 스타일링을 위한
 * 기초 설정을 제공합니다.
 *
 * @see specs/05-ui-ux.md
 */

// ============================================================================
// 색상 시스템 (Color System)
// ============================================================================

/**
 * Primary 색상 - 메인 브랜드 색상
 */
export const primaryColors = {
  main: '#3B82F6',
  hover: '#2563EB',
  light: '#DBEAFE',
} as const;

/**
 * Status 색상 - 상태 표시용 색상
 */
export const statusColors = {
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#6366F1',
} as const;

/**
 * Neutral 색상 - 그레이스케일
 */
export const neutralColors = {
  '50': '#F9FAFB',
  '100': '#F3F4F6',
  '200': '#E5E7EB',
  '500': '#6B7280',
  '700': '#374151',
  '900': '#111827',
} as const;

/**
 * Background 색상 - 배경용 색상
 */
export const backgroundColors = {
  primary: '#FFFFFF',
  secondary: '#F9FAFB',
  code: '#1F2937',
} as const;

/**
 * 전체 색상 시스템
 */
export const colors = {
  primary: primaryColors,
  status: statusColors,
  neutral: neutralColors,
  background: backgroundColors,
} as const;

export type Colors = typeof colors;

// ============================================================================
// 타이포그래피 (Typography)
// ============================================================================

/**
 * 폰트 패밀리
 */
export const fontFamily = {
  sans: "'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  mono: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
} as const;

/**
 * 폰트 크기
 */
export const fontSize = {
  xs: '0.75rem', // 12px
  sm: '0.875rem', // 14px
  base: '1rem', // 16px
  lg: '1.125rem', // 18px
  xl: '1.25rem', // 20px
  '2xl': '1.5rem', // 24px
  '3xl': '1.875rem', // 30px
} as const;

/**
 * 줄 높이
 */
export const lineHeight = {
  tight: '1.25',
  normal: '1.5',
  relaxed: '1.75',
} as const;

/**
 * 폰트 두께
 */
export const fontWeight = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

/**
 * 전체 타이포그래피 시스템
 */
export const typography = {
  fontFamily,
  fontSize,
  lineHeight,
  fontWeight,
} as const;

export type Typography = typeof typography;

// ============================================================================
// 간격 시스템 (Spacing)
// ============================================================================

/**
 * 간격 스케일 (4px 기준)
 */
export const spacing = {
  '0': '0',
  '1': '0.25rem', // 4px
  '2': '0.5rem', // 8px
  '3': '0.75rem', // 12px
  '4': '1rem', // 16px
  '5': '1.25rem', // 20px
  '6': '1.5rem', // 24px
  '8': '2rem', // 32px
  '10': '2.5rem', // 40px
  '12': '3rem', // 48px
  '16': '4rem', // 64px
  '20': '5rem', // 80px
  '24': '6rem', // 96px
} as const;

export type Spacing = typeof spacing;

// ============================================================================
// 브레이크포인트 (Breakpoints)
// ============================================================================

/**
 * 반응형 디자인을 위한 브레이크포인트
 */
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
} as const;

export type Breakpoints = typeof breakpoints;
export type BreakpointKey = keyof Breakpoints | 'base';

// ============================================================================
// 트랜지션 (Transitions)
// ============================================================================

/**
 * 애니메이션 트랜지션
 */
export const transitions = {
  fast: '150ms ease',
  base: '200ms ease',
  slow: '300ms ease',
} as const;

export type Transitions = typeof transitions;

// ============================================================================
// 그림자 (Shadows)
// ============================================================================

/**
 * 박스 그림자
 */
export const shadows = {
  none: 'none',
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
} as const;

export type Shadows = typeof shadows;

// ============================================================================
// 테두리 반경 (Border Radius)
// ============================================================================

/**
 * 테두리 반경
 */
export const borderRadius = {
  none: '0',
  sm: '0.125rem', // 2px
  md: '0.375rem', // 6px
  lg: '0.5rem', // 8px
  xl: '0.75rem', // 12px - 카드 기본값
  '2xl': '1rem', // 16px
  full: '9999px',
} as const;

export type BorderRadius = typeof borderRadius;

// ============================================================================
// 레이아웃 상수 (Layout Constants)
// ============================================================================

/**
 * 레이아웃 관련 상수값
 */
export const layout = {
  header: {
    height: '64px',
  },
  sidebar: {
    width: '280px',
  },
  content: {
    maxWidth: '1200px',
  },
} as const;

export type Layout = typeof layout;

// ============================================================================
// 컴포넌트 기본값 (Component Defaults)
// ============================================================================

/**
 * 컴포넌트별 기본 스타일 값
 */
export const componentDefaults = {
  card: {
    borderRadius: borderRadius.xl, // 12px
    shadow: shadows.md,
    padding: spacing['6'],
  },
  button: {
    borderRadius: borderRadius.lg,
    paddingX: spacing['4'],
    paddingY: spacing['2'],
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  input: {
    borderRadius: borderRadius.lg,
    paddingX: spacing['4'],
    paddingY: spacing['3'],
    fontSize: fontSize.base,
    borderColor: neutralColors['200'],
    focusBorderColor: primaryColors.main,
  },
} as const;

export type ComponentDefaults = typeof componentDefaults;

// ============================================================================
// 접근성 (Accessibility)
// ============================================================================

/**
 * 포커스 링 스타일
 */
export const focusRing = {
  default: `0 0 0 2px ${backgroundColors.primary}, 0 0 0 4px ${primaryColors.main}`,
  offset: '2px',
} as const;

/**
 * 접근성 관련 상수
 */
export const a11y = {
  minTouchTarget: '44px',
  minContrastRatio: 4.5,
} as const;

export type FocusRing = typeof focusRing;
export type A11y = typeof a11y;

// ============================================================================
// 디자인 토큰 타입 (Design Tokens Type)
// ============================================================================

/**
 * 전체 디자인 토큰 타입
 */
export interface DesignTokens {
  colors: Colors;
  typography: Typography;
  spacing: Spacing;
  breakpoints: Breakpoints;
  transitions: Transitions;
  shadows: Shadows;
  borderRadius: BorderRadius;
}

// ============================================================================
// 유틸리티 함수 (Utility Functions)
// ============================================================================

/**
 * 토큰 경로를 CSS 변수명으로 변환
 *
 * @example
 * getCssVariable('colors.primary.main') // 'var(--colors-primary-main)'
 */
export function getCssVariable(path: string): string {
  const variableName = path.replace(/\./g, '-');
  return `var(--${variableName})`;
}

/**
 * 객체를 평탄화하여 CSS 변수로 변환
 */
function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}-${key}` : key;

    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, newKey));
    } else {
      result[newKey] = String(value);
    }
  }

  return result;
}

/**
 * 전체 디자인 토큰을 CSS 변수 문자열로 생성
 *
 * @returns :root에 삽입할 CSS 변수 문자열
 */
export function generateCssVariables(): string {
  const tokens = {
    colors,
    typography,
    spacing,
    breakpoints,
    transitions,
    shadows,
    borderRadius,
  };

  const flatTokens = flattenObject(tokens);

  const cssVariables = Object.entries(flatTokens)
    .map(([key, value]) => `  --${key}: ${value};`)
    .join('\n');

  return `:root {\n${cssVariables}\n}`;
}

/**
 * 반응형 값에서 현재 브레이크포인트에 맞는 값 반환
 *
 * @param values - 브레이크포인트별 값 객체
 * @param currentBreakpoint - 현재 브레이크포인트
 * @returns 해당 브레이크포인트의 값 (없으면 폴백)
 */
export function getResponsiveValue<T>(
  values: Partial<Record<BreakpointKey, T>>,
  currentBreakpoint: BreakpointKey
): T | undefined {
  // 브레이크포인트 순서
  const breakpointOrder: BreakpointKey[] = ['base', 'sm', 'md', 'lg', 'xl'];

  const currentIndex = breakpointOrder.indexOf(currentBreakpoint);

  // 현재 브레이크포인트부터 아래로 내려가면서 값 찾기
  for (let i = currentIndex; i >= 0; i--) {
    const bp = breakpointOrder[i];
    if (values[bp] !== undefined) {
      return values[bp];
    }
  }

  return undefined;
}

// ============================================================================
// 기본 내보내기
// ============================================================================

export const designTokens: DesignTokens = {
  colors,
  typography,
  spacing,
  breakpoints,
  transitions,
  shadows,
  borderRadius,
};

export default designTokens;
