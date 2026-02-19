/**
 * Ollama 클라이언트 구현
 * @spec specs/02-ollama-api.md
 *
 * 텍스트 생성 API 래퍼 - 로컬 Ollama 서버와 통신하여 LLM 응답을 받아오는 클라이언트
 */

import {
  OLLAMA_DEFAULT_CONFIG,
  OllamaError,
  OllamaErrorCode,
  isGenerateResponse,
  type GenerateRequest,
  type GenerateResponse,
  type OllamaClient,
  type OllamaClientConfig,
  type OnTokenCallback,
  type OnCompleteCallback,
  type ModelsListResponse,
} from './types';

/**
 * 클라이언트 인스턴스 타입 (설정 조회 메서드 포함)
 */
export interface OllamaClientInstance extends OllamaClient {
  /**
   * 현재 클라이언트 설정 조회
   */
  getConfig(): Required<OllamaClientConfig>;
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
 * 에러를 OllamaError로 변환
 */
function toOllamaError(error: unknown, isAborted: boolean = false): OllamaError {
  if (error instanceof OllamaError) {
    return error;
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    // abort() 메서드로 명시적으로 중단된 경우
    if (isAborted) {
      return new OllamaError(OllamaErrorCode.ABORTED);
    }
    // 타임아웃으로 자동 중단된 경우
    return new OllamaError(OllamaErrorCode.TIMEOUT);
  }

  if (error instanceof Error) {
    return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, error.message);
  }

  return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, String(error));
}

/**
 * 재시도 가능한 에러인지 확인
 */
function isRetryableError(error: OllamaError): boolean {
  // 연결 실패만 재시도 (네트워크 일시적 문제)
  // 서버 에러, 타임아웃, 중단, 유효하지 않은 요청, 모델 미발견은 재시도하지 않음
  return error.code === OllamaErrorCode.CONNECTION_FAILED;
}

/**
 * 지연 함수 (재시도 간 대기)
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Ollama 클라이언트 생성
 *
 * @param config - 클라이언트 설정 (선택)
 * @returns OllamaClientInstance
 *
 * @example
 * ```typescript
 * // 기본 설정 사용
 * const client = createOllamaClient();
 *
 * // 커스텀 설정
 * const customClient = createOllamaClient({
 *   baseUrl: 'http://localhost:8080',
 *   responseTimeoutMs: 60000,
 * });
 *
 * // 텍스트 생성
 * const response = await client.generate({
 *   model: 'llama2',
 *   prompt: 'Hello, world!',
 * });
 * ```
 */
export function createOllamaClient(
  config?: OllamaClientConfig
): OllamaClientInstance {
  // 설정 병합
  const resolvedConfig: Required<OllamaClientConfig> = {
    baseUrl: config?.baseUrl ?? OLLAMA_DEFAULT_CONFIG.baseUrl,
    connectionTimeoutMs:
      config?.connectionTimeoutMs ?? OLLAMA_DEFAULT_CONFIG.connectionTimeoutMs,
    responseTimeoutMs:
      config?.responseTimeoutMs ?? OLLAMA_DEFAULT_CONFIG.responseTimeoutMs,
    maxRetries: config?.maxRetries ?? OLLAMA_DEFAULT_CONFIG.maxRetries,
  };

  // 현재 AbortController (abort() 메서드로 중단 시 사용)
  let currentAbortController: AbortController | null = null;
  // 명시적 abort 호출 여부
  let wasExplicitlyAborted = false;

  /**
   * 타임아웃 컨트롤러 생성
   */
  const createTimeoutController = (
    timeoutMs: number
  ): { controller: AbortController; cleanup: () => void } => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    return {
      controller,
      cleanup: () => clearTimeout(timeoutId),
    };
  };

  /**
   * Ollama 서버 연결 확인
   */
  const checkConnection = async (): Promise<boolean> => {
    const { controller, cleanup } = createTimeoutController(
      resolvedConfig.connectionTimeoutMs
    );

    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/api/tags`, {
        method: 'GET',
        signal: controller.signal,
      });

      return response.ok;
    } catch {
      return false;
    } finally {
      cleanup();
    }
  };

  /**
   * 사용 가능한 모델 목록 조회
   */
  const listModels = async (): Promise<string[]> => {
    const { controller, cleanup } = createTimeoutController(
      resolvedConfig.connectionTimeoutMs
    );

    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/api/tags`, {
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
  };

  /**
   * 텍스트 생성 (단일 시도)
   */
  const generateOnce = async (
    request: GenerateRequest
  ): Promise<GenerateResponse> => {
    // 새 AbortController 생성
    wasExplicitlyAborted = false;
    const { controller, cleanup } = createTimeoutController(
      resolvedConfig.responseTimeoutMs
    );
    currentAbortController = controller;

    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...request,
          stream: false, // 일반 응답 모드
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw httpStatusToOllamaError(response.status, response.statusText);
      }

      const data = await response.json();

      // 응답 구조 검증
      if (!isGenerateResponse(data)) {
        throw new OllamaError(
          OllamaErrorCode.INVALID_REQUEST,
          'Invalid response structure from server'
        );
      }

      return data;
    } catch (error) {
      throw toOllamaError(error, wasExplicitlyAborted);
    } finally {
      cleanup();
      currentAbortController = null;
    }
  };

  /**
   * 텍스트 생성 (재시도 로직 포함)
   */
  const generate = async (
    request: GenerateRequest
  ): Promise<GenerateResponse> => {
    let lastError: OllamaError | null = null;
    const maxAttempts = resolvedConfig.maxRetries + 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await generateOnce(request);
      } catch (error) {
        lastError = error instanceof OllamaError
          ? error
          : toOllamaError(error, wasExplicitlyAborted);

        // 재시도 불가능한 에러면 즉시 throw
        if (!isRetryableError(lastError)) {
          throw lastError;
        }

        // 마지막 시도가 아니면 잠시 대기 후 재시도
        if (attempt < maxAttempts - 1) {
          // 지수 백오프: 100ms, 200ms, 400ms...
          await delay(100 * Math.pow(2, attempt));
        }
      }
    }

    // 모든 재시도 실패
    throw lastError!;
  };

  /**
   * 텍스트 생성 (스트리밍 응답)
   * 다음 작업에서 구현 예정
   */
  const generateStream = async (
    _request: GenerateRequest,
    _onToken: OnTokenCallback,
    _onComplete: OnCompleteCallback
  ): Promise<void> => {
    // TODO: 스트리밍 응답 처리 구현 (다음 작업)
    throw new OllamaError(
      OllamaErrorCode.INVALID_REQUEST,
      'Streaming is not yet implemented'
    );
  };

  /**
   * 진행 중인 요청 중단
   */
  const abort = (): void => {
    wasExplicitlyAborted = true;
    if (currentAbortController) {
      currentAbortController.abort();
      currentAbortController = null;
    }
  };

  /**
   * 현재 설정 조회
   */
  const getConfig = (): Required<OllamaClientConfig> => {
    return { ...resolvedConfig };
  };

  return {
    checkConnection,
    listModels,
    generate,
    generateStream,
    abort,
    getConfig,
  };
}
