/**
 * Ollama 에러 핸들링 유틸리티
 * @spec specs/02-ollama-api.md
 *
 * 사용자 친화적 에러 메시지 생성 및 에러 분류 유틸리티
 */

import {
  OllamaError,
  OllamaErrorCode,
  OLLAMA_ERROR_MESSAGES,
} from './types';

/**
 * 에러 복구 액션 타입
 */
export interface ErrorRecoveryAction {
  /** 액션 라벨 */
  label: string;
  /** 액션 설명 */
  description: string;
  /** 액션 타입 */
  type: 'retry' | 'check_connection' | 'select_model' | 'wait' | 'report';
}

/**
 * 에러 상세 정보 인터페이스
 */
export interface ErrorDetails {
  /** 에러 코드 */
  code: OllamaErrorCode;
  /** 사용자 친화적 메시지 */
  message: string;
  /** 기술적 상세 정보 (선택) */
  technicalDetails?: string;
  /** 복구 가능 여부 */
  isRecoverable: boolean;
  /** 사용자가 취할 수 있는 액션 */
  suggestedActions: ErrorRecoveryAction[];
}

/**
 * 에러 코드별 복구 액션 정의
 */
const ERROR_RECOVERY_ACTIONS: Record<OllamaErrorCode, ErrorRecoveryAction[]> = {
  [OllamaErrorCode.CONNECTION_FAILED]: [
    {
      label: 'Ollama 서버 시작',
      description: '터미널에서 "ollama serve" 명령어를 실행하세요',
      type: 'check_connection',
    },
    {
      label: '다시 시도',
      description: '연결을 다시 시도합니다',
      type: 'retry',
    },
  ],
  [OllamaErrorCode.MODEL_NOT_FOUND]: [
    {
      label: '모델 설치',
      description: '터미널에서 "ollama pull [모델명]"을 실행하세요',
      type: 'select_model',
    },
    {
      label: '다른 모델 선택',
      description: '설치된 다른 모델을 선택하세요',
      type: 'select_model',
    },
  ],
  [OllamaErrorCode.TIMEOUT]: [
    {
      label: '다시 시도',
      description: '요청을 다시 시도합니다',
      type: 'retry',
    },
    {
      label: '잠시 대기',
      description: '서버가 바쁠 수 있습니다. 잠시 후 다시 시도하세요',
      type: 'wait',
    },
  ],
  [OllamaErrorCode.INVALID_REQUEST]: [
    {
      label: '입력 확인',
      description: '프롬프트와 설정을 확인하세요',
      type: 'report',
    },
  ],
  [OllamaErrorCode.SERVER_ERROR]: [
    {
      label: '서버 재시작',
      description: 'Ollama 서버를 재시작해보세요',
      type: 'check_connection',
    },
    {
      label: '다시 시도',
      description: '잠시 후 다시 시도합니다',
      type: 'retry',
    },
  ],
  [OllamaErrorCode.ABORTED]: [
    {
      label: '다시 시도',
      description: '요청을 다시 시도합니다',
      type: 'retry',
    },
  ],
};

/**
 * 에러 코드별 복구 가능 여부
 */
const ERROR_RECOVERABILITY: Record<OllamaErrorCode, boolean> = {
  [OllamaErrorCode.CONNECTION_FAILED]: true,
  [OllamaErrorCode.MODEL_NOT_FOUND]: true,
  [OllamaErrorCode.TIMEOUT]: true,
  [OllamaErrorCode.INVALID_REQUEST]: false,
  [OllamaErrorCode.SERVER_ERROR]: true,
  [OllamaErrorCode.ABORTED]: true,
};

/**
 * unknown 에러를 OllamaError로 변환
 *
 * @param error - 원본 에러
 * @returns OllamaError 인스턴스
 *
 * @example
 * ```typescript
 * try {
 *   await client.generate(request);
 * } catch (error) {
 *   const ollamaError = toOllamaError(error);
 *   console.error(ollamaError.message);
 * }
 * ```
 */
export function toOllamaError(error: unknown): OllamaError {
  // 이미 OllamaError인 경우
  if (error instanceof OllamaError) {
    return error;
  }

  // AbortError (타임아웃 또는 중단)
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new OllamaError(OllamaErrorCode.TIMEOUT);
  }

  // TypeError (네트워크 에러)
  if (error instanceof TypeError) {
    return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, error.message);
  }

  // 일반 Error
  if (error instanceof Error) {
    // 메시지 기반 에러 코드 추론
    const message = error.message.toLowerCase();

    if (message.includes('abort') || message.includes('cancelled')) {
      return new OllamaError(OllamaErrorCode.ABORTED, error.message);
    }

    if (message.includes('timeout')) {
      return new OllamaError(OllamaErrorCode.TIMEOUT, error.message);
    }

    if (
      message.includes('network') ||
      message.includes('connect') ||
      message.includes('refused')
    ) {
      return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, error.message);
    }

    // 기본: 연결 실패로 처리
    return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, error.message);
  }

  // 알 수 없는 에러
  return new OllamaError(
    OllamaErrorCode.SERVER_ERROR,
    String(error)
  );
}

/**
 * OllamaError에서 상세 정보 추출
 *
 * @param error - OllamaError 인스턴스
 * @returns 에러 상세 정보
 *
 * @example
 * ```typescript
 * const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
 * const details = getErrorDetails(error);
 *
 * console.log(details.message);
 * console.log(details.suggestedActions);
 * ```
 */
export function getErrorDetails(error: OllamaError): ErrorDetails {
  return {
    code: error.code,
    message: error.message,
    technicalDetails: error.details,
    isRecoverable: ERROR_RECOVERABILITY[error.code],
    suggestedActions: ERROR_RECOVERY_ACTIONS[error.code],
  };
}

/**
 * 에러 메시지 포맷팅
 *
 * @param error - OllamaError 또는 unknown 에러
 * @param includeDetails - 기술적 세부 정보 포함 여부
 * @returns 포맷팅된 에러 메시지
 *
 * @example
 * ```typescript
 * try {
 *   await client.generate(request);
 * } catch (error) {
 *   console.error(formatErrorMessage(error, true));
 * }
 * ```
 */
export function formatErrorMessage(
  error: unknown,
  includeDetails: boolean = false
): string {
  const ollamaError = toOllamaError(error);

  if (includeDetails && ollamaError.details) {
    return `${ollamaError.message}\n\n상세: ${ollamaError.details}`;
  }

  return ollamaError.message;
}

/**
 * 에러가 재시도 가능한지 확인
 *
 * @param error - OllamaError 또는 unknown 에러
 * @returns 재시도 가능 여부
 *
 * @example
 * ```typescript
 * if (isRetryableError(error)) {
 *   // 재시도 로직
 * }
 * ```
 */
export function isRetryableError(error: unknown): boolean {
  const ollamaError = toOllamaError(error);

  // 연결 실패만 재시도 가능 (일시적인 네트워크 문제일 수 있음)
  return ollamaError.code === OllamaErrorCode.CONNECTION_FAILED;
}

/**
 * 에러가 사용자 입력 문제인지 확인
 *
 * @param error - OllamaError 또는 unknown 에러
 * @returns 사용자 입력 문제 여부
 *
 * @example
 * ```typescript
 * if (isUserInputError(error)) {
 *   // 사용자에게 입력 수정 요청
 * }
 * ```
 */
export function isUserInputError(error: unknown): boolean {
  const ollamaError = toOllamaError(error);
  return ollamaError.code === OllamaErrorCode.INVALID_REQUEST;
}

/**
 * 에러가 서버 연결 문제인지 확인
 *
 * @param error - OllamaError 또는 unknown 에러
 * @returns 서버 연결 문제 여부
 *
 * @example
 * ```typescript
 * if (isConnectionError(error)) {
 *   // 연결 상태 확인 UI 표시
 * }
 * ```
 */
export function isConnectionError(error: unknown): boolean {
  const ollamaError = toOllamaError(error);
  return (
    ollamaError.code === OllamaErrorCode.CONNECTION_FAILED ||
    ollamaError.code === OllamaErrorCode.TIMEOUT
  );
}

/**
 * 에러가 모델 관련 문제인지 확인
 *
 * @param error - OllamaError 또는 unknown 에러
 * @returns 모델 관련 문제 여부
 *
 * @example
 * ```typescript
 * if (isModelError(error)) {
 *   // 모델 선택 UI 표시
 * }
 * ```
 */
export function isModelError(error: unknown): boolean {
  const ollamaError = toOllamaError(error);
  return ollamaError.code === OllamaErrorCode.MODEL_NOT_FOUND;
}

/**
 * 에러 코드별 사용자 친화적 제목 생성
 *
 * @param code - OllamaErrorCode
 * @returns 에러 제목
 */
export function getErrorTitle(code: OllamaErrorCode): string {
  const titles: Record<OllamaErrorCode, string> = {
    [OllamaErrorCode.CONNECTION_FAILED]: '연결 실패',
    [OllamaErrorCode.MODEL_NOT_FOUND]: '모델을 찾을 수 없음',
    [OllamaErrorCode.TIMEOUT]: '응답 시간 초과',
    [OllamaErrorCode.INVALID_REQUEST]: '잘못된 요청',
    [OllamaErrorCode.SERVER_ERROR]: '서버 오류',
    [OllamaErrorCode.ABORTED]: '요청 중단됨',
  };

  return titles[code];
}

/**
 * 사용자 친화적 에러 메시지 반환
 *
 * @param code - OllamaErrorCode
 * @returns 에러 메시지
 */
export function getUserFriendlyMessage(code: OllamaErrorCode): string {
  return OLLAMA_ERROR_MESSAGES[code];
}

/**
 * 에러 처리 결과 타입
 */
export interface HandleErrorResult {
  /** 성공 여부 */
  handled: boolean;
  /** 에러 상세 정보 */
  details: ErrorDetails;
  /** 사용자에게 표시할 메시지 */
  displayMessage: string;
  /** 로깅용 메시지 */
  logMessage: string;
}

/**
 * 에러를 처리하고 결과를 반환하는 통합 핸들러
 *
 * @param error - unknown 에러
 * @returns 에러 처리 결과
 *
 * @example
 * ```typescript
 * try {
 *   await client.generate(request);
 * } catch (error) {
 *   const result = handleError(error);
 *
 *   // 사용자에게 표시
 *   showToast(result.displayMessage);
 *
 *   // 로깅
 *   console.error(result.logMessage);
 *
 *   // 복구 가능하면 복구 액션 제안
 *   if (result.details.isRecoverable) {
 *     showRecoveryOptions(result.details.suggestedActions);
 *   }
 * }
 * ```
 */
export function handleError(error: unknown): HandleErrorResult {
  const ollamaError = toOllamaError(error);
  const details = getErrorDetails(ollamaError);

  const displayMessage = ollamaError.message;
  const logMessage = ollamaError.details
    ? `[${ollamaError.code}] ${ollamaError.message} - ${ollamaError.details}`
    : `[${ollamaError.code}] ${ollamaError.message}`;

  return {
    handled: true,
    details,
    displayMessage,
    logMessage,
  };
}

/**
 * try-catch 래퍼 함수
 * Promise를 에러 핸들링과 함께 실행
 *
 * @param promise - 실행할 Promise
 * @returns [에러, 결과] 튜플
 *
 * @example
 * ```typescript
 * const [error, result] = await tryCatch(client.generate(request));
 *
 * if (error) {
 *   const handled = handleError(error);
 *   // 에러 처리
 * } else {
 *   // 성공 처리
 *   console.log(result.response);
 * }
 * ```
 */
export async function tryCatch<T>(
  promise: Promise<T>
): Promise<[OllamaError | null, T | null]> {
  try {
    const result = await promise;
    return [null, result];
  } catch (error) {
    return [toOllamaError(error), null];
  }
}
