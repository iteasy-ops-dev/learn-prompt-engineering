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

  describe('generateStream', () => {
    const validRequest: GenerateRequest = {
      model: 'llama2',
      prompt: 'Hello, world!',
    };

    /**
     * 스트리밍 응답을 시뮬레이션하는 ReadableStream 생성
     */
    const createMockStreamResponse = (chunks: Array<{ response: string; done: boolean; model?: string }>) => {
      const encoder = new TextEncoder();

      return new ReadableStream({
        start(controller) {
          for (const chunk of chunks) {
            const fullChunk = { model: 'llama2', ...chunk };
            controller.enqueue(encoder.encode(JSON.stringify(fullChunk) + '\n'));
          }
          controller.close();
        },
      });
    };

    it('should stream tokens successfully', async () => {
      const streamChunks = [
        { response: 'Hello', done: false },
        { response: ' world', done: false },
        { response: '!', done: true, eval_count: 3 },
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: createMockStreamResponse(streamChunks),
      });

      const tokens: string[] = [];
      let completeResponse: GenerateResponse | null = null;

      await client.generateStream(
        validRequest,
        (token) => tokens.push(token),
        (response) => { completeResponse = response; }
      );

      expect(tokens).toEqual(['Hello', ' world', '!']);
      expect(completeResponse).toMatchObject({
        model: 'llama2',
        response: 'Hello world!',
        done: true,
      });
    });

    it('should call fetch with stream: true', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: createMockStreamResponse([
          { response: 'Test', done: true },
        ]),
      });

      await client.generateStream(
        validRequest,
        () => {},
        () => {}
      );

      expect(mockFetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          body: expect.stringContaining('"stream":true'),
        })
      );
    });

    it('should throw OllamaError on connection failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      await expect(
        client.generateStream(
          validRequest,
          () => {},
          () => {}
        )
      ).rejects.toMatchObject({
        code: OllamaErrorCode.CONNECTION_FAILED,
      });
    });

    it('should throw OllamaError on HTTP error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(
        client.generateStream(
          validRequest,
          () => {},
          () => {}
        )
      ).rejects.toMatchObject({
        code: OllamaErrorCode.SERVER_ERROR,
      });
    });

    it('should throw OllamaError when body is null', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: null,
      });

      await expect(
        client.generateStream(
          validRequest,
          () => {},
          () => {}
        )
      ).rejects.toMatchObject({
        code: OllamaErrorCode.SERVER_ERROR,
      });
    });

    it('should be abortable during streaming', async () => {
      // abort 호출 시 reader.read()에서 AbortError가 발생하도록 시뮬레이션
      const encoder = new TextEncoder();
      let readCallCount = 0;
      let abortSignal: AbortSignal;

      // AbortSignal을 캡처
      mockFetch.mockImplementationOnce((_url: string, options: RequestInit) => {
        abortSignal = options.signal!;

        const mockBody = {
          getReader: () => ({
            read: async () => {
              readCallCount++;

              if (readCallCount === 1) {
                // 첫 번째 청크 반환
                return {
                  done: false,
                  value: encoder.encode(JSON.stringify({ model: 'llama2', response: 'First', done: false }) + '\n'),
                };
              }

              // 두 번째 read 호출 시 abort 상태 확인
              if (abortSignal.aborted) {
                throw new DOMException('Aborted', 'AbortError');
              }

              // abort 되지 않았으면 완료
              return { done: true, value: undefined };
            },
            releaseLock: () => {},
          }),
        };

        return Promise.resolve({
          ok: true,
          body: mockBody,
        });
      });

      const tokens: string[] = [];

      const streamPromise = client.generateStream(
        validRequest,
        (token) => {
          tokens.push(token);
          // 첫 번째 토큰 수신 후 abort
          client.abort();
        },
        () => {}
      );

      // abort() 후 AbortError 발생 예상
      await expect(streamPromise).rejects.toMatchObject({
        code: OllamaErrorCode.ABORTED,
      });

      expect(tokens).toEqual(['First']);
    });

    it('should retry on connection failure', async () => {
      const streamChunks = [
        { response: 'Success', done: true },
      ];

      // 첫 번째 실패, 두 번째 성공
      mockFetch
        .mockRejectedValueOnce(new Error('Connection refused'))
        .mockResolvedValueOnce({
          ok: true,
          body: createMockStreamResponse(streamChunks),
        });

      let completeResponse: GenerateResponse | null = null;

      await client.generateStream(
        validRequest,
        () => {},
        (response) => { completeResponse = response; }
      );

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(completeResponse!.response).toBe('Success');
    });

    it('should handle empty response gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: createMockStreamResponse([
          { response: '', done: true },
        ]),
      });

      const tokens: string[] = [];
      let completeResponse: GenerateResponse | null = null;

      await client.generateStream(
        validRequest,
        (token) => tokens.push(token),
        (response) => { completeResponse = response; }
      );

      expect(tokens).toEqual(['']);
      expect(completeResponse!.response).toBe('');
    });

    it('should handle malformed JSON in stream gracefully', async () => {
      const encoder = new TextEncoder();
      const malformedStream = new ReadableStream({
        start(controller) {
          // 잘못된 JSON
          controller.enqueue(encoder.encode('invalid json\n'));
          // 올바른 JSON
          controller.enqueue(encoder.encode(JSON.stringify({ model: 'llama2', response: 'Valid', done: true }) + '\n'));
          controller.close();
        },
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        body: malformedStream,
      });

      const tokens: string[] = [];
      let completeResponse: GenerateResponse | null = null;

      // 잘못된 JSON은 무시하고 계속 진행해야 함
      await client.generateStream(
        validRequest,
        (token) => tokens.push(token),
        (response) => { completeResponse = response; }
      );

      expect(tokens).toEqual(['Valid']);
      expect(completeResponse!.response).toBe('Valid');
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
