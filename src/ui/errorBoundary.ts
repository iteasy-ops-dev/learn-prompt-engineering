/**
 * 에러 바운더리 시스템
 *
 * UI에서 발생하는 에러를 캡처하고 사용자 친화적으로 처리하는
 * 에러 바운더리 시스템입니다. 에러 분류, 복구 전략, 폴백 UI 등을 제공합니다.
 *
 * @see specs/05-ui-ux.md
 */

import { statusColors, spacing, borderRadius, shadows, transitions } from './designSystem';

// ============================================================================
// 타입 정의 (Types)
// ============================================================================

/**
 * 에러 심각도
 */
export type ErrorSeverity = 'critical' | 'high' | 'medium' | 'low';

/**
 * 에러 타입 분류
 */
export type ErrorType = 'network' | 'runtime' | 'api' | 'validation' | 'unknown';

/**
 * 복구 전략
 */
export type ErrorRecoveryStrategy = 'retry' | 'refresh' | 'navigate' | 'report' | 'dismiss';

/**
 * 에러 정보 인터페이스
 */
export interface ErrorInfo {
  /** 에러 메시지 */
  message: string;
  /** 에러 이름 */
  name: string;
  /** 스택 트레이스 */
  stack?: string;
  /** 컴포넌트 스택 */
  componentStack?: string;
  /** 발생 시간 */
  timestamp: Date;
  /** 추가 메타데이터 */
  metadata?: Record<string, unknown>;
}

/**
 * 에러 분류 결과
 */
export interface ErrorClassification {
  /** 에러 타입 */
  type: ErrorType;
  /** 심각도 */
  severity: ErrorSeverity;
  /** 복구 가능 여부 */
  recoverable: boolean;
}

/**
 * 복구 액션
 */
export interface RecoveryAction {
  /** 액션 라벨 */
  label: string;
  /** 액션 설명 */
  description: string;
  /** 액션 타입 */
  type: ErrorRecoveryStrategy;
  /** 아이콘 */
  icon?: string;
}

/**
 * 에러 바운더리 설정
 */
export interface ErrorBoundaryConfig {
  /** 에러 캡처 활성화 */
  captureErrors: boolean;
  /** 최대 재시도 횟수 */
  maxRetries: number;
  /** 재시도 지연 시간 (ms) */
  retryDelay: number;
  /** 콘솔 로깅 여부 */
  logToConsole: boolean;
  /** 에러 콜백 */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** 무시할 에러 타입 */
  ignoredErrors?: string[];
  /** 에러 리포트 URL */
  reportUrl?: string;
}

/**
 * 에러 바운더리 설정 옵션
 */
export interface ErrorBoundaryConfigOptions extends Partial<ErrorBoundaryConfig> {}

/**
 * 에러 바운더리 상태
 */
export interface ErrorBoundaryState {
  /** 에러 발생 여부 */
  hasError: boolean;
  /** 현재 에러 */
  error: Error | null;
  /** 에러 정보 */
  errorInfo: ErrorInfo | null;
  /** 재시도 횟수 */
  retryCount: number;
  /** 해제됨 */
  dismissed?: boolean;
}

/**
 * 폴백 UI 설정
 */
export interface FallbackUIConfig {
  /** 에러 상세 표시 여부 */
  showErrorDetails: boolean;
  /** 스택 트레이스 표시 여부 */
  showStackTrace: boolean;
  /** 재시도 버튼 표시 여부 */
  showRetryButton: boolean;
  /** 보고 버튼 표시 여부 */
  showReportButton: boolean;
  /** 커스텀 제목 */
  title?: string;
  /** 커스텀 설명 */
  description?: string;
  /** 아이콘 */
  icon?: string;
}

/**
 * 폴백 UI 설정 옵션
 */
export interface FallbackUIConfigOptions extends Partial<FallbackUIConfig> {}

/**
 * 에러 로그 항목
 */
export interface ErrorLogEntry {
  /** 고유 ID */
  id: string;
  /** 에러 객체 */
  error: Error;
  /** 컴포넌트 스택 */
  componentStack?: string;
  /** 발생 시간 */
  timestamp: Date;
  /** 에러 분류 */
  classification?: ErrorClassification;
}

/**
 * 리셋 옵션
 */
export interface ResetOptions {
  /** 재시도 횟수 유지 여부 */
  keepRetryCount?: boolean;
}

// ============================================================================
// 기본값 (Defaults)
// ============================================================================

const DEFAULT_CONFIG: ErrorBoundaryConfig = {
  captureErrors: true,
  maxRetries: 3,
  retryDelay: 1000,
  logToConsole: true,
  ignoredErrors: [],
};

const DEFAULT_FALLBACK_UI: FallbackUIConfig = {
  showErrorDetails: false,
  showStackTrace: false,
  showRetryButton: true,
  showReportButton: true,
};

// ============================================================================
// 에러 기록 저장소
// ============================================================================

let errorHistory: ErrorLogEntry[] = [];
let logIdCounter = 0;

// ============================================================================
// 에러 타입 매핑
// ============================================================================

const ERROR_TYPE_MAP: Record<string, ErrorType> = {
  NetworkError: 'network',
  TypeError: 'runtime',
  ReferenceError: 'runtime',
  SyntaxError: 'runtime',
  APIError: 'api',
  ValidationError: 'validation',
  FetchError: 'network',
  AbortError: 'network',
};

const ERROR_SEVERITY_MAP: Record<ErrorType, ErrorSeverity> = {
  network: 'medium',
  runtime: 'high',
  api: 'medium',
  validation: 'low',
  unknown: 'medium',
};

const RECOVERABLE_ERRORS: Set<string> = new Set([
  'NetworkError',
  'FetchError',
  'AbortError',
  'TimeoutError',
  'APIError',
]);

const NON_RECOVERABLE_ERRORS: Set<string> = new Set([
  'SyntaxError',
  'RangeError',
]);

// ============================================================================
// 에러 제목/설명 매핑
// ============================================================================

const ERROR_TITLES: Record<ErrorType, string> = {
  network: '네트워크 오류',
  runtime: '실행 오류',
  api: 'API 오류',
  validation: '입력 오류',
  unknown: '알 수 없는 오류',
};

const ERROR_DESCRIPTIONS: Record<ErrorType, string> = {
  network: '네트워크 연결에 문제가 발생했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.',
  runtime: '프로그램 실행 중 문제가 발생했습니다. 페이지를 새로고침하거나 나중에 다시 시도해주세요.',
  api: '서버와의 통신 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.',
  validation: '입력 데이터가 올바르지 않습니다. 입력 내용을 확인해주세요.',
  unknown: '예상치 못한 오류가 발생했습니다. 문제가 지속되면 지원팀에 문의해주세요.',
};

const ERROR_ICONS: Record<ErrorType, string> = {
  network: 'wifi-off',
  runtime: 'alert-circle',
  api: 'server',
  validation: 'edit',
  unknown: 'help-circle',
};

// ============================================================================
// 설정 함수 (Configuration Functions)
// ============================================================================

/**
 * 에러 바운더리 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 에러 바운더리 설정
 *
 * @example
 * const config = createErrorBoundaryConfig({
 *   maxRetries: 5,
 *   logToConsole: false,
 * });
 */
export function createErrorBoundaryConfig(
  options: ErrorBoundaryConfigOptions = {}
): ErrorBoundaryConfig {
  return {
    ...DEFAULT_CONFIG,
    ...options,
  };
}

/**
 * 폴백 UI 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 폴백 UI 설정
 *
 * @example
 * const fallback = createFallbackUIConfig({
 *   showErrorDetails: true,
 *   showStackTrace: true, // 개발 모드용
 * });
 */
export function createFallbackUIConfig(
  options: FallbackUIConfigOptions = {}
): FallbackUIConfig {
  return {
    ...DEFAULT_FALLBACK_UI,
    ...options,
  };
}

// ============================================================================
// 상태 관리 함수 (State Management Functions)
// ============================================================================

/**
 * 에러 바운더리 초기 상태 생성
 *
 * @returns 초기 상태
 *
 * @example
 * const state = createErrorBoundaryState();
 */
export function createErrorBoundaryState(): ErrorBoundaryState {
  return {
    hasError: false,
    error: null,
    errorInfo: null,
    retryCount: 0,
    dismissed: false,
  };
}

/**
 * 에러 캡처 및 상태 업데이트
 *
 * @param state - 현재 상태
 * @param error - 발생한 에러
 * @param componentStack - 컴포넌트 스택 (선택)
 * @returns 새 상태
 *
 * @example
 * const newState = captureError(state, error, 'App > Component');
 */
export function captureError(
  state: ErrorBoundaryState,
  error: Error,
  componentStack?: string
): ErrorBoundaryState {
  const errorInfo = createErrorInfo(error, componentStack);

  // 이미 에러가 있으면 재시도 횟수 증가
  const retryCount = state.hasError ? state.retryCount + 1 : 0;

  return {
    hasError: true,
    error,
    errorInfo,
    retryCount,
    dismissed: false,
  };
}

/**
 * 에러 상태 리셋
 *
 * @param state - 현재 상태
 * @param options - 리셋 옵션
 * @returns 새 상태
 *
 * @example
 * const resetState = resetError(state, { keepRetryCount: true });
 */
export function resetError(
  state: ErrorBoundaryState,
  options: ResetOptions = {}
): ErrorBoundaryState {
  return {
    hasError: false,
    error: null,
    errorInfo: null,
    retryCount: options.keepRetryCount ? state.retryCount : 0,
    dismissed: false,
  };
}

/**
 * 에러 해제 (사용자가 무시)
 *
 * @param state - 현재 상태
 * @returns 새 상태
 *
 * @example
 * const dismissedState = dismissError(state);
 */
export function dismissError(state: ErrorBoundaryState): ErrorBoundaryState {
  return {
    ...state,
    hasError: false,
    dismissed: true,
  };
}

// ============================================================================
// 에러 정보 생성 함수 (Error Info Functions)
// ============================================================================

/**
 * 에러 정보 객체 생성
 *
 * @param error - 에러 객체
 * @param componentStack - 컴포넌트 스택 (선택)
 * @param metadata - 추가 메타데이터 (선택)
 * @returns 에러 정보 객체
 *
 * @example
 * const errorInfo = createErrorInfo(error, 'App > Component', { userId: '123' });
 */
export function createErrorInfo(
  error: Error,
  componentStack?: string,
  metadata?: Record<string, unknown>
): ErrorInfo {
  return {
    message: error.message,
    name: error.name,
    stack: error.stack,
    componentStack,
    timestamp: new Date(),
    metadata,
  };
}

// ============================================================================
// 에러 분류 함수 (Error Classification Functions)
// ============================================================================

/**
 * 에러 분류
 *
 * @param error - 에러 객체
 * @returns 에러 분류 결과
 *
 * @example
 * const classification = classifyError(error);
 * console.log(classification.type); // 'network'
 */
export function classifyError(error: Error): ErrorClassification {
  const type = getErrorType(error);
  const severity = ERROR_SEVERITY_MAP[type];
  const recoverable = isRecoverable(error);

  return {
    type,
    severity,
    recoverable,
  };
}

/**
 * 에러 타입 결정
 *
 * @param error - 에러 객체
 * @returns 에러 타입
 */
function getErrorType(error: Error): ErrorType {
  // 에러 이름으로 타입 결정
  if (ERROR_TYPE_MAP[error.name]) {
    return ERROR_TYPE_MAP[error.name];
  }

  // 메시지 기반 추론
  const message = error.message.toLowerCase();

  if (message.includes('network') || message.includes('fetch') || message.includes('connection')) {
    return 'network';
  }

  if (message.includes('api') || message.includes('server') || message.includes('500')) {
    return 'api';
  }

  if (message.includes('validation') || message.includes('invalid')) {
    return 'validation';
  }

  return 'unknown';
}

/**
 * 에러 심각도 결정
 *
 * @param error - 에러 객체
 * @returns 에러 심각도
 *
 * @example
 * const severity = getErrorSeverity(error);
 */
export function getErrorSeverity(error: Error): ErrorSeverity {
  const type = getErrorType(error);
  return ERROR_SEVERITY_MAP[type];
}

/**
 * 복구 전략 결정
 *
 * @param error - 에러 객체
 * @returns 복구 전략
 *
 * @example
 * const strategy = determineRecoveryStrategy(error);
 */
export function determineRecoveryStrategy(error: Error): ErrorRecoveryStrategy {
  const type = getErrorType(error);

  switch (type) {
    case 'network':
      return 'retry';
    case 'api':
      return 'retry';
    case 'validation':
      return 'dismiss';
    case 'runtime':
      return 'refresh';
    default:
      return 'report';
  }
}

// ============================================================================
// 복구 관련 함수 (Recovery Functions)
// ============================================================================

/**
 * 에러가 복구 가능한지 확인
 *
 * @param error - 에러 객체
 * @returns 복구 가능 여부
 *
 * @example
 * if (isRecoverable(error)) {
 *   // 재시도 로직
 * }
 */
export function isRecoverable(error: Error): boolean {
  // 복구 불가능한 에러 체크
  if (NON_RECOVERABLE_ERRORS.has(error.name)) {
    return false;
  }

  // 복구 가능한 에러 체크
  if (RECOVERABLE_ERRORS.has(error.name)) {
    return true;
  }

  // 메시지 기반 추론
  const message = error.message.toLowerCase();
  if (message.includes('network') || message.includes('timeout') || message.includes('connection')) {
    return true;
  }

  // 기본적으로 runtime 에러 외에는 복구 가능
  const type = getErrorType(error);
  return type !== 'runtime';
}

/**
 * 재시도 가능 여부 확인
 *
 * @param state - 현재 상태
 * @param config - 설정
 * @param error - 에러 객체
 * @returns 재시도 가능 여부
 *
 * @example
 * if (shouldRetry(state, config, error)) {
 *   // 재시도
 * }
 */
export function shouldRetry(
  state: ErrorBoundaryState,
  config: ErrorBoundaryConfig,
  error: Error
): boolean {
  // 최대 재시도 횟수 초과
  if (state.retryCount >= config.maxRetries) {
    return false;
  }

  // 복구 불가능한 에러
  if (!isRecoverable(error)) {
    return false;
  }

  return true;
}

/**
 * 에러 보고 필요 여부 확인
 *
 * @param error - 에러 객체
 * @param config - 설정 (선택)
 * @returns 보고 필요 여부
 *
 * @example
 * if (shouldReportError(error, config)) {
 *   reportError(error);
 * }
 */
export function shouldReportError(
  error: Error,
  config?: ErrorBoundaryConfig
): boolean {
  // 무시할 에러 체크
  if (config?.ignoredErrors?.includes(error.name)) {
    return false;
  }

  // 심각한 에러는 항상 보고
  const severity = getErrorSeverity(error);
  return severity === 'critical' || severity === 'high';
}

/**
 * 복구 액션 목록 반환
 *
 * @param error - 에러 객체
 * @returns 복구 액션 목록
 *
 * @example
 * const actions = getRecoveryActions(error);
 */
export function getRecoveryActions(error: Error): RecoveryAction[] {
  const strategy = determineRecoveryStrategy(error);
  const actions: RecoveryAction[] = [];

  // 기본 액션
  if (strategy === 'retry') {
    actions.push({
      label: '다시 시도',
      description: '요청을 다시 시도합니다',
      type: 'retry',
      icon: 'refresh-cw',
    });
  }

  if (strategy === 'refresh') {
    actions.push({
      label: '페이지 새로고침',
      description: '페이지를 새로고침합니다',
      type: 'refresh',
      icon: 'refresh-cw',
    });
  }

  // 항상 표시되는 액션
  actions.push({
    label: '오류 무시',
    description: '이 오류를 무시하고 계속합니다',
    type: 'dismiss',
    icon: 'x',
  });

  actions.push({
    label: '오류 보고',
    description: '개발팀에 이 오류를 보고합니다',
    type: 'report',
    icon: 'flag',
  });

  return actions;
}

// ============================================================================
// UI 관련 함수 (UI Functions)
// ============================================================================

/**
 * 에러에 맞는 폴백 UI 설정 반환
 *
 * @param error - 에러 객체
 * @param options - 추가 옵션
 * @returns 폴백 UI 설정
 *
 * @example
 * const uiConfig = getFallbackUIConfig(error);
 */
export function getFallbackUIConfig(
  error: Error,
  options: FallbackUIConfigOptions = {}
): FallbackUIConfig {
  const type = getErrorType(error);

  return {
    ...DEFAULT_FALLBACK_UI,
    ...options,
    title: options.title ?? ERROR_TITLES[type],
    description: options.description ?? ERROR_DESCRIPTIONS[type],
    icon: options.icon ?? ERROR_ICONS[type],
  };
}

/**
 * 에러 제목 반환
 *
 * @param error - 에러 객체
 * @returns 사용자 친화적 제목
 *
 * @example
 * const title = getErrorTitle(error);
 */
export function getErrorTitle(error: Error): string {
  const type = getErrorType(error);
  return ERROR_TITLES[type];
}

/**
 * 에러 설명 반환
 *
 * @param error - 에러 객체
 * @returns 사용자 친화적 설명
 *
 * @example
 * const description = getErrorDescription(error);
 */
export function getErrorDescription(error: Error): string {
  const type = getErrorType(error);
  return ERROR_DESCRIPTIONS[type];
}

// ============================================================================
// 로깅 함수 (Logging Functions)
// ============================================================================

/**
 * 에러 로그 항목 생성 및 기록
 *
 * @param error - 에러 객체
 * @param componentStack - 컴포넌트 스택 (선택)
 * @returns 로그 항목
 *
 * @example
 * const entry = createErrorLogEntry(error);
 */
export function createErrorLogEntry(
  error: Error,
  componentStack?: string
): ErrorLogEntry {
  logIdCounter += 1;
  const entry: ErrorLogEntry = {
    id: `error-${Date.now()}-${logIdCounter}`,
    error,
    componentStack,
    timestamp: new Date(),
    classification: classifyError(error),
  };

  // 기록에 추가 (최신이 먼저)
  errorHistory.unshift(entry);

  // 최대 100개 유지
  if (errorHistory.length > 100) {
    errorHistory = errorHistory.slice(0, 100);
  }

  return entry;
}

/**
 * 에러 기록 조회
 *
 * @param limit - 조회할 개수 (선택)
 * @returns 에러 기록 목록
 *
 * @example
 * const history = getErrorHistory(10);
 */
export function getErrorHistory(limit?: number): ErrorLogEntry[] {
  if (limit) {
    return errorHistory.slice(0, limit);
  }
  return [...errorHistory];
}

/**
 * 에러 기록 삭제
 *
 * @example
 * clearErrorHistory();
 */
export function clearErrorHistory(): void {
  errorHistory = [];
}

/**
 * 로깅을 위한 에러 포맷팅
 *
 * @param error - 에러 객체
 * @returns 포맷팅된 문자열
 *
 * @example
 * console.error(formatErrorForLogging(error));
 */
export function formatErrorForLogging(error: Error): string {
  const classification = classifyError(error);
  const timestamp = new Date().toISOString();

  return `[${timestamp}] [${classification.type.toUpperCase()}] [${classification.severity}] ${error.name}: ${error.message}`;
}

/**
 * 스택 트레이스 포맷팅
 *
 * @param error - 에러 객체
 * @returns 포맷팅된 스택 트레이스
 *
 * @example
 * const stack = formatErrorStack(error);
 */
export function formatErrorStack(error: Error): string {
  if (!error.stack) {
    return '스택 정보 없음';
  }

  // 스택 트레이스를 읽기 쉽게 포맷팅
  return error.stack
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

// ============================================================================
// 접근성 함수 (Accessibility Functions)
// ============================================================================

/**
 * 에러에 대한 aria-label 반환
 *
 * @param error - 에러 객체
 * @returns aria-label 문자열
 *
 * @example
 * <div aria-label={getErrorAriaLabel(error)}>...</div>
 */
export function getErrorAriaLabel(error: Error): string {
  const type = getErrorType(error);
  const title = ERROR_TITLES[type];
  return `오류: ${title}. ${error.message}`;
}

/**
 * 에러 심각도에 따른 aria-live 값 반환
 *
 * @param error - 에러 객체
 * @returns aria-live 값
 *
 * @example
 * <div aria-live={getErrorAriaLive(error)}>...</div>
 */
export function getErrorAriaLive(error: Error): 'assertive' | 'polite' {
  const severity = getErrorSeverity(error);

  // 심각한 에러는 즉시 알림
  if (severity === 'critical' || severity === 'high') {
    return 'assertive';
  }

  return 'polite';
}

// ============================================================================
// 스타일 함수 (Style Functions)
// ============================================================================

/**
 * 에러 컨테이너 스타일 생성
 *
 * @param severity - 에러 심각도
 * @returns 스타일 객체
 */
export function getErrorContainerStyle(severity: ErrorSeverity): Record<string, string> {
  const colorMap: Record<ErrorSeverity, string> = {
    critical: statusColors.error,
    high: statusColors.error,
    medium: statusColors.warning,
    low: statusColors.info,
  };

  const bgColorMap: Record<ErrorSeverity, string> = {
    critical: '#FEF2F2',
    high: '#FEF2F2',
    medium: '#FFFBEB',
    low: '#EFF6FF',
  };

  return {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['8'],
    backgroundColor: bgColorMap[severity],
    borderRadius: borderRadius.lg,
    border: `1px solid ${colorMap[severity]}`,
    boxShadow: shadows.md,
    textAlign: 'center',
    maxWidth: '500px',
    margin: '0 auto',
  };
}

/**
 * 에러 제목 스타일 생성
 *
 * @param severity - 에러 심각도
 * @returns 스타일 객체
 */
export function getErrorTitleStyle(severity: ErrorSeverity): Record<string, string> {
  const colorMap: Record<ErrorSeverity, string> = {
    critical: statusColors.error,
    high: statusColors.error,
    medium: statusColors.warning,
    low: statusColors.info,
  };

  return {
    fontSize: '1.5rem',
    fontWeight: '600',
    color: colorMap[severity],
    marginBottom: spacing['2'],
  };
}

/**
 * 에러 설명 스타일 생성
 *
 * @returns 스타일 객체
 */
export function getErrorDescriptionStyle(): Record<string, string> {
  return {
    fontSize: '1rem',
    color: '#4B5563',
    marginBottom: spacing['4'],
    lineHeight: '1.5',
  };
}

/**
 * 복구 버튼 스타일 생성
 *
 * @param type - 버튼 타입
 * @returns 스타일 객체
 */
export function getRecoveryButtonStyle(
  type: 'primary' | 'secondary'
): Record<string, string> {
  if (type === 'primary') {
    return {
      padding: `${spacing['2']} ${spacing['4']}`,
      backgroundColor: '#3B82F6',
      color: '#FFFFFF',
      borderRadius: borderRadius.md,
      border: 'none',
      cursor: 'pointer',
      fontWeight: '500',
      transition: transitions.fast,
    };
  }

  return {
    padding: `${spacing['2']} ${spacing['4']}`,
    backgroundColor: 'transparent',
    color: '#6B7280',
    borderRadius: borderRadius.md,
    border: '1px solid #D1D5DB',
    cursor: 'pointer',
    fontWeight: '500',
    transition: transitions.fast,
  };
}

// ============================================================================
// 기본 내보내기
// ============================================================================

export default {
  // 설정
  createErrorBoundaryConfig,
  createFallbackUIConfig,
  // 상태 관리
  createErrorBoundaryState,
  captureError,
  resetError,
  dismissError,
  // 에러 정보
  createErrorInfo,
  // 분류
  classifyError,
  getErrorSeverity,
  determineRecoveryStrategy,
  // 복구
  isRecoverable,
  shouldRetry,
  shouldReportError,
  getRecoveryActions,
  // UI
  getFallbackUIConfig,
  getErrorTitle,
  getErrorDescription,
  // 로깅
  createErrorLogEntry,
  getErrorHistory,
  clearErrorHistory,
  formatErrorForLogging,
  formatErrorStack,
  // 접근성
  getErrorAriaLabel,
  getErrorAriaLive,
  // 스타일
  getErrorContainerStyle,
  getErrorTitleStyle,
  getErrorDescriptionStyle,
  getRecoveryButtonStyle,
};
