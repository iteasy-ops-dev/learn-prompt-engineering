/**
 * Ollama API 관련 타입 정의
 * @spec specs/02-ollama-api.md
 */

/**
 * Ollama 서버 기본 설정
 */
export const OLLAMA_DEFAULT_CONFIG = {
  /** 기본 URL */
  baseUrl: 'http://localhost:11434',
  /** 연결 타임아웃 (10초) */
  connectionTimeoutMs: 10 * 1000,
  /** 응답 타임아웃 (120초) */
  responseTimeoutMs: 120 * 1000,
  /** 재시도 횟수 */
  maxRetries: 3,
} as const;

/**
 * 텍스트 생성 요청 옵션
 */
export interface GenerateOptions {
  /** 온도 (창의성 조절, 0.0-2.0) */
  temperature?: number;
  /** Top-p 샘플링 (0.0-1.0) */
  top_p?: number;
  /** Top-k 샘플링 (1-100) */
  top_k?: number;
  /** 최대 토큰 수 */
  max_tokens?: number;
}

/**
 * 텍스트 생성 요청 인터페이스
 */
export interface GenerateRequest {
  /** 사용할 모델 이름 */
  model: string;
  /** 프롬프트 텍스트 */
  prompt: string;
  /** 스트리밍 응답 여부 */
  stream?: boolean;
  /** 생성 옵션 */
  options?: GenerateOptions;
}

/**
 * 텍스트 생성 응답 인터페이스
 */
export interface GenerateResponse {
  /** 사용된 모델 이름 */
  model: string;
  /** 생성된 응답 텍스트 */
  response: string;
  /** 완료 여부 */
  done: boolean;
  /** 컨텍스트 토큰 (다음 요청에 사용 가능) */
  context?: number[];
  /** 총 소요 시간 (나노초) */
  total_duration?: number;
  /** 모델 로드 시간 (나노초) */
  load_duration?: number;
  /** 평가된 토큰 수 */
  eval_count?: number;
  /** 평가 소요 시간 (나노초) */
  eval_duration?: number;
}

/**
 * 모델 정보 인터페이스
 */
export interface ModelInfo {
  /** 모델 이름 */
  name: string;
  /** 수정 시간 */
  modified_at: string;
  /** 모델 크기 (바이트) */
  size: number;
  /** 모델 다이제스트 */
  digest: string;
}

/**
 * 모델 목록 응답 인터페이스
 */
export interface ModelsListResponse {
  /** 설치된 모델 목록 */
  models: ModelInfo[];
}

/**
 * Ollama 에러 코드
 */
export enum OllamaErrorCode {
  /** 서버 연결 실패 */
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  /** 모델을 찾을 수 없음 */
  MODEL_NOT_FOUND = 'MODEL_NOT_FOUND',
  /** 요청 타임아웃 */
  TIMEOUT = 'TIMEOUT',
  /** 잘못된 요청 */
  INVALID_REQUEST = 'INVALID_REQUEST',
  /** 서버 에러 */
  SERVER_ERROR = 'SERVER_ERROR',
  /** 요청 중단됨 */
  ABORTED = 'ABORTED',
}

/**
 * 에러 코드별 사용자 친화적 메시지
 */
export const OLLAMA_ERROR_MESSAGES: Record<OllamaErrorCode, string> = {
  [OllamaErrorCode.CONNECTION_FAILED]:
    'API 서버에 연결할 수 없습니다. API 키와 네트워크 연결을 확인해주세요.',
  [OllamaErrorCode.MODEL_NOT_FOUND]:
    '요청한 모델을 찾을 수 없습니다. 설치된 모델을 확인해주세요.',
  [OllamaErrorCode.TIMEOUT]: '응답 시간이 초과되었습니다. 다시 시도해주세요.',
  [OllamaErrorCode.INVALID_REQUEST]:
    '잘못된 요청입니다. 입력 값을 확인해주세요.',
  [OllamaErrorCode.SERVER_ERROR]:
    '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  [OllamaErrorCode.ABORTED]: '요청이 중단되었습니다.',
};

/**
 * Ollama 에러 클래스
 */
export class OllamaError extends Error {
  /** 에러 코드 */
  readonly code: OllamaErrorCode;
  /** 추가 상세 정보 */
  readonly details?: string;

  constructor(code: OllamaErrorCode, details?: string) {
    super(OLLAMA_ERROR_MESSAGES[code]);
    this.name = 'OllamaError';
    this.code = code;
    this.details = details;
  }
}

/**
 * 스트리밍 토큰 콜백 타입
 */
export type OnTokenCallback = (token: string) => void;

/**
 * 스트리밍 완료 콜백 타입
 */
export type OnCompleteCallback = (response: GenerateResponse) => void;

/**
 * Ollama 클라이언트 설정 인터페이스
 */
export interface OllamaClientConfig {
  /** Ollama 서버 URL */
  baseUrl?: string;
  /** 연결 타임아웃 (밀리초) */
  connectionTimeoutMs?: number;
  /** 응답 타임아웃 (밀리초) */
  responseTimeoutMs?: number;
  /** 최대 재시도 횟수 */
  maxRetries?: number;
}

/**
 * Ollama 클라이언트 인터페이스
 * 로컬 Ollama 서버와 통신하여 LLM 응답을 받아오는 API 클라이언트
 */
export interface OllamaClient {
  /**
   * Ollama 서버 연결 확인
   * @returns 연결 성공 여부
   * @throws OllamaError CONNECTION_FAILED 에러
   */
  checkConnection(): Promise<boolean>;

  /**
   * 사용 가능한 모델 목록 조회
   * @returns 모델 이름 배열
   * @throws OllamaError CONNECTION_FAILED 또는 SERVER_ERROR
   */
  listModels(): Promise<string[]>;

  /**
   * 텍스트 생성 (일반 응답)
   * @param request 생성 요청 파라미터
   * @returns 생성 응답
   * @throws OllamaError 다양한 에러
   */
  generate(request: GenerateRequest): Promise<GenerateResponse>;

  /**
   * 텍스트 생성 (스트리밍 응답)
   * @param request 생성 요청 파라미터
   * @param onToken 토큰별 콜백 함수
   * @param onComplete 완료 시 콜백 함수
   * @throws OllamaError 다양한 에러
   */
  generateStream(
    request: GenerateRequest,
    onToken: OnTokenCallback,
    onComplete: OnCompleteCallback
  ): Promise<void>;

  /**
   * 진행 중인 요청 중단
   */
  abort(): void;
}

/**
 * GenerateRequest 타입 가드
 */
export function isGenerateRequest(obj: unknown): obj is GenerateRequest {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  return (
    typeof candidate.model === 'string' &&
    candidate.model.length > 0 &&
    typeof candidate.prompt === 'string'
  );
}

/**
 * GenerateResponse 타입 가드
 */
export function isGenerateResponse(obj: unknown): obj is GenerateResponse {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  return (
    typeof candidate.model === 'string' &&
    typeof candidate.response === 'string' &&
    typeof candidate.done === 'boolean'
  );
}

/**
 * OllamaErrorCode 타입 가드
 */
export function isOllamaErrorCode(value: unknown): value is OllamaErrorCode {
  return (
    typeof value === 'string' &&
    Object.values(OllamaErrorCode).includes(value as OllamaErrorCode)
  );
}
