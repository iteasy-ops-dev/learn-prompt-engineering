/**
 * Ollama API 연결 테스트 유틸리티
 * @spec specs/02-ollama-api.md
 *
 * Ollama 서버 연결 상태를 확인하고 사용 가능한 모델 목록을 조회하는 유틸리티
 */

import {
  OLLAMA_DEFAULT_CONFIG,
  OllamaError,
  OllamaErrorCode,
  type ModelsListResponse,
} from './types';

/**
 * 연결 상태 타입
 */
export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected';

/**
 * 연결 확인 옵션
 */
export interface ConnectionCheckOptions {
  /** Ollama 서버 URL */
  baseUrl?: string;
  /** 타임아웃 (밀리초) */
  timeoutMs?: number;
}

/**
 * 연결 확인 결과
 */
export interface ConnectionCheckResult {
  /** 연결 성공 여부 */
  connected: boolean;
  /** 사용 가능한 모델 목록 (연결 성공 시) */
  models?: string[];
  /** 에러 정보 (연결 실패 시) */
  error?: OllamaError;
  /** 확인 시점 */
  checkedAt: Date;
}

/**
 * 연결 체커 인터페이스
 */
export interface ConnectionChecker {
  /** 연결 확인 실행 */
  check(): Promise<ConnectionCheckResult>;
  /** 현재 연결 상태 조회 */
  getStatus(): ConnectionStatus;
  /** 마지막 확인 결과 조회 */
  getLastResult(): ConnectionCheckResult | null;
}

/**
 * AbortController와 타임아웃을 함께 관리하는 헬퍼
 */
function createTimeoutController(timeoutMs: number): {
  controller: AbortController;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  return {
    controller,
    cleanup: () => clearTimeout(timeoutId),
  };
}

/**
 * Ollama 서버 연결 확인
 *
 * @param options - 연결 확인 옵션
 * @returns 연결 성공 여부 (실패 시 false, 에러 throw 안 함)
 *
 * @example
 * ```typescript
 * const isConnected = await checkOllamaConnection();
 * if (isConnected) {
 *   console.log('Ollama 서버에 연결되었습니다.');
 * } else {
 *   console.log('Ollama 서버에 연결할 수 없습니다.');
 * }
 * ```
 */
export async function checkOllamaConnection(
  options?: ConnectionCheckOptions
): Promise<boolean> {
  const baseUrl = options?.baseUrl ?? OLLAMA_DEFAULT_CONFIG.baseUrl;
  const timeoutMs =
    options?.timeoutMs ?? OLLAMA_DEFAULT_CONFIG.connectionTimeoutMs;

  const { controller, cleanup } = createTimeoutController(timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });

    return response.ok;
  } catch {
    return false;
  } finally {
    cleanup();
  }
}

/**
 * 에러를 OllamaError로 변환
 */
function toOllamaError(error: unknown): OllamaError {
  if (error instanceof OllamaError) {
    return error;
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return new OllamaError(OllamaErrorCode.TIMEOUT);
  }

  if (error instanceof Error) {
    return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, error.message);
  }

  return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, String(error));
}

/**
 * HTTP 응답 상태에 따른 OllamaError 생성
 */
function httpStatusToOllamaError(
  status: number,
  statusText: string
): OllamaError {
  if (status >= 500) {
    return new OllamaError(
      OllamaErrorCode.SERVER_ERROR,
      `HTTP ${status}: ${statusText}`
    );
  }

  if (status === 404) {
    return new OllamaError(
      OllamaErrorCode.MODEL_NOT_FOUND,
      `HTTP ${status}: ${statusText}`
    );
  }

  if (status >= 400) {
    return new OllamaError(
      OllamaErrorCode.INVALID_REQUEST,
      `HTTP ${status}: ${statusText}`
    );
  }

  return new OllamaError(
    OllamaErrorCode.SERVER_ERROR,
    `HTTP ${status}: ${statusText}`
  );
}

/**
 * 사용 가능한 Ollama 모델 목록 조회
 *
 * @param options - 연결 확인 옵션
 * @returns 모델 이름 배열
 * @throws {OllamaError} 연결 실패, 서버 에러, 타임아웃 시
 *
 * @example
 * ```typescript
 * try {
 *   const models = await listOllamaModels();
 *   console.log('사용 가능한 모델:', models);
 * } catch (error) {
 *   if (error instanceof OllamaError) {
 *     console.error(error.message);
 *   }
 * }
 * ```
 */
export async function listOllamaModels(
  options?: ConnectionCheckOptions
): Promise<string[]> {
  const baseUrl = options?.baseUrl ?? OLLAMA_DEFAULT_CONFIG.baseUrl;
  const timeoutMs =
    options?.timeoutMs ?? OLLAMA_DEFAULT_CONFIG.connectionTimeoutMs;

  const { controller, cleanup } = createTimeoutController(timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw httpStatusToOllamaError(response.status, response.statusText);
    }

    const data = (await response.json()) as ModelsListResponse;
    return data.models.map((model) => model.name);
  } catch (error) {
    throw toOllamaError(error);
  } finally {
    cleanup();
  }
}

/**
 * 연결 상태를 추적하는 연결 체커 생성
 *
 * @param options - 연결 확인 옵션
 * @returns ConnectionChecker 인스턴스
 *
 * @example
 * ```typescript
 * const checker = createConnectionChecker();
 *
 * // 연결 확인
 * const result = await checker.check();
 * console.log('연결 상태:', checker.getStatus());
 *
 * if (result.connected) {
 *   console.log('사용 가능한 모델:', result.models);
 * } else {
 *   console.error('연결 실패:', result.error?.message);
 * }
 * ```
 */
export function createConnectionChecker(
  options?: ConnectionCheckOptions
): ConnectionChecker {
  let status: ConnectionStatus = 'disconnected';
  let lastResult: ConnectionCheckResult | null = null;

  const check = async (): Promise<ConnectionCheckResult> => {
    status = 'connecting';

    try {
      const models = await listOllamaModels(options);
      status = 'connected';

      const result: ConnectionCheckResult = {
        connected: true,
        models,
        checkedAt: new Date(),
      };
      lastResult = result;

      return result;
    } catch (error) {
      status = 'disconnected';

      const result: ConnectionCheckResult = {
        connected: false,
        error: toOllamaError(error),
        checkedAt: new Date(),
      };
      lastResult = result;

      return result;
    }
  };

  const getStatus = (): ConnectionStatus => status;
  const getLastResult = (): ConnectionCheckResult | null => lastResult;

  return {
    check,
    getStatus,
    getLastResult,
  };
}
