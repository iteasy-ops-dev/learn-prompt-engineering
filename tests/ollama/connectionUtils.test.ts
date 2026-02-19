/**
 * Ollama API 연결 테스트 유틸리티 테스트
 * @spec specs/02-ollama-api.md
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  checkOllamaConnection,
  listOllamaModels,
  createConnectionChecker,
  type ConnectionStatus,
  type ConnectionCheckResult,
} from '../../src/ollama/connectionUtils';
import {
  OLLAMA_DEFAULT_CONFIG,
  OllamaError,
  OllamaErrorCode,
} from '../../src/ollama';

// fetch 모킹
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('Ollama Connection Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('checkOllamaConnection', () => {
    it('should return true when server is reachable', async () => {
      // /api/tags 엔드포인트가 정상 응답하면 연결 성공
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      const result = await checkOllamaConnection();

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        `${OLLAMA_DEFAULT_CONFIG.baseUrl}/api/tags`,
        expect.objectContaining({
          method: 'GET',
          signal: expect.any(AbortSignal),
        })
      );
    });

    it('should return false when server is not reachable', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      const result = await checkOllamaConnection();

      expect(result).toBe(false);
    });

    it('should return false on HTTP error response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const result = await checkOllamaConnection();

      expect(result).toBe(false);
    });

    it('should use custom base URL when provided', async () => {
      const customUrl = 'http://custom:8080';
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      await checkOllamaConnection({ baseUrl: customUrl });

      expect(mockFetch).toHaveBeenCalledWith(
        `${customUrl}/api/tags`,
        expect.any(Object)
      );
    });

    it('should return false on abort (timeout simulation)', async () => {
      // AbortError 시뮬레이션 - 실제 abort 시 발생하는 에러
      mockFetch.mockRejectedValueOnce(
        new DOMException('Aborted', 'AbortError')
      );

      const result = await checkOllamaConnection();

      expect(result).toBe(false);
    });
  });

  describe('listOllamaModels', () => {
    it('should return list of model names', async () => {
      const mockModels = {
        models: [
          { name: 'llama2', modified_at: '2024-01-01', size: 1000, digest: 'abc' },
          { name: 'mistral', modified_at: '2024-01-02', size: 2000, digest: 'def' },
          { name: 'codellama', modified_at: '2024-01-03', size: 3000, digest: 'ghi' },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockModels,
      });

      const models = await listOllamaModels();

      expect(models).toEqual(['llama2', 'mistral', 'codellama']);
    });

    it('should return empty array when no models are installed', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      const models = await listOllamaModels();

      expect(models).toEqual([]);
    });

    it('should throw OllamaError on connection failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      await expect(listOllamaModels()).rejects.toThrow(OllamaError);

      // 새로운 mock 설정 후 다시 테스트
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));
      await expect(listOllamaModels()).rejects.toMatchObject({
        code: OllamaErrorCode.CONNECTION_FAILED,
      });
    });

    it('should throw OllamaError on server error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(listOllamaModels()).rejects.toThrow(OllamaError);

      // 새로운 mock 설정 후 다시 테스트
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });
      await expect(listOllamaModels()).rejects.toMatchObject({
        code: OllamaErrorCode.SERVER_ERROR,
      });
    });

    it('should throw OllamaError on timeout (abort)', async () => {
      // AbortError 시뮬레이션
      mockFetch.mockRejectedValueOnce(
        new DOMException('Aborted', 'AbortError')
      );

      await expect(listOllamaModels()).rejects.toThrow(OllamaError);

      // 새로운 mock 설정 후 다시 테스트
      mockFetch.mockRejectedValueOnce(
        new DOMException('Aborted', 'AbortError')
      );
      await expect(listOllamaModels()).rejects.toMatchObject({
        code: OllamaErrorCode.TIMEOUT,
      });
    });

    it('should use custom base URL when provided', async () => {
      const customUrl = 'http://custom:8080';
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      await listOllamaModels({ baseUrl: customUrl });

      expect(mockFetch).toHaveBeenCalledWith(
        `${customUrl}/api/tags`,
        expect.any(Object)
      );
    });

    it('should throw OllamaError with INVALID_REQUEST on 400 error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
      });

      await expect(listOllamaModels()).rejects.toMatchObject({
        code: OllamaErrorCode.INVALID_REQUEST,
      });
    });

    it('should throw OllamaError with MODEL_NOT_FOUND on 404 error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      await expect(listOllamaModels()).rejects.toMatchObject({
        code: OllamaErrorCode.MODEL_NOT_FOUND,
      });
    });
  });

  describe('createConnectionChecker', () => {
    it('should create a connection checker with status tracking', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [{ name: 'llama2' }] }),
      });

      const checker = createConnectionChecker();

      expect(checker.getStatus()).toBe('disconnected');

      const result = await checker.check();

      expect(result.connected).toBe(true);
      expect(result.models).toEqual(['llama2']);
      expect(checker.getStatus()).toBe('connected');
    });

    it('should update status to connecting during check', async () => {
      let resolvePromise: (value: unknown) => void;
      mockFetch.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          })
      );

      const checker = createConnectionChecker();
      const checkPromise = checker.check();

      // 연결 중 상태 확인
      expect(checker.getStatus()).toBe('connecting');

      // 응답 해결
      resolvePromise!({
        ok: true,
        json: async () => ({ models: [] }),
      });

      await checkPromise;
      expect(checker.getStatus()).toBe('connected');
    });

    it('should update status to disconnected on failure', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

      const checker = createConnectionChecker();
      const result = await checker.check();

      expect(result.connected).toBe(false);
      expect(result.error).toBeDefined();
      expect(checker.getStatus()).toBe('disconnected');
    });

    it('should return last check result', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [{ name: 'llama2' }] }),
      });

      const checker = createConnectionChecker();

      expect(checker.getLastResult()).toBeNull();

      await checker.check();

      const lastResult = checker.getLastResult();
      expect(lastResult).not.toBeNull();
      expect(lastResult?.connected).toBe(true);
      expect(lastResult?.models).toEqual(['llama2']);
      expect(lastResult?.checkedAt).toBeInstanceOf(Date);
    });

    it('should use custom config', async () => {
      const customUrl = 'http://custom:8080';
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ models: [] }),
      });

      const checker = createConnectionChecker({ baseUrl: customUrl });
      await checker.check();

      expect(mockFetch).toHaveBeenCalledWith(
        `${customUrl}/api/tags`,
        expect.any(Object)
      );
    });

    it('should preserve error details in failure result', async () => {
      mockFetch.mockRejectedValueOnce(new Error('ECONNREFUSED'));

      const checker = createConnectionChecker();
      const result = await checker.check();

      expect(result.connected).toBe(false);
      expect(result.error).toBeInstanceOf(OllamaError);
      expect(result.error?.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
      expect(result.error?.details).toContain('ECONNREFUSED');
    });
  });

  describe('ConnectionStatus type', () => {
    it('should have correct status values', () => {
      const statuses: ConnectionStatus[] = ['connected', 'connecting', 'disconnected'];
      expect(statuses).toHaveLength(3);
    });
  });

  describe('ConnectionCheckResult type', () => {
    it('should have correct shape for success', () => {
      const successResult: ConnectionCheckResult = {
        connected: true,
        models: ['llama2'],
        checkedAt: new Date(),
      };

      expect(successResult.connected).toBe(true);
      expect(successResult.models).toBeDefined();
      expect(successResult.error).toBeUndefined();
    });

    it('should have correct shape for failure', () => {
      const failureResult: ConnectionCheckResult = {
        connected: false,
        error: new OllamaError(OllamaErrorCode.CONNECTION_FAILED),
        checkedAt: new Date(),
      };

      expect(failureResult.connected).toBe(false);
      expect(failureResult.models).toBeUndefined();
      expect(failureResult.error).toBeDefined();
    });
  });
});
