/**
 * Ollama 에러 핸들링 유틸리티 테스트
 * @spec specs/02-ollama-api.md
 */

import { describe, it, expect } from 'vitest';
import {
  toOllamaError,
  getErrorDetails,
  formatErrorMessage,
  isRetryableError,
  isUserInputError,
  isConnectionError,
  isModelError,
  getErrorTitle,
  getUserFriendlyMessage,
  handleError,
  tryCatch,
} from '../../src/ollama/errorHandling';
import {
  OllamaError,
  OllamaErrorCode,
  OLLAMA_ERROR_MESSAGES,
} from '../../src/ollama';

describe('errorHandling', () => {
  describe('toOllamaError', () => {
    it('should return same error if already OllamaError', () => {
      const original = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
      const result = toOllamaError(original);

      expect(result).toBe(original);
    });

    it('should convert AbortError to TIMEOUT', () => {
      const abortError = new DOMException('Aborted', 'AbortError');
      const result = toOllamaError(abortError);

      expect(result).toBeInstanceOf(OllamaError);
      expect(result.code).toBe(OllamaErrorCode.TIMEOUT);
    });

    it('should convert TypeError to CONNECTION_FAILED', () => {
      const typeError = new TypeError('Failed to fetch');
      const result = toOllamaError(typeError);

      expect(result).toBeInstanceOf(OllamaError);
      expect(result.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
      expect(result.details).toBe('Failed to fetch');
    });

    it('should detect abort message in Error', () => {
      const error = new Error('Request was aborted');
      const result = toOllamaError(error);

      expect(result.code).toBe(OllamaErrorCode.ABORTED);
    });

    it('should detect timeout message in Error', () => {
      const error = new Error('Request timeout exceeded');
      const result = toOllamaError(error);

      expect(result.code).toBe(OllamaErrorCode.TIMEOUT);
    });

    it('should detect network message in Error', () => {
      const error = new Error('Network error occurred');
      const result = toOllamaError(error);

      expect(result.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
    });

    it('should detect connection refused message', () => {
      const error = new Error('Connection refused');
      const result = toOllamaError(error);

      expect(result.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
    });

    it('should convert unknown Error to CONNECTION_FAILED', () => {
      const error = new Error('Unknown error');
      const result = toOllamaError(error);

      expect(result.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
    });

    it('should convert non-Error to SERVER_ERROR', () => {
      const result = toOllamaError('string error');

      expect(result).toBeInstanceOf(OllamaError);
      expect(result.code).toBe(OllamaErrorCode.SERVER_ERROR);
      expect(result.details).toBe('string error');
    });

    it('should handle null/undefined', () => {
      expect(toOllamaError(null).code).toBe(OllamaErrorCode.SERVER_ERROR);
      expect(toOllamaError(undefined).code).toBe(OllamaErrorCode.SERVER_ERROR);
    });
  });

  describe('getErrorDetails', () => {
    it('should return complete error details', () => {
      const error = new OllamaError(
        OllamaErrorCode.CONNECTION_FAILED,
        'Connection refused on port 11434'
      );
      const details = getErrorDetails(error);

      expect(details.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
      expect(details.message).toBe(
        OLLAMA_ERROR_MESSAGES[OllamaErrorCode.CONNECTION_FAILED]
      );
      expect(details.technicalDetails).toBe('Connection refused on port 11434');
      expect(details.isRecoverable).toBe(true);
      expect(details.suggestedActions).toBeDefined();
      expect(details.suggestedActions.length).toBeGreaterThan(0);
    });

    it('should return isRecoverable false for INVALID_REQUEST', () => {
      const error = new OllamaError(OllamaErrorCode.INVALID_REQUEST);
      const details = getErrorDetails(error);

      expect(details.isRecoverable).toBe(false);
    });

    it('should return suggested actions for CONNECTION_FAILED', () => {
      const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
      const details = getErrorDetails(error);

      expect(details.suggestedActions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'check_connection',
          }),
          expect.objectContaining({
            type: 'retry',
          }),
        ])
      );
    });

    it('should return suggested actions for MODEL_NOT_FOUND', () => {
      const error = new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND);
      const details = getErrorDetails(error);

      expect(details.suggestedActions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'select_model',
          }),
        ])
      );
    });
  });

  describe('formatErrorMessage', () => {
    it('should return user-friendly message', () => {
      const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
      const message = formatErrorMessage(error);

      expect(message).toBe(
        OLLAMA_ERROR_MESSAGES[OllamaErrorCode.CONNECTION_FAILED]
      );
    });

    it('should include details when requested', () => {
      const error = new OllamaError(
        OllamaErrorCode.CONNECTION_FAILED,
        'Port 11434 not open'
      );
      const message = formatErrorMessage(error, true);

      expect(message).toContain('Port 11434 not open');
      expect(message).toContain('상세:');
    });

    it('should not include details if not present', () => {
      const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
      const message = formatErrorMessage(error, true);

      expect(message).not.toContain('상세:');
    });

    it('should handle non-OllamaError', () => {
      const error = new Error('Something went wrong');
      const message = formatErrorMessage(error);

      expect(typeof message).toBe('string');
      expect(message.length).toBeGreaterThan(0);
    });
  });

  describe('isRetryableError', () => {
    it('should return true for CONNECTION_FAILED', () => {
      const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
      expect(isRetryableError(error)).toBe(true);
    });

    it('should return false for MODEL_NOT_FOUND', () => {
      const error = new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for TIMEOUT', () => {
      const error = new OllamaError(OllamaErrorCode.TIMEOUT);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for INVALID_REQUEST', () => {
      const error = new OllamaError(OllamaErrorCode.INVALID_REQUEST);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for SERVER_ERROR', () => {
      const error = new OllamaError(OllamaErrorCode.SERVER_ERROR);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should return false for ABORTED', () => {
      const error = new OllamaError(OllamaErrorCode.ABORTED);
      expect(isRetryableError(error)).toBe(false);
    });

    it('should handle non-OllamaError', () => {
      const error = new Error('Connection refused');
      // "Connection refused" 메시지는 CONNECTION_FAILED로 변환되어 재시도 가능
      expect(isRetryableError(error)).toBe(true);
    });
  });

  describe('isUserInputError', () => {
    it('should return true for INVALID_REQUEST', () => {
      const error = new OllamaError(OllamaErrorCode.INVALID_REQUEST);
      expect(isUserInputError(error)).toBe(true);
    });

    it('should return false for other errors', () => {
      expect(
        isUserInputError(new OllamaError(OllamaErrorCode.CONNECTION_FAILED))
      ).toBe(false);
      expect(
        isUserInputError(new OllamaError(OllamaErrorCode.SERVER_ERROR))
      ).toBe(false);
    });
  });

  describe('isConnectionError', () => {
    it('should return true for CONNECTION_FAILED', () => {
      const error = new OllamaError(OllamaErrorCode.CONNECTION_FAILED);
      expect(isConnectionError(error)).toBe(true);
    });

    it('should return true for TIMEOUT', () => {
      const error = new OllamaError(OllamaErrorCode.TIMEOUT);
      expect(isConnectionError(error)).toBe(true);
    });

    it('should return false for other errors', () => {
      expect(
        isConnectionError(new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND))
      ).toBe(false);
      expect(
        isConnectionError(new OllamaError(OllamaErrorCode.INVALID_REQUEST))
      ).toBe(false);
    });
  });

  describe('isModelError', () => {
    it('should return true for MODEL_NOT_FOUND', () => {
      const error = new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND);
      expect(isModelError(error)).toBe(true);
    });

    it('should return false for other errors', () => {
      expect(
        isModelError(new OllamaError(OllamaErrorCode.CONNECTION_FAILED))
      ).toBe(false);
      expect(
        isModelError(new OllamaError(OllamaErrorCode.SERVER_ERROR))
      ).toBe(false);
    });
  });

  describe('getErrorTitle', () => {
    it('should return Korean title for each error code', () => {
      expect(getErrorTitle(OllamaErrorCode.CONNECTION_FAILED)).toBe('연결 실패');
      expect(getErrorTitle(OllamaErrorCode.MODEL_NOT_FOUND)).toBe(
        '모델을 찾을 수 없음'
      );
      expect(getErrorTitle(OllamaErrorCode.TIMEOUT)).toBe('응답 시간 초과');
      expect(getErrorTitle(OllamaErrorCode.INVALID_REQUEST)).toBe('잘못된 요청');
      expect(getErrorTitle(OllamaErrorCode.SERVER_ERROR)).toBe('서버 오류');
      expect(getErrorTitle(OllamaErrorCode.ABORTED)).toBe('요청 중단됨');
    });
  });

  describe('getUserFriendlyMessage', () => {
    it('should return user-friendly message for each error code', () => {
      Object.values(OllamaErrorCode).forEach((code) => {
        const message = getUserFriendlyMessage(code);
        expect(typeof message).toBe('string');
        expect(message.length).toBeGreaterThan(0);
        expect(message).toBe(OLLAMA_ERROR_MESSAGES[code]);
      });
    });
  });

  describe('handleError', () => {
    it('should return complete error handling result', () => {
      const error = new OllamaError(
        OllamaErrorCode.CONNECTION_FAILED,
        'Port 11434 not open'
      );
      const result = handleError(error);

      expect(result.handled).toBe(true);
      expect(result.details.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
      expect(result.displayMessage).toBe(
        OLLAMA_ERROR_MESSAGES[OllamaErrorCode.CONNECTION_FAILED]
      );
      expect(result.logMessage).toContain(OllamaErrorCode.CONNECTION_FAILED);
      expect(result.logMessage).toContain('Port 11434 not open');
    });

    it('should handle non-OllamaError', () => {
      const error = new Error('Something went wrong');
      const result = handleError(error);

      expect(result.handled).toBe(true);
      expect(result.details).toBeDefined();
      expect(result.displayMessage).toBeDefined();
      expect(result.logMessage).toBeDefined();
    });

    it('should format logMessage without details when not present', () => {
      const error = new OllamaError(OllamaErrorCode.TIMEOUT);
      const result = handleError(error);

      expect(result.logMessage).toBe(
        `[${OllamaErrorCode.TIMEOUT}] ${OLLAMA_ERROR_MESSAGES[OllamaErrorCode.TIMEOUT]}`
      );
    });
  });

  describe('tryCatch', () => {
    it('should return [null, result] on success', async () => {
      const successPromise = Promise.resolve('success');
      const [error, result] = await tryCatch(successPromise);

      expect(error).toBeNull();
      expect(result).toBe('success');
    });

    it('should return [OllamaError, null] on failure', async () => {
      const failPromise = Promise.reject(new Error('Failed'));
      const [error, result] = await tryCatch(failPromise);

      expect(error).toBeInstanceOf(OllamaError);
      expect(result).toBeNull();
    });

    it('should convert Error to OllamaError', async () => {
      const failPromise = Promise.reject(new Error('Connection refused'));
      const [error] = await tryCatch(failPromise);

      expect(error).toBeInstanceOf(OllamaError);
      expect(error?.code).toBe(OllamaErrorCode.CONNECTION_FAILED);
    });

    it('should handle rejected OllamaError', async () => {
      const originalError = new OllamaError(OllamaErrorCode.MODEL_NOT_FOUND);
      const failPromise = Promise.reject(originalError);
      const [error] = await tryCatch(failPromise);

      expect(error).toBe(originalError);
    });

    it('should work with async functions', async () => {
      const asyncFn = async (): Promise<number> => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 42;
      };

      const [error, result] = await tryCatch(asyncFn());

      expect(error).toBeNull();
      expect(result).toBe(42);
    });

    it('should work with failing async functions', async () => {
      const asyncFn = async (): Promise<number> => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        throw new Error('Async error');
      };

      const [error, result] = await tryCatch(asyncFn());

      expect(error).toBeInstanceOf(OllamaError);
      expect(result).toBeNull();
    });
  });
});
