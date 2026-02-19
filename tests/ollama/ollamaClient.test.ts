/**
 * Ollama 클라이언트 테스트
 * @spec specs/02-ollama-api.md
 *
 * 텍스트 생성 API 래퍼 기능 테스트
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  createOllamaClient,
  type OllamaClientInstance,
} from '../../src/ollama/ollamaClient';
import {
  OLLAMA_DEFAULT_CONFIG,
  OllamaError,
  OllamaErrorCode,
  type GenerateRequest,
  type GenerateResponse,
} from '../../src/ollama';

// fetch 모킹
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('OllamaClient', () => {
  let client: OllamaClientInstance;

  beforeEach(() => {
    vi.clearAllMocks();
    client = createOllamaClient();
  });

  afterEach(() => {
    // 진행 중인 요청 중단
    client.abort();
  });

  describe('checkConnection', () => {
    it('should return true when server is reachable', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      const result = await client.checkConnection();

      expect(result).toBe(true);
    });

    it('should return false when server is not reachable', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      const result = await client.checkConnection();

      expect(result).toBe(false);
    });
  });

  describe('listModels', () => {
    it('should return list of model names', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          models: [
            { name: 'llama2', modified_at: '2024-01-01', size: 1000, digest: 'abc' },
            { name: 'mistral', modified_at: '2024-01-02', size: 2000, digest: 'def' },
          ],
        }),
      });

      const models = await client.listModels();

      expect(models).toEqual(['llama2', 'mistral']);
    });

    it('should throw OllamaError on failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      await expect(client.listModels()).rejects.toThrow(OllamaError);
    });
  });

  describe('generate', () => {
    const validRequest: GenerateRequest = {
      model: 'llama2',
      prompt: 'Hello, world!',
    };

    const mockResponse: GenerateResponse = {
      model: 'llama2',
      response: 'Hello! How can I help you today?',
      done: true,
      context: [1, 2, 3],
      total_duration: 1000000000,
      load_duration: 100000000,
      eval_count: 10,
      eval_duration: 500000000,
    };

    it('should generate text successfully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.generate(validRequest);

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        `${OLLAMA_DEFAULT_CONFIG.baseUrl}/api/generate`,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...validRequest,
            stream: false,
          }),
          signal: expect.any(AbortSignal),
        })
      );
    });

    it('should send options when provided', async () => {
      const requestWithOptions: GenerateRequest = {
        model: 'llama2',
        prompt: 'Test prompt',
        options: {
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 100,
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      await client.generate(requestWithOptions);

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: JSON.stringify({
            ...requestWithOptions,
            stream: false,
          }),
        })
      );
    });

    it('should throw OllamaError on connection failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      await expect(client.generate(validRequest)).rejects.toMatchObject({
        code: OllamaErrorCode.CONNECTION_FAILED,
      });
    });

    it('should throw OllamaError on model not found (404)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      await expect(client.generate(validRequest)).rejects.toMatchObject({
        code: OllamaErrorCode.MODEL_NOT_FOUND,
      });
    });

    it('should throw OllamaError on server error (500)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(client.generate(validRequest)).rejects.toMatchObject({
        code: OllamaErrorCode.SERVER_ERROR,
      });
    });

    it('should throw OllamaError on invalid request (400)', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      });

      await expect(client.generate(validRequest)).rejects.toMatchObject({
        code: OllamaErrorCode.INVALID_REQUEST,
      });
    });

    it('should throw OllamaError on timeout (abort)', async () => {
      mockFetch.mockRejectedValueOnce(
        new DOMException('Aborted', 'AbortError')
      );

      await expect(client.generate(validRequest)).rejects.toMatchObject({
        code: OllamaErrorCode.TIMEOUT,
      });
    });

    it('should use custom base URL', async () => {
      const customUrl = 'http://custom:8080';
      const customClient = createOllamaClient({ baseUrl: customUrl });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      await customClient.generate(validRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        `${customUrl}/api/generate`,
        expect.any(Object)
      );
    });

    it('should validate response structure', async () => {
      // 잘못된 응답 구조
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invalid: 'response' }),
      });

      await expect(client.generate(validRequest)).rejects.toMatchObject({
        code: OllamaErrorCode.INVALID_REQUEST,
      });
    });
  });

  describe('abort', () => {
    it('should abort pending request', async () => {
      // 무한 대기 mock
      let rejectFn: (reason: unknown) => void;
      mockFetch.mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFn = reject;
          })
      );

      const generatePromise = client.generate({
        model: 'llama2',
        prompt: 'Test',
      });

      // 즉시 abort 호출
      client.abort();

      // AbortError로 요청 거부
      rejectFn!(new DOMException('Aborted', 'AbortError'));

      await expect(generatePromise).rejects.toMatchObject({
        code: OllamaErrorCode.ABORTED,
      });
    });

    it('should be able to make new request after abort', async () => {
      const mockResponse: GenerateResponse = {
        model: 'llama2',
        response: 'Test response',
        done: true,
      };

      // 첫 번째 요청 abort
      client.abort();

      // 두 번째 요청
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await client.generate({
        model: 'llama2',
        prompt: 'Test',
      });

      expect(result).toEqual(mockResponse);
    });
  });

  describe('getConfig', () => {
    it('should return current configuration', () => {
      const config = client.getConfig();

      expect(config.baseUrl).toBe(OLLAMA_DEFAULT_CONFIG.baseUrl);
      expect(config.connectionTimeoutMs).toBe(OLLAMA_DEFAULT_CONFIG.connectionTimeoutMs);
      expect(config.responseTimeoutMs).toBe(OLLAMA_DEFAULT_CONFIG.responseTimeoutMs);
      expect(config.maxRetries).toBe(OLLAMA_DEFAULT_CONFIG.maxRetries);
    });

    it('should return custom configuration when provided', () => {
      const customConfig = {
        baseUrl: 'http://custom:8080',
        connectionTimeoutMs: 5000,
        responseTimeoutMs: 60000,
        maxRetries: 5,
      };

      const customClient = createOllamaClient(customConfig);
      const config = customClient.getConfig();

      expect(config).toEqual(customConfig);
    });
  });

  describe('retry mechanism', () => {
    it('should retry on connection failure up to maxRetries', async () => {
      const clientWith2Retries = createOllamaClient({ maxRetries: 2 });

      // 첫 번째, 두 번째 실패, 세 번째 성공
      mockFetch
        .mockRejectedValueOnce(new Error('Connection refused'))
        .mockRejectedValueOnce(new Error('Connection refused'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            model: 'llama2',
            response: 'Success',
            done: true,
          }),
        });

      const result = await clientWith2Retries.generate({
        model: 'llama2',
        prompt: 'Test',
      });

      expect(result.response).toBe('Success');
      expect(mockFetch).toHaveBeenCalledTimes(3); // 초기 + 2 재시도
    });

    it('should throw after exhausting all retries', async () => {
      const clientWith2Retries = createOllamaClient({ maxRetries: 2 });

      // 모든 시도 실패
      mockFetch
        .mockRejectedValueOnce(new Error('Connection refused'))
        .mockRejectedValueOnce(new Error('Connection refused'))
        .mockRejectedValueOnce(new Error('Connection refused'));

      await expect(
        clientWith2Retries.generate({
          model: 'llama2',
          prompt: 'Test',
        })
      ).rejects.toMatchObject({
        code: OllamaErrorCode.CONNECTION_FAILED,
      });

      expect(mockFetch).toHaveBeenCalledTimes(3); // 초기 + 2 재시도
    });

    it('should not retry on 4xx errors', async () => {
      // 400 에러는 재시도하지 않음
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      });

      await expect(
        client.generate({
          model: 'llama2',
          prompt: 'Test',
        })
      ).rejects.toMatchObject({
        code: OllamaErrorCode.INVALID_REQUEST,
      });

      expect(mockFetch).toHaveBeenCalledTimes(1); // 재시도 없음
    });

    it('should not retry on abort', async () => {
      mockFetch.mockRejectedValueOnce(
        new DOMException('Aborted', 'AbortError')
      );

      await expect(
        client.generate({
          model: 'llama2',
          prompt: 'Test',
        })
      ).rejects.toThrow();

      expect(mockFetch).toHaveBeenCalledTimes(1); // 재시도 없음
    });
  });
});
