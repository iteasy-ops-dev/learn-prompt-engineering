/**
 * 학습 진행률 컴포넌트
 *
 * 사용자의 학습 진행 상황을 시각적으로 표시하는 컴포넌트입니다.
 * 프로그레스 바, 퍼센트 표시, 애니메이션 효과 등을 지원합니다.
 *
 * @see specs/05-ui-ux.md
 */

import { primaryColors, statusColors, neutralColors, transitions } from './designSystem';

// ============================================================================
// 타입 정의 (Types)
// ============================================================================

/**
 * 진행 상태 타입
 */
export type ProgressStatus = 'idle' | 'active' | 'paused' | 'completed';

/**
 * 진행률 바 변형 타입
 */
export type ProgressVariant = 'default' | 'success' | 'warning' | 'error' | 'info';

/**
 * 진행률 크기 타입
 */
export type ProgressSize = 'sm' | 'md' | 'lg';

/**
 * 진행률 컴포넌트 설정
 */
export interface ProgressConfig {
  /** 라벨 표시 여부 */
  showLabel: boolean;
  /** 퍼센트 표시 여부 */
  showPercentage: boolean;
  /** 애니메이션 활성화 여부 */
  animate: boolean;
  /** 변형 (색상 테마) */
  variant: ProgressVariant;
  /** 크기 */
  size: ProgressSize;
  /** 컴포넌트 ID */
  id?: string;
  /** 커스텀 높이 */
  height?: string;
  /** 테두리 반경 */
  borderRadius?: string;
  /** 배경 색상 */
  backgroundColor?: string;
  /** 인디케이터 색상 */
  indicatorColor?: string;
}

/**
 * 진행률 컴포넌트 설정 옵션 (생성 시)
 */
export interface ProgressConfigOptions extends Partial<ProgressConfig> {}

/**
 * 진행률 상태
 */
export interface ProgressState {
  /** 현재 값 */
  current: number;
  /** 총 값 */
  total: number;
  /** 상태 */
  status: ProgressStatus;
  /** 라벨 */
  label?: string;
}

/**
 * 진행률 상태 옵션 (생성 시)
 */
export interface ProgressStateOptions extends Partial<ProgressState> {}

/**
 * 진행률 상태 업데이트
 */
export interface ProgressStateUpdate extends Partial<ProgressState> {
  /** 증가 값 */
  increment?: number;
  /** 완료 시 자동 상태 변경 */
  autoComplete?: boolean;
}

/**
 * 진행률 라벨 포맷 옵션
 */
export interface ProgressLabelOptions {
  /** 퍼센트 표시 */
  showPercentage?: boolean;
  /** 구분자 */
  separator?: string;
  /** 단위 */
  unit?: string;
}

/**
 * 진행률 스타일 클래스
 */
export interface ProgressStyleClasses {
  /** 컨테이너 클래스 */
  container: string;
  /** 트랙 (배경) 클래스 */
  track: string;
  /** 바 (인디케이터) 클래스 */
  bar: string;
  /** 라벨 클래스 */
  label: string;
  /** 퍼센트 클래스 */
  percentage: string;
}

// ============================================================================
// 기본값 (Defaults)
// ============================================================================

const DEFAULT_CONFIG: ProgressConfig = {
  showLabel: true,
  showPercentage: true,
  animate: true,
  variant: 'default',
  size: 'md',
};

const DEFAULT_STATE: ProgressState = {
  current: 0,
  total: 100,
  status: 'idle',
};

// ============================================================================
// 크기별 높이 매핑
// ============================================================================

const SIZE_HEIGHT_MAP: Record<ProgressSize, string> = {
  sm: '4px',
  md: '8px',
  lg: '12px',
};

// ============================================================================
// 상태 메시지 매핑
// ============================================================================

const STATUS_MESSAGES: Record<ProgressStatus, string> = {
  idle: '시작 대기 중',
  active: '진행 중',
  paused: '일시 중지',
  completed: '완료',
};

// ============================================================================
// 색상 매핑
// ============================================================================

const VARIANT_COLORS: Record<ProgressVariant, string> = {
  default: primaryColors.main,
  success: statusColors.success,
  warning: statusColors.warning,
  error: statusColors.error,
  info: statusColors.info,
};

// ============================================================================
// Config 함수 (Configuration Functions)
// ============================================================================

/**
 * 진행률 컴포넌트 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 설정 객체
 *
 * @example
 * const config = createProgressConfig({
 *   showPercentage: true,
 *   variant: 'success',
 *   size: 'lg'
 * });
 */
export function createProgressConfig(options: ProgressConfigOptions = {}): ProgressConfig {
  return {
    ...DEFAULT_CONFIG,
    ...options,
  };
}

// ============================================================================
// State 함수 (State Functions)
// ============================================================================

/**
 * 값을 범위 내로 제한
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * 진행률 상태 생성
 *
 * @param options - 상태 옵션
 * @returns 상태 객체
 *
 * @example
 * const state = createProgressState({
 *   current: 50,
 *   total: 100,
 *   label: '학습 진행률'
 * });
 */
export function createProgressState(options: ProgressStateOptions = {}): ProgressState {
  const total = options.total ?? DEFAULT_STATE.total;
  const current = clamp(options.current ?? DEFAULT_STATE.current, 0, total);

  return {
    ...DEFAULT_STATE,
    ...options,
    current,
    total,
  };
}

/**
 * 진행률 상태 업데이트
 *
 * @param state - 현재 상태
 * @param update - 업데이트 내용
 * @returns 새 상태 객체
 *
 * @example
 * const newState = updateProgressState(state, { increment: 1 });
 * const completedState = updateProgressState(state, { current: 100, autoComplete: true });
 */
export function updateProgressState(
  state: ProgressState,
  update: ProgressStateUpdate
): ProgressState {
  const { increment, autoComplete, ...rest } = update;

  let newCurrent = state.current;
  let newStatus = state.status;

  // increment 처리
  if (increment !== undefined) {
    newCurrent = state.current + increment;
  }

  // current 직접 업데이트 처리
  if (rest.current !== undefined) {
    newCurrent = rest.current;
  }

  // 범위 제한
  const total = rest.total ?? state.total;
  newCurrent = clamp(newCurrent, 0, total);

  // autoComplete 처리
  if (autoComplete && newCurrent >= total) {
    newStatus = 'completed';
  }

  // status 직접 업데이트 처리
  if (rest.status !== undefined) {
    newStatus = rest.status;
  }

  return {
    ...state,
    ...rest,
    current: newCurrent,
    status: newStatus,
  };
}

// ============================================================================
// 계산 함수 (Calculation Functions)
// ============================================================================

/**
 * 퍼센트 계산
 *
 * @param current - 현재 값
 * @param total - 총 값
 * @returns 퍼센트 (0-100)
 *
 * @example
 * calculatePercentage(50, 100) // 50
 * calculatePercentage(1, 3) // 33.33...
 */
export function calculatePercentage(current: number, total: number): number {
  if (total <= 0) return 0;

  const percentage = (clamp(current, 0, total) / total) * 100;
  return Math.round(percentage * 100) / 100; // 소수점 2자리까지
}

// ============================================================================
// 접근성 함수 (Accessibility Functions)
// ============================================================================

/**
 * 진행률 aria-label 생성
 *
 * @param state - 진행률 상태
 * @returns aria-label 문자열
 *
 * @example
 * getProgressAriaLabel(state) // "학습 진행률: 50% (50/100)"
 */
export function getProgressAriaLabel(state: ProgressState): string {
  const percentage = calculatePercentage(state.current, state.total);
  const percentageText = `${Math.round(percentage)}%`;

  const parts: string[] = [];

  // 라벨 추가
  if (state.label) {
    parts.push(state.label);
  }

  // 퍼센트 추가
  parts.push(percentageText);

  // 진행 상황 추가
  parts.push(`(${state.current}/${state.total})`);

  // 완료 상태 추가
  if (state.status === 'completed') {
    parts.push('완료');
  }

  return parts.join(' ');
}

/**
 * 진행률 aria-describedby ID 생성
 *
 * @param id - 컴포넌트 ID
 * @returns aria-describedby ID
 */
export function getProgressAriaDescribedBy(id: string): string {
  return `${id}-description`;
}

// ============================================================================
// 스타일 함수 (Style Functions)
// ============================================================================

/**
 * 진행률 스타일 클래스 생성
 *
 * @param state - 진행률 상태
 * @param config - 진행률 설정
 * @returns 스타일 클래스 객체
 */
export function getProgressStyleClasses(
  state: ProgressState,
  config: ProgressConfig
): ProgressStyleClasses {
  const containerClasses = ['progress-container'];
  const trackClasses = ['progress-track'];
  const barClasses = ['progress-bar'];
  const labelClasses = ['progress-label'];
  const percentageClasses = ['progress-percentage'];

  // 크기 클래스
  containerClasses.push(`progress-container--${config.size}`);

  // 변형 클래스
  barClasses.push(`progress-bar--${config.variant}`);

  // 상태 클래스
  if (state.status === 'completed') {
    containerClasses.push('progress-container--completed');
  }

  if (state.status === 'active') {
    containerClasses.push('progress-container--active');
  }

  if (state.status === 'paused') {
    containerClasses.push('progress-container--paused');
  }

  // 애니메이션 클래스
  if (config.animate) {
    barClasses.push('progress-bar--animated');
  }

  return {
    container: containerClasses.join(' '),
    track: trackClasses.join(' '),
    bar: barClasses.join(' '),
    label: labelClasses.join(' '),
    percentage: percentageClasses.join(' '),
  };
}

// ============================================================================
// 포맷 함수 (Format Functions)
// ============================================================================

/**
 * 진행률 라벨 포맷
 *
 * @param current - 현재 값
 * @param total - 총 값
 * @param options - 포맷 옵션
 * @returns 포맷된 라벨 문자열
 *
 * @example
 * formatProgressLabel(5, 10) // "5 / 10"
 * formatProgressLabel(5, 10, { showPercentage: true }) // "5 / 10 (50%)"
 * formatProgressLabel(5, 10, { unit: '개 완료' }) // "5 / 10 개 완료"
 */
export function formatProgressLabel(
  current: number,
  total: number,
  options: ProgressLabelOptions = {}
): string {
  const { showPercentage = false, separator = '/', unit } = options;

  const parts: string[] = [];

  // 기본 진행률
  parts.push(`${current} ${separator} ${total}`);

  // 단위 추가
  if (unit) {
    parts.push(unit);
  }

  // 퍼센트 추가
  if (showPercentage) {
    const percentage = calculatePercentage(current, total);
    parts.push(`(${Math.round(percentage)}%)`);
  }

  return parts.join(' ');
}

/**
 * 상태별 메시지 반환
 *
 * @param status - 진행 상태
 * @returns 상태 메시지
 */
export function getProgressStatusMessage(status: ProgressStatus): string {
  return STATUS_MESSAGES[status];
}

/**
 * 변형별 색상 반환
 *
 * @param variant - 변형 타입
 * @returns 색상 코드
 */
export function getProgressColor(variant: ProgressVariant): string {
  return VARIANT_COLORS[variant];
}

// ============================================================================
// 스타일 유틸리티 (Style Utilities)
// ============================================================================

/**
 * 진행률 바 인라인 스타일 생성
 *
 * @param state - 진행률 상태
 * @param config - 진행률 설정
 * @returns 인라인 스타일 객체
 */
export function getProgressBarStyle(
  state: ProgressState,
  config: ProgressConfig
): Record<string, string> {
  const percentage = calculatePercentage(state.current, state.total);

  const style: Record<string, string> = {
    width: `${percentage}%`,
    backgroundColor: config.indicatorColor ?? getProgressColor(config.variant),
    transition: config.animate ? transitions.base : 'none',
  };

  return style;
}

/**
 * 진행률 트랙 인라인 스타일 생성
 *
 * @param config - 진행률 설정
 * @returns 인라인 스타일 객체
 */
export function getProgressTrackStyle(config: ProgressConfig): Record<string, string> {
  const style: Record<string, string> = {
    height: config.height ?? SIZE_HEIGHT_MAP[config.size],
    backgroundColor: config.backgroundColor ?? neutralColors['200'],
    borderRadius: config.borderRadius ?? '9999px',
    overflow: 'hidden',
  };

  return style;
}

// ============================================================================
// 기본 내보내기
// ============================================================================

export default {
  createProgressConfig,
  createProgressState,
  updateProgressState,
  calculatePercentage,
  getProgressAriaLabel,
  getProgressAriaDescribedBy,
  getProgressStyleClasses,
  formatProgressLabel,
  getProgressStatusMessage,
  getProgressColor,
  getProgressBarStyle,
  getProgressTrackStyle,
};
