/**
 * Ollama API 타입 테스트
 * @spec specs/02-ollama-api.md
 */

import { describe, it, expect } from 'vitest';
import {
  OLLAMA_DEFAULT_CONFIG,
  OLLAMA_ERROR_MESSAGES,
  OllamaErrorCode,
  OllamaError,
  isGenerateRequest,
  isGenerateResponse,
  isOllamaErrorCode,
  type GenerateRequest,
  type GenerateResponse,
  type OllamaClient,
} from '../../src/ollama';

describe('Ollama Types', () => {
  describe('OLLAMA_DEFAULT_CONFIG', () => {
    it('should have correct default values', () => {
      expect(OLLAMA_DEFAULT_CONFIG.baseUrl).toBe('http://localhost:11434');
      expect(OLLAMA_DEFAULT_CONFIG.connectionTimeoutMs).toBe(10000);
      expect(OLLAMA_DEFAULT_CONFIG.responseTimeoutMs).toBe(120000);
      expect(OLLAMA_DEFAULT_CONFIG.maxRetries).toBe(3);
    });
  });

  describe('OllamaErrorCode', () => {
    it('should have all required error codes', () => {
      expect(OllamaErrorCode.CONNECTION_FAILED).toBe('CONNECTION_FAILED');
      expect(OllamaErrorCode.MODEL_NOT_FOUND).toBe('MODEL_NOT_FOUND');
      expect(OllamaErrorCode.TIMEOUT).toBe('TIMEOUT');
      expect(OllamaErrorCode.INVALID_REQUEST).toBe('INVALID_REQUEST');
      expect(OllamaErrorCode.SERVER_ERROR).toBe('SERVER_ERROR');
      expect(OllamaErrorCode.ABORTED).toBe('ABORTED');
    });
  });

  describe('OLLAMA_ERROR_MESSAGES', () => {
    it('should have user-friendly messages for all error codes', () => {
      // 모든 에러 코드에 대해 메시지가 존재하는지 확인
      Object.values(OllamaErrorCode).forEach((code) => {
        expect(OLLAMA_ERROR_MESSAGES[code]).toBeDefined();
        expect(typeof OLLAMA_ERROR_MESSAGES[code]).toBe('string');
        expect(OLLAMA_ERROR_MESSAGES[code].length).toBeGreaterThan(0);
      });
    });

    it('should have Korean error messages', () => {
      expect(OLLAMA_ERROR_MESSAGES[OllamaErrorCode.CONNECTION_FAILED]).toContain(
        'Ollama'
      );
      expect(OLLAMA_ERROR_MESSAGES[OllamaErrorCode.MODEL_NOT_FOUND]).toContain(
        '모델'
      );
      expect(OLLAMA_ERROR_MESSAGES[OllamaErrorCode.TIMEOUT]).toContain('시간');
    });
  });

  describe('OllamaError', () => {
    it('should create error with code and message', () => {
      const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(OllamaError);
      expect(error.name).toBe('OllamaError');
      expect(error.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
      expect(error.message).toBe(
        OLLAMA_ERROR_MESSAGES[OllamaErrorCode.CONNECTION_FAILED]
      );
      expect(error.details).toBeUndefined();
    });

    it('should create error with details', () => {
      const details = 'Connection refused on port 11434';
      const error = new OllamaError(
        OllamaErrorCode.CONNECTION_FAILED,
        details
      );

      expect(error.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
      expect(error.details).toBe(details);
    });

    it('should create error for each error code', () => {
      Object.values(OllamaErrorCode).forEach((code) => {
        const error = new OllamaError(code);
        expect(error.code).toBe(code);
        expect(error.message).toBe(OLLAMA_ERROR_MESSAGES[code]);
      });
    });
  });

  describe('isGenerateRequest', () => {
    it('should return true for valid GenerateRequest', () => {
      const validRequest: GenerateRequest = {
        model: 'llama2',
        prompt: 'Hello, world!',
      };
      expect(isGenerateRequest(validRequest)).toBe(true);
    });

    it('should return true for GenerateRequest with optional fields', () => {
      const validRequest: GenerateRequest = {
        model: 'mistral',
        prompt: 'Test prompt',
        stream: true,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 100,
        },
      };
      expect(isGenerateRequest(validRequest)).toBe(true);
    });

    it('should return false for null', () => {
      expect(isGenerateRequest(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isGenerateRequest(undefined)).toBe(false);
    });

    it('should return false for non-object', () => {
      expect(isGenerateRequest('string')).toBe(false);
      expect(isGenerateRequest(123)).toBe(false);
      expect(isGenerateRequest(true)).toBe(false);
    });

    it('should return false for missing model', () => {
      expect(isGenerateRequest({ prompt: 'test' })).toBe(false);
    });

    it('should return false for missing prompt', () => {
      expect(isGenerateRequest({ model: 'llama2' })).toBe(false);
    });

    it('should return false for empty model', () => {
      expect(isGenerateRequest({ model: '', prompt: 'test' })).toBe(false);
    });

    it('should return false for non-string model', () => {
      expect(isGenerateRequest({ model: 123, prompt: 'test' })).toBe(false);
    });

    it('should return false for non-string prompt', () => {
      expect(isGenerateRequest({ model: 'llama2', prompt: 123 })).toBe(false);
    });
  });

  describe('isGenerateResponse', () => {
    it('should return true for valid GenerateResponse', () => {
      const validResponse: GenerateResponse = {
        model: 'llama2',
        response: 'Hello!',
        done: true,
      };
      expect(isGenerateResponse(validResponse)).toBe(true);
    });

    it('should return true for GenerateResponse with optional fields', () => {
      const validResponse: GenerateResponse = {
        model: 'llama2',
        response: 'Hello!',
        done: true,
        context: [1, 2, 3],
        total_duration: 1000000,
        load_duration: 500000,
        eval_count: 10,
        eval_duration: 250000,
      };
      expect(isGenerateResponse(validResponse)).toBe(true);
    });

    it('should return false for null', () => {
      expect(isGenerateResponse(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isGenerateResponse(undefined)).toBe(false);
    });

    it('should return false for missing model', () => {
      expect(isGenerateResponse({ response: 'test', done: true })).toBe(false);
    });

    it('should return false for missing response', () => {
      expect(isGenerateResponse({ model: 'llama2', done: true })).toBe(false);
    });

    it('should return false for missing done', () => {
      expect(
        isGenerateResponse({ model: 'llama2', response: 'test' })
      ).toBe(false);
    });

    it('should return false for non-boolean done', () => {
      expect(
        isGenerateResponse({ model: 'llama2', response: 'test', done: 'yes' })
      ).toBe(false);
    });
  });

  describe('isOllamaErrorCode', () => {
    it('should return true for valid error codes', () => {
      Object.values(OllamaErrorCode).forEach((code) => {
        expect(isOllamaErrorCode(code)).toBe(true);
      });
    });

    it('should return false for invalid error codes', () => {
      expect(isOllamaErrorCode('INVALID_CODE')).toBe(false);
      expect(isOllamaErrorCode('')).toBe(false);
    });

    it('should return false for non-string values', () => {
      expect(isOllamaErrorCode(null)).toBe(false);
      expect(isOllamaErrorCode(undefined)).toBe(false);
      expect(isOllamaErrorCode(123)).toBe(false);
      expect(isOllamaErrorCode({})).toBe(false);
    });
  });

  describe('OllamaClient interface', () => {
    it('should define all required methods', () => {
      // 인터페이스가 올바르게 정의되었는지 확인하기 위한 타입 체크
      // 실제 구현이 없으므로 타입 레벨에서만 검증
      const mockClient: OllamaClient = {
        checkConnection: async () => true,
        listModels: async () => ['llama2', 'mistral'],
        generate: async () => ({
          model: 'llama2',
          response: 'test',
          done: true,
        }),
        generateStream: async () => {},
        abort: () => {},
      };

      // 모든 메서드가 존재하는지 확인
      expect(typeof mockClient.checkConnection).toBe('function');
      expect(typeof mockClient.listModels).toBe('function');
      expect(typeof mockClient.generate).toBe('function');
      expect(typeof mockClient.generateStream).toBe('function');
      expect(typeof mockClient.abort).toBe('function');
    });
  });
});
