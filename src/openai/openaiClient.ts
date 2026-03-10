/**
 * OpenAI API 클라이언트 구현
 * OllamaClient 인터페이스를 구현하여 기존 코드와 호환
 */

import {
  OllamaError,
  OllamaErrorCode,
  type GenerateRequest,
  type GenerateResponse,
  type OllamaClient,
  type OnTokenCallback,
  type OnCompleteCallback,
} from '../ollama/types';

export interface OpenAIClientConfig {
  apiKey: string;
  baseUrl?: string;
  responseTimeoutMs?: number;
  maxRetries?: number;
}

const OPENAI_DEFAULTS = {
  baseUrl: '/api/openai',
  responseTimeoutMs: 120_000,
  maxRetries: 3,
};

/** OpenAI chat completion 응답 타입 */
interface ChatCompletionResponse {
  id: string;
  model: string;
  choices: Array<{
    message: { role: string; content: string };
    finish_reason: string;
  }>;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

/** OpenAI 모델 목록 응답 타입 */
interface ModelsResponse {
  data: Array<{ id: string; object: string; owned_by: string }>;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export interface OpenAIClientInstance extends OllamaClient {
  getConfig(): Required<OpenAIClientConfig>;
}

export function createOpenAIClient(
  config: OpenAIClientConfig
): OpenAIClientInstance {
  const resolvedConfig: Required<OpenAIClientConfig> = {
    apiKey: config.apiKey,
    baseUrl: config.baseUrl ?? OPENAI_DEFAULTS.baseUrl,
    responseTimeoutMs: config.responseTimeoutMs ?? OPENAI_DEFAULTS.responseTimeoutMs,
    maxRetries: config.maxRetries ?? OPENAI_DEFAULTS.maxRetries,
  };

  let currentAbortController: AbortController | null = null;
  let wasExplicitlyAborted = false;

  const headers = (): Record<string, string> => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${resolvedConfig.apiKey}`,
  });

  const createTimeoutController = (
    timeoutMs: number
  ): { controller: AbortController; cleanup: () => void } => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    return { controller, cleanup: () => clearTimeout(timeoutId) };
  };

  const toError = (error: unknown): OllamaError => {
    if (error instanceof OllamaError) return error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      return new OllamaError(
        wasExplicitlyAborted ? OllamaErrorCode.ABORTED : OllamaErrorCode.TIMEOUT
      );
    }
    if (error instanceof Error) {
      return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, error.message);
    }
    return new OllamaError(OllamaErrorCode.CONNECTION_FAILED, String(error));
  };

  const checkConnection = async (): Promise<boolean> => {
    const { controller, cleanup } = createTimeoutController(10_000);
    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/models?limit=1`, {
        method: 'GET',
        headers: headers(),
        signal: controller.signal,
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      cleanup();
    }
  };

  const listModels = async (): Promise<string[]> => {
    const { controller, cleanup } = createTimeoutController(10_000);
    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/models`, {
        method: 'GET',
        headers: headers(),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new OllamaError(OllamaErrorCode.SERVER_ERROR, `HTTP ${response.status}`);
      }
      const data = (await response.json()) as ModelsResponse;
      // GPT 모델만 필터링 (채팅 가능한 모델)
      return data.data
        .map((m) => m.id)
        .filter((id) => id.startsWith('gpt-') || id.startsWith('o1') || id.startsWith('o3') || id.startsWith('o4'))
        .sort();
    } catch (error) {
      throw toError(error);
    } finally {
      cleanup();
    }
  };

  const generateOnce = async (
    request: GenerateRequest
  ): Promise<GenerateResponse> => {
    wasExplicitlyAborted = false;
    const { controller, cleanup } = createTimeoutController(resolvedConfig.responseTimeoutMs);
    currentAbortController = controller;

    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          model: request.model,
          messages: [{ role: 'user', content: request.prompt }],
          temperature: request.options?.temperature,
          top_p: request.options?.top_p,
          max_tokens: request.options?.max_tokens ?? 2048,
          stream: false,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND, `Model: ${request.model}`);
        }
        throw new OllamaError(OllamaErrorCode.SERVER_ERROR, `HTTP ${response.status}`);
      }

      const data = (await response.json()) as ChatCompletionResponse;
      const content = data.choices[0]?.message?.content ?? '';

      return {
        model: data.model,
        response: content,
        done: true,
        eval_count: data.usage?.completion_tokens,
      };
    } catch (error) {
      throw toError(error);
    } finally {
      cleanup();
      currentAbortController = null;
    }
  };

  const generate = async (request: GenerateRequest): Promise<GenerateResponse> => {
    let lastError: OllamaError | null = null;
    const maxAttempts = resolvedConfig.maxRetries + 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await generateOnce(request);
      } catch (error) {
        lastError = error instanceof OllamaError ? error : toError(error);
        if (lastError.code !== OllamaErrorCode.CONNECTION_FAILED) throw lastError;
        if (attempt < maxAttempts - 1) await delay(100 * Math.pow(2, attempt));
      }
    }
    throw lastError!;
  };

  const generateStreamOnce = async (
    request: GenerateRequest,
    onToken: OnTokenCallback,
    onComplete: OnCompleteCallback
  ): Promise<void> => {
    wasExplicitlyAborted = false;
    const { controller, cleanup } = createTimeoutController(resolvedConfig.responseTimeoutMs);
    currentAbortController = controller;

    try {
      const response = await fetch(`${resolvedConfig.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          model: request.model,
          messages: [{ role: 'user', content: request.prompt }],
          temperature: request.options?.temperature,
          top_p: request.options?.top_p,
          max_tokens: request.options?.max_tokens ?? 2048,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND, `Model: ${request.model}`);
        }
        throw new OllamaError(OllamaErrorCode.SERVER_ERROR, `HTTP ${response.status}`);
      }

      if (!response.body) {
        throw new OllamaError(OllamaErrorCode.SERVER_ERROR, 'No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data: ')) continue;

            const data = trimmed.slice(6);
            if (data === '[DONE]') continue;

            try {
              const chunk = JSON.parse(data) as {
                choices: Array<{ delta: { content?: string }; finish_reason?: string }>;
                model: string;
              };

              const content = chunk.choices[0]?.delta?.content;
              if (content) {
                onToken(content);
                fullResponse += content;
              }
            } catch {
              continue;
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      onComplete({
        model: request.model,
        response: fullResponse,
        done: true,
      });
    } catch (error) {
      throw toError(error);
    } finally {
      cleanup();
      currentAbortController = null;
    }
  };

  const generateStream = async (
    request: GenerateRequest,
    onToken: OnTokenCallback,
    onComplete: OnCompleteCallback
  ): Promise<void> => {
    let lastError: OllamaError | null = null;
    const maxAttempts = resolvedConfig.maxRetries + 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await generateStreamOnce(request, onToken, onComplete);
      } catch (error) {
        lastError = error instanceof OllamaError ? error : toError(error);
        if (lastError.code !== OllamaErrorCode.CONNECTION_FAILED &&
            !(lastError.details && isRetryableStatus(parseInt(lastError.details.replace(/\D/g, '') || '0')))) {
          throw lastError;
        }
        if (attempt < maxAttempts - 1) await delay(100 * Math.pow(2, attempt));
      }
    }
    throw lastError!;
  };

  const abort = (): void => {
    wasExplicitlyAborted = true;
    if (currentAbortController) {
      currentAbortController.abort();
      currentAbortController = null;
    }
  };

  const getConfig = (): Required<OpenAIClientConfig> => ({ ...resolvedConfig });

  return {
    checkConnection,
    listModels,
    generate,
    generateStream,
    abort,
    getConfig,
  };
}
