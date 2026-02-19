/**
 * 로딩 상태 처리 컴포넌트
 *
 * 다양한 로딩 상태(스피너, 프로그레스 바, 스켈레톤)를 관리하고
 * 사용자에게 로딩 진행 상황을 표시하는 기능을 제공합니다.
 *
 * @see specs/05-ui-ux.md
 */

import { primaryColors, transitions } from './designSystem';

// ============================================================================
// 타입 정의 (Type Definitions)
// ============================================================================

/**
 * 로딩 타입
 */
export type LoadingType = 'spinner' | 'progress' | 'skeleton' | 'streaming';

/**
 * 로딩 크기
 */
export type LoadingSize = 'small' | 'medium' | 'large';

/**
 * 로딩 설정
 */
export interface LoadingConfig {
  /** 로딩 타입 */
  type: LoadingType;

  /** 로딩 표시 지연 시간 (ms) - 100ms 이내 로딩은 표시 안함 */
  showDelay: number;

  /** 최소 표시 시간 (ms) - 깜빡임 방지 */
  minDisplayTime: number;

  /** 메시지 표시 여부 */
  showMessage: boolean;

  /** 진행률 표시 여부 */
  showProgress: boolean;

  /** 크기 */
  size: LoadingSize;

  /** 기본 메시지 */
  message?: string;

  /** 컴포넌트 ID */
  id?: string;

  /** 취소 버튼 표시 여부 */
  showCancelButton?: boolean;

  /** 스켈레톤 개수 (skeleton 타입일 때) */
  skeletonCount?: number;

  /** 스켈레톤 높이 (skeleton 타입일 때) */
  skeletonHeight?: string;
}

/**
 * 로딩 설정 옵션
 */
export interface LoadingConfigOptions {
  type?: LoadingType;
  showDelay?: number;
  minDisplayTime?: number;
  showMessage?: boolean;
  showProgress?: boolean;
  size?: LoadingSize;
  message?: string;
  id?: string;
  showCancelButton?: boolean;
  skeletonCount?: number;
  skeletonHeight?: string;
}

/**
 * 로딩 상태
 */
export interface LoadingState {
  /** 로딩 중 여부 */
  isLoading: boolean;

  /** 실제 표시 여부 (showDelay 적용 후) */
  isVisible: boolean;

  /** 진행률 (0-100) */
  progress: number;

  /** 로딩 메시지 */
  message?: string;

  /** 에러 메시지 */
  error?: string;

  /** 로딩 시작 시간 */
  startTime?: number;

  /** 예상 완료 시간 */
  estimatedEndTime?: number;
}

/**
 * 로딩 상태 초기화 옵션
 */
export interface LoadingStateOptions {
  isLoading?: boolean;
  isVisible?: boolean;
  progress?: number;
  message?: string;
  error?: string;
  startTime?: number;
}

/**
 * 로딩 상태 업데이트 옵션
 */
export interface LoadingStateUpdate {
  isLoading?: boolean;
  isVisible?: boolean;
  progress?: number;
  message?: string;
  error?: string;
  startTime?: number;
  estimatedEndTime?: number;
}

/**
 * 로딩 스타일 클래스
 */
export interface LoadingStyleClasses {
  container: string[];
  indicator: string[];
  message: string[];
  progress: string[];
  cancelButton: string[];
  skeleton: string[];
}

// ============================================================================
// 기본값 (Defaults)
// ============================================================================

/**
 * 기본 로딩 설정
 */
export const DEFAULT_LOADING_CONFIG: LoadingConfig = {
  type: 'spinner',
  showDelay: 100,
  minDisplayTime: 300,
  showMessage: true,
  showProgress: false,
  size: 'medium',
};

/**
 * 기본 로딩 메시지
 */
const DEFAULT_LOADING_MESSAGE = '로딩 중...';

// ============================================================================
// 설정 생성 함수 (Config Factory)
// ============================================================================

/**
 * 로딩 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 완성된 설정 객체
 */
export function createLoadingConfig(
  options: LoadingConfigOptions = {}
): LoadingConfig {
  return {
    type: options.type ?? DEFAULT_LOADING_CONFIG.type,
    showDelay: options.showDelay ?? DEFAULT_LOADING_CONFIG.showDelay,
    minDisplayTime: options.minDisplayTime ?? DEFAULT_LOADING_CONFIG.minDisplayTime,
    showMessage: options.showMessage ?? DEFAULT_LOADING_CONFIG.showMessage,
    showProgress: options.showProgress ?? DEFAULT_LOADING_CONFIG.showProgress,
    size: options.size ?? DEFAULT_LOADING_CONFIG.size,
    message: options.message,
    id: options.id,
    showCancelButton: options.showCancelButton,
    skeletonCount: options.skeletonCount,
    skeletonHeight: options.skeletonHeight,
  };
}

// ============================================================================
// 상태 관리 함수 (State Management)
// ============================================================================

/**
 * 로딩 상태 생성
 *
 * @param options - 상태 초기화 옵션
 * @returns 초기 상태 객체
 */
export function createLoadingState(
  options: LoadingStateOptions = {}
): LoadingState {
  return {
    isLoading: options.isLoading ?? false,
    isVisible: options.isVisible ?? false,
    progress: options.progress ?? 0,
    message: options.message,
    error: options.error,
    startTime: options.startTime,
  };
}

/**
 * 로딩 상태 업데이트
 *
 * 불변성을 유지하면서 상태를 업데이트합니다.
 *
 * @param state - 현재 상태
 * @param update - 업데이트할 속성
 * @returns 새로운 상태 객체
 */
export function updateLoadingState(
  state: LoadingState,
  update: LoadingStateUpdate
): LoadingState {
  return {
    ...state,
    ...update,
  };
}

/**
 * 로딩 시작
 *
 * @param state - 현재 상태
 * @param message - 로딩 메시지
 * @returns 새로운 상태 객체
 */
export function startLoading(
  state: LoadingState,
  message?: string
): LoadingState {
  return {
    ...state,
    isLoading: true,
    isVisible: false, // showDelay 후에 true로 변경됨
    progress: 0,
    message,
    error: undefined,
    startTime: Date.now(),
  };
}

/**
 * 로딩 종료
 *
 * @param state - 현재 상태
 * @param successMessage - 성공 메시지
 * @returns 새로운 상태 객체
 */
export function stopLoading(
  state: LoadingState,
  successMessage?: string
): LoadingState {
  return {
    ...state,
    isLoading: false,
    isVisible: false,
    progress: 100,
    message: successMessage,
  };
}

/**
 * 진행률 설정
 *
 * @param state - 현재 상태
 * @param progress - 진행률 (0-100)
 * @param message - 메시지
 * @returns 새로운 상태 객체
 */
export function setLoadingProgress(
  state: LoadingState,
  progress: number,
  message?: string
): LoadingState {
  // 0-100 범위로 제한
  const clampedProgress = Math.max(0, Math.min(100, progress));

  return {
    ...state,
    progress: clampedProgress,
    message: message ?? state.message,
  };
}

/**
 * 로딩 에러 설정
 *
 * @param state - 현재 상태
 * @param error - 에러 메시지
 * @returns 새로운 상태 객체
 */
export function setLoadingError(
  state: LoadingState,
  error: string
): LoadingState {
  return {
    ...state,
    isLoading: false,
    isVisible: false,
    error,
  };
}

/**
 * 로딩 에러 초기화
 *
 * @param state - 현재 상태
 * @returns 새로운 상태 객체
 */
export function clearLoadingError(state: LoadingState): LoadingState {
  return {
    ...state,
    error: undefined,
  };
}

// ============================================================================
// 유틸리티 함수 (Utilities)
// ============================================================================

/**
 * 지연 표시 여부 계산
 *
 * showDelay 설정에 따라 로딩 표시 여부를 결정합니다.
 *
 * @param state - 현재 상태
 * @param config - 설정
 * @param currentTime - 현재 시간
 * @returns 표시 여부
 */
export function calculateDelayedVisibility(
  state: LoadingState,
  config: LoadingConfig,
  currentTime: number
): boolean {
  if (!state.isLoading) {
    return false;
  }

  if (config.showDelay === 0) {
    return true;
  }

  if (!state.startTime) {
    return false;
  }

  const elapsed = currentTime - state.startTime;
  return elapsed >= config.showDelay;
}

/**
 * 로딩 메시지 가져오기
 *
 * 상태, 설정, 기본값 순으로 메시지를 결정합니다.
 *
 * @param state - 현재 상태
 * @param config - 설정
 * @returns 표시할 메시지
 */
export function getLoadingMessage(
  state: LoadingState,
  config: LoadingConfig
): string {
  // 에러가 있으면 에러 메시지 반환
  if (state.error) {
    return state.error;
  }

  // 상태의 메시지 > 설정의 메시지 > 기본 메시지
  return state.message ?? config.message ?? DEFAULT_LOADING_MESSAGE;
}

/**
 * 남은 시간 추정
 *
 * 진행률과 경과 시간을 기반으로 남은 시간을 추정합니다.
 *
 * @param state - 현재 상태
 * @param currentTime - 현재 시간
 * @returns 추정 남은 시간 (ms) 또는 undefined
 */
export function estimateRemainingTime(
  state: LoadingState,
  currentTime: number
): number | undefined {
  if (!state.isLoading || !state.startTime || state.progress <= 0) {
    return undefined;
  }

  const elapsed = currentTime - state.startTime;
  const progressPerMs = state.progress / elapsed;

  if (progressPerMs <= 0) {
    return undefined;
  }

  const remainingProgress = 100 - state.progress;
  return remainingProgress / progressPerMs;
}

/**
 * 남은 시간 포맷팅
 *
 * @param remainingMs - 남은 시간 (ms)
 * @returns 포맷된 문자열
 */
export function formatRemainingTime(remainingMs: number | undefined): string {
  if (remainingMs === undefined) {
    return '';
  }

  const seconds = Math.ceil(remainingMs / 1000);

  if (seconds < 60) {
    return `약 ${seconds}초 남음`;
  }

  const minutes = Math.ceil(seconds / 60);
  return `약 ${minutes}분 남음`;
}

// ============================================================================
// 스타일 함수 (Styling)
// ============================================================================

/**
 * 로딩 스타일 클래스 생성
 *
 * @param state - 현재 상태
 * @param config - 설정
 * @returns 스타일 클래스 객체
 */
export function getLoadingStyleClasses(
  state: LoadingState,
  config: LoadingConfig
): LoadingStyleClasses {
  const container: string[] = ['loading-container'];
  const indicator: string[] = ['loading-indicator'];
  const message: string[] = ['loading-message'];
  const progress: string[] = ['loading-progress'];
  const cancelButton: string[] = ['loading-cancel-button'];
  const skeleton: string[] = ['loading-skeleton'];

  // 타입별 클래스
  indicator.push(`loading-indicator--${config.type}`);

  // 크기별 클래스
  container.push(`loading-container--${config.size}`);

  // 상태별 클래스
  if (state.isLoading && state.isVisible) {
    container.push('loading-container--active');
  }

  if (state.error) {
    container.push('loading-container--error');
  }

  return {
    container,
    indicator,
    message,
    progress,
    cancelButton,
    skeleton,
  };
}

/**
 * 스피너 스타일 생성
 *
 * @param size - 크기
 * @param color - 색상
 * @returns 스타일 객체
 */
export function getSpinnerStyle(
  size: LoadingSize,
  color?: string
): Record<string, string> {
  const sizes: Record<LoadingSize, string> = {
    small: '16px',
    medium: '24px',
    large: '48px',
  };

  const borderWidths: Record<LoadingSize, string> = {
    small: '2px',
    medium: '3px',
    large: '4px',
  };

  const sizeValue = sizes[size];
  const borderWidth = borderWidths[size];
  const spinnerColor = color ?? primaryColors.main;

  return {
    width: sizeValue,
    height: sizeValue,
    border: `${borderWidth} solid #E5E7EB`,
    borderTopColor: spinnerColor,
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  };
}

/**
 * 로딩 프로그레스 바 스타일 생성
 *
 * @param progress - 진행률 (0-100)
 * @param animated - 애니메이션 여부
 * @returns 스타일 객체
 */
export function getLoadingProgressBarStyle(
  progress: number,
  animated: boolean = true
): Record<string, string | undefined> {
  const style: Record<string, string | undefined> = {
    width: `${progress}%`,
    height: '100%',
    backgroundColor: primaryColors.main,
    borderRadius: '9999px',
  };

  if (animated) {
    style.transition = transitions.base;
  }

  return style;
}

/**
 * 스켈레톤 스타일 생성
 *
 * @param height - 높이
 * @param width - 너비
 * @param rounded - 둥근 모서리 여부
 * @returns 스타일 객체
 */
export function getSkeletonStyle(
  height: string = '1rem',
  width: string = '100%',
  rounded: boolean = false
): Record<string, string> {
  return {
    height,
    width,
    backgroundColor: '#E5E7EB',
    borderRadius: rounded ? '9999px' : '0.375rem',
    animation: 'pulse 1.5s ease-in-out infinite',
  };
}

/**
 * 로딩 프로그레스 트랙 스타일 생성
 *
 * @param size - 크기
 * @returns 스타일 객체
 */
export function getLoadingProgressTrackStyle(size: LoadingSize): Record<string, string> {
  const heights: Record<LoadingSize, string> = {
    small: '4px',
    medium: '8px',
    large: '12px',
  };

  return {
    width: '100%',
    height: heights[size],
    backgroundColor: '#E5E7EB',
    borderRadius: '9999px',
    overflow: 'hidden',
  };
}

// ============================================================================
// 접근성 함수 (Accessibility)
// ============================================================================

/**
 * 로딩 aria-label 생성
 *
 * @param state - 현재 상태
 * @returns aria-label 문자열
 */
export function getLoadingAriaLabel(state: LoadingState): string {
  const parts: string[] = [];

  if (state.error) {
    parts.push(`오류: ${state.error}`);
    return parts.join(', ');
  }

  if (state.isLoading) {
    parts.push(state.message ?? '로딩 중');

    if (state.progress > 0 && state.progress < 100) {
      parts.push(`${state.progress}% 완료`);
    }
  }

  return parts.join(', ') || '대기 중';
}

/**
 * 로딩 aria-live 값 반환
 *
 * @param state - 현재 상태
 * @returns aria-live 값
 */
export function getLoadingAriaLive(
  state: LoadingState
): 'polite' | 'assertive' | 'off' {
  if (state.error) {
    return 'assertive';
  }

  if (state.isLoading) {
    return 'polite';
  }

  return 'off';
}

/**
 * 로딩 aria-valuenow 값 반환
 *
 * @param state - 현재 상태
 * @returns 진행률 값
 */
export function getLoadingAriaValueNow(state: LoadingState): number {
  return state.progress ?? 0;
}

/**
 * 로딩 ARIA 속성 생성
 *
 * @param state - 현재 상태
 * @param config - 설정
 * @returns ARIA 속성 객체
 */
export function getLoadingAriaProps(
  state: LoadingState,
  config: LoadingConfig
): Record<string, string | number | boolean> {
  const props: Record<string, string | number | boolean> = {
    role: config.type === 'progress' ? 'progressbar' : 'status',
    'aria-label': getLoadingAriaLabel(state),
    'aria-live': getLoadingAriaLive(state),
    'aria-busy': state.isLoading,
  };

  if (config.type === 'progress') {
    props['aria-valuemin'] = 0;
    props['aria-valuemax'] = 100;
    props['aria-valuenow'] = getLoadingAriaValueNow(state);
  }

  if (config.id) {
    props.id = config.id;
  }

  return props;
}

// ============================================================================
// 이벤트 핸들러 타입 (Event Handler Types)
// ============================================================================

/**
 * 로딩 이벤트 핸들러
 */
export interface LoadingEventHandlers {
  /** 취소 버튼 클릭 */
  onCancel?: () => void;

  /** 로딩 완료 */
  onComplete?: () => void;

  /** 에러 발생 */
  onError?: (error: string) => void;

  /** 진행률 변경 */
  onProgressChange?: (progress: number) => void;
}

// ============================================================================
// CSS 애니메이션 (CSS Animations)
// ============================================================================

/**
 * 로딩 CSS 키프레임 생성
 *
 * @returns CSS 키프레임 문자열
 */
export function getLoadingKeyframes(): string {
  return `
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
`;
}

/**
 * 스트리밍 인디케이터 스타일 생성
 *
 * @returns 스타일 객체
 */
export function getStreamingIndicatorStyle(): Record<string, string> {
  return {
    display: 'inline-block',
    width: '8px',
    height: '8px',
    backgroundColor: primaryColors.main,
    borderRadius: '50%',
    animation: 'pulse 1s ease-in-out infinite',
    marginLeft: '4px',
    verticalAlign: 'middle',
  };
}

// ============================================================================
// 헬퍼 함수 (Helpers)
// ============================================================================

/**
 * 로딩 상태가 표시 가능한지 확인
 *
 * @param state - 현재 상태
 * @param config - 설정
 * @param currentTime - 현재 시간
 * @returns 표시 가능 여부
 */
export function canShowLoading(
  state: LoadingState,
  config: LoadingConfig,
  currentTime: number
): boolean {
  return state.isLoading && calculateDelayedVisibility(state, config, currentTime);
}

/**
 * 로딩 타입에 따른 기본 메시지 반환
 *
 * @param type - 로딩 타입
 * @returns 기본 메시지
 */
export function getDefaultMessageForType(type: LoadingType): string {
  const messages: Record<LoadingType, string> = {
    spinner: '로딩 중...',
    progress: '처리 중...',
    skeleton: '콘텐츠 로딩 중...',
    streaming: '응답 생성 중...',
  };

  return messages[type];
}

/**
 * 로딩 상태 요약 생성
 *
 * @param state - 현재 상태
 * @returns 요약 문자열
 */
export function getLoadingStatusSummary(state: LoadingState): string {
  if (state.error) {
    return `오류: ${state.error}`;
  }

  if (!state.isLoading) {
    return '완료';
  }

  if (state.progress > 0) {
    return `${state.progress}% 완료`;
  }

  return '처리 중...';
}
