/**
 * 피드백/알림 (Toast) 컴포넌트
 *
 * 사용자에게 피드백을 제공하는 Toast 알림 시스템입니다.
 * 성공, 에러, 경고, 정보 등 다양한 타입의 알림을 지원합니다.
 *
 * @see specs/05-ui-ux.md
 */

import { statusColors, transitions, spacing, borderRadius, shadows } from './designSystem';

// ============================================================================
// 타입 정의 (Types)
// ============================================================================

/**
 * Toast 타입
 */
export type ToastType = 'success' | 'error' | 'warning' | 'info';

/**
 * Toast 위치
 */
export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/**
 * Toast 스택 방향
 */
export type ToastStackDirection = 'up' | 'down';

/**
 * Toast 액션 버튼
 */
export interface ToastAction {
  /** 버튼 라벨 */
  label: string;
  /** 클릭 핸들러 */
  onClick: () => void;
}

/**
 * Toast 설정
 */
export interface ToastConfig {
  /** Toast 표시 위치 */
  position: ToastPosition;
  /** 자동 숨김 시간 (ms) */
  duration: number;
  /** 최대 표시 개수 */
  maxToasts: number;
  /** 닫기 버튼 표시 여부 */
  showCloseButton: boolean;
  /** 호버 시 타이머 일시 정지 */
  pauseOnHover: boolean;
  /** 스택 방향 */
  stackDirection: ToastStackDirection;
  /** 컨테이너 ID */
  containerId?: string;
  /** 간격 */
  gap?: string;
}

/**
 * Toast 설정 옵션 (생성 시)
 */
export interface ToastConfigOptions extends Partial<ToastConfig> {}

/**
 * Toast 상태
 */
export interface ToastState {
  /** 고유 ID */
  id: string;
  /** Toast 타입 */
  type: ToastType;
  /** 메시지 내용 */
  message: string;
  /** 액션 버튼 */
  action?: ToastAction;
  /** 표시 여부 */
  visible: boolean;
  /** 생성 시간 */
  createdAt: Date;
  /** 지속 시간 (ms, 0이면 자동 숨김 안함) */
  duration?: number;
  /** 일시 정지 여부 */
  paused?: boolean;
}

/**
 * Toast 상태 옵션 (생성 시)
 */
export interface ToastStateOptions {
  /** Toast 타입 */
  type: ToastType;
  /** 메시지 내용 */
  message: string;
  /** 액션 버튼 */
  action?: ToastAction;
  /** 지속 시간 (ms) */
  duration?: number;
  /** 고유 ID (선택) */
  id?: string;
}

/**
 * Toast 상태 업데이트
 */
export interface ToastStateUpdate extends Partial<Omit<ToastState, 'id' | 'createdAt'>> {}

/**
 * Toast 매니저 상태
 */
export interface ToastManagerState {
  /** 현재 표시 중인 Toast 목록 */
  toasts: ToastState[];
  /** 설정 */
  config: ToastConfig;
}

/**
 * Toast 스타일 클래스
 */
export interface ToastStyleClasses {
  /** 컨테이너 클래스 */
  container: string;
  /** 아이콘 클래스 */
  icon: string;
  /** 메시지 클래스 */
  message: string;
  /** 액션 클래스 */
  action: string;
  /** 닫기 버튼 클래스 */
  closeButton: string;
}

// ============================================================================
// 기본값 (Defaults)
// ============================================================================

const DEFAULT_CONFIG: ToastConfig = {
  position: 'bottom-right',
  duration: 5000,
  maxToasts: 5,
  showCloseButton: true,
  pauseOnHover: true,
  stackDirection: 'up',
  gap: spacing['2'],
};

// ============================================================================
// 아이콘 매핑
// ============================================================================

const TOAST_ICONS: Record<ToastType, string> = {
  success: 'check-circle',
  error: 'x-circle',
  warning: 'alert-triangle',
  info: 'info',
};

// ============================================================================
// 타입별 라벨 (접근성용)
// ============================================================================

const TOAST_TYPE_LABELS: Record<ToastType, string> = {
  success: '성공',
  error: '오류',
  warning: '경고',
  info: '정보',
};

// ============================================================================
// 색상 매핑
// ============================================================================

const TOAST_COLORS: Record<ToastType, string> = {
  success: statusColors.success,
  error: statusColors.error,
  warning: statusColors.warning,
  info: statusColors.info,
};

// ============================================================================
// ID 생성 유틸리티
// ============================================================================

let toastIdCounter = 0;

/**
 * 고유한 Toast ID 생성
 */
function generateToastId(): string {
  toastIdCounter += 1;
  return `toast-${Date.now()}-${toastIdCounter}`;
}

// ============================================================================
// Config 함수 (Configuration Functions)
// ============================================================================

/**
 * Toast 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 설정 객체
 *
 * @example
 * const config = createToastConfig({
 *   position: 'top-center',
 *   duration: 3000,
 * });
 */
export function createToastConfig(options: ToastConfigOptions = {}): ToastConfig {
  return {
    ...DEFAULT_CONFIG,
    ...options,
  };
}

// ============================================================================
// State 함수 (State Functions)
// ============================================================================

/**
 * Toast 상태 생성
 *
 * @param options - 상태 옵션
 * @returns Toast 상태 객체
 *
 * @example
 * const toast = createToastState({
 *   type: 'success',
 *   message: '저장되었습니다.',
 * });
 */
export function createToastState(options: ToastStateOptions): ToastState {
  return {
    id: options.id ?? generateToastId(),
    type: options.type,
    message: options.message,
    action: options.action,
    visible: true,
    createdAt: new Date(),
    duration: options.duration,
    paused: false,
  };
}

/**
 * Toast 상태 업데이트
 *
 * @param state - 현재 상태
 * @param update - 업데이트 내용
 * @returns 새 상태 객체
 *
 * @example
 * const updated = updateToastState(toast, { visible: false });
 */
export function updateToastState(
  state: ToastState,
  update: ToastStateUpdate
): ToastState {
  return {
    ...state,
    ...update,
  };
}

// ============================================================================
// Toast Manager 함수 (Manager Functions)
// ============================================================================

/**
 * Toast 매니저 생성
 *
 * @param options - 설정 옵션
 * @returns 매니저 상태
 *
 * @example
 * const manager = createToastManager({ maxToasts: 3 });
 */
export function createToastManager(options: ToastConfigOptions = {}): ToastManagerState {
  return {
    toasts: [],
    config: createToastConfig(options),
  };
}

/**
 * Toast 추가
 *
 * @param manager - 현재 매니저 상태
 * @param options - Toast 옵션
 * @returns 새 매니저 상태
 *
 * @example
 * const newManager = addToast(manager, {
 *   type: 'success',
 *   message: '저장되었습니다.',
 * });
 */
export function addToast(
  manager: ToastManagerState,
  options: ToastStateOptions
): ToastManagerState {
  const newToast = createToastState(options);

  let newToasts = [...manager.toasts, newToast];

  // 최대 개수 초과 시 오래된 Toast 제거
  if (newToasts.length > manager.config.maxToasts) {
    newToasts = newToasts.slice(newToasts.length - manager.config.maxToasts);
  }

  return {
    ...manager,
    toasts: newToasts,
  };
}

/**
 * Toast 제거
 *
 * @param manager - 현재 매니저 상태
 * @param id - 제거할 Toast ID
 * @returns 새 매니저 상태
 *
 * @example
 * const newManager = removeToast(manager, 'toast-123');
 */
export function removeToast(
  manager: ToastManagerState,
  id: string
): ToastManagerState {
  return {
    ...manager,
    toasts: manager.toasts.filter((toast) => toast.id !== id),
  };
}

/**
 * 모든 Toast 제거
 *
 * @param manager - 현재 매니저 상태
 * @returns 새 매니저 상태
 *
 * @example
 * const cleared = clearAllToasts(manager);
 */
export function clearAllToasts(manager: ToastManagerState): ToastManagerState {
  return {
    ...manager,
    toasts: [],
  };
}

// ============================================================================
// 접근성 함수 (Accessibility Functions)
// ============================================================================

/**
 * Toast aria-label 생성
 *
 * @param toast - Toast 상태
 * @returns aria-label 문자열
 *
 * @example
 * getToastAriaLabel(toast) // "성공: 저장되었습니다."
 */
export function getToastAriaLabel(toast: ToastState): string {
  const typeLabel = TOAST_TYPE_LABELS[toast.type];
  let label = `${typeLabel}: ${toast.message}`;

  if (toast.action) {
    label += ` (${toast.action.label} 버튼 사용 가능)`;
  }

  return label;
}

/**
 * Toast aria-live 속성 값 반환
 *
 * @param type - Toast 타입
 * @returns aria-live 값
 */
export function getToastAriaLive(type: ToastType): 'assertive' | 'polite' {
  // 에러는 즉시 알림이 필요하므로 assertive
  return type === 'error' ? 'assertive' : 'polite';
}

// ============================================================================
// 스타일 함수 (Style Functions)
// ============================================================================

/**
 * Toast 스타일 클래스 생성
 *
 * @param toast - Toast 상태
 * @returns 스타일 클래스 객체
 */
export function getToastStyleClasses(toast: ToastState): ToastStyleClasses {
  const containerClasses = ['toast', `toast--${toast.type}`];
  const iconClasses = ['toast__icon', `toast__icon--${toast.type}`];
  const messageClasses = ['toast__message'];
  const actionClasses = ['toast__action'];
  const closeButtonClasses = ['toast__close-button'];

  // 숨김 상태
  if (!toast.visible) {
    containerClasses.push('toast--hidden');
  }

  // 일시 정지 상태
  if (toast.paused) {
    containerClasses.push('toast--paused');
  }

  return {
    container: containerClasses.join(' '),
    icon: iconClasses.join(' '),
    message: messageClasses.join(' '),
    action: actionClasses.join(' '),
    closeButton: closeButtonClasses.join(' '),
  };
}

/**
 * 타입별 아이콘 이름 반환
 *
 * @param type - Toast 타입
 * @returns 아이콘 이름
 */
export function getToastIconName(type: ToastType): string {
  return TOAST_ICONS[type];
}

/**
 * 타입별 색상 반환
 *
 * @param type - Toast 타입
 * @returns 색상 코드
 */
export function getToastColor(type: ToastType): string {
  return TOAST_COLORS[type];
}

/**
 * 위치별 스타일 반환
 *
 * @param position - Toast 위치
 * @returns 위치 스타일 객체
 */
export function getToastPosition(position: ToastPosition): Record<string, string> {
  const style: Record<string, string> = {
    position: 'fixed',
    zIndex: '9999',
  };

  // 수직 위치
  if (position.startsWith('top')) {
    style.top = spacing['6'];
  } else {
    style.bottom = spacing['6'];
  }

  // 수평 위치
  if (position.endsWith('left')) {
    style.left = spacing['6'];
  } else if (position.endsWith('right')) {
    style.right = spacing['6'];
  } else {
    style.left = '50%';
    style.transform = 'translateX(-50%)';
  }

  return style;
}

// ============================================================================
// 유틸리티 함수 (Utility Functions)
// ============================================================================

/**
 * Toast가 보이는지 확인
 *
 * @param toast - Toast 상태
 * @returns 표시 여부
 */
export function isToastVisible(toast: ToastState): boolean {
  return toast.visible;
}

/**
 * 자동 숨김이 필요한지 확인
 *
 * @param toast - Toast 상태
 * @returns 자동 숨김 여부
 */
export function shouldAutoHide(toast: ToastState): boolean {
  // duration이 0이면 자동 숨김 안함
  if (toast.duration === 0) {
    return false;
  }

  // 일시 정지 상태면 자동 숨김 안함
  if (toast.paused) {
    return false;
  }

  return true;
}

/**
 * 자동 숨김 시간 계산
 *
 * @param toast - Toast 상태
 * @param config - Toast 설정 (기본값 사용 시)
 * @returns 지속 시간 (ms)
 */
export function calculateAutoHideDuration(
  toast: ToastState,
  config?: ToastConfig
): number {
  if (toast.duration !== undefined) {
    return toast.duration;
  }

  return config?.duration ?? DEFAULT_CONFIG.duration;
}

/**
 * Toast 컨테이너 인라인 스타일 생성
 *
 * @param config - Toast 설정
 * @returns 스타일 객체
 */
export function getToastContainerStyle(config: ToastConfig): Record<string, string> {
  const positionStyle = getToastPosition(config.position);

  return {
    ...positionStyle,
    display: 'flex',
    flexDirection: config.stackDirection === 'up' ? 'column-reverse' : 'column',
    gap: config.gap ?? spacing['2'],
  };
}

/**
 * 개별 Toast 인라인 스타일 생성
 *
 * @param toast - Toast 상태
 * @returns 스타일 객체
 */
export function getToastItemStyle(toast: ToastState): Record<string, string> {
  const color = getToastColor(toast.type);

  return {
    display: 'flex',
    alignItems: 'flex-start',
    gap: spacing['3'],
    padding: spacing['4'],
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    boxShadow: shadows.lg,
    borderLeft: `4px solid ${color}`,
    minWidth: '320px',
    maxWidth: '420px',
    transition: transitions.base,
    opacity: toast.visible ? '1' : '0',
    transform: toast.visible ? 'translateX(0)' : 'translateX(100%)',
  };
}

// ============================================================================
// 기본 내보내기
// ============================================================================

export default {
  createToastConfig,
  createToastState,
  updateToastState,
  createToastManager,
  addToast,
  removeToast,
  clearAllToasts,
  getToastAriaLabel,
  getToastAriaLive,
  getToastStyleClasses,
  getToastIconName,
  getToastColor,
  getToastPosition,
  isToastVisible,
  shouldAutoHide,
  calculateAutoHideDuration,
  getToastContainerStyle,
  getToastItemStyle,
};
