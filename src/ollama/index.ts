/**
 * Ollama API 모듈 엔트리 포인트
 * @spec specs/02-ollama-api.md
 */

export {
  // 상수
  OLLAMA_DEFAULT_CONFIG,
  OLLAMA_ERROR_MESSAGES,
  // 인터페이스
  type GenerateOptions,
  type GenerateRequest,
  type GenerateResponse,
  type ModelInfo,
  type ModelsListResponse,
  type OllamaClient,
  type OllamaClientConfig,
  type OnTokenCallback,
  type OnCompleteCallback,
  // Enum
  OllamaErrorCode,
  // 클래스
  OllamaError,
  // 타입 가드
  isGenerateRequest,
  isGenerateResponse,
  isOllamaErrorCode,
} from './types';

// 연결 유틸리티
export {
  checkOllamaConnection,
  listOllamaModels,
  createConnectionChecker,
  type ConnectionStatus,
  type ConnectionCheckOptions,
  type ConnectionCheckResult,
  type ConnectionChecker,
} from './connectionUtils';

// Ollama 클라이언트
export {
  createOllamaClient,
  type OllamaClientInstance,
} from './ollamaClient';

// 에러 핸들링 유틸리티
export {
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
  type ErrorRecoveryAction,
  type ErrorDetails,
  type HandleErrorResult,
} from './errorHandling';

// 응답 캐싱
export {
  createResponseCache,
  generateCacheKey,
  isCacheEntryValid,
  type CacheConfig,
  type CacheEntry,
  type CachedResponse,
  type CacheStats,
  type ResponseCache,
} from './responseCache';
