/// <reference types="vite/client" />

/**
 * Vite 환경 변수 타입 선언
 * @description import.meta.env에서 사용할 환경 변수 타입 정의
 */
interface ImportMetaEnv {
  // ========================================
  // Ollama API 설정
  // ========================================

  /** Ollama 서버 기본 URL */
  readonly VITE_OLLAMA_BASE_URL?: string;

  /** 기본 모델 */
  readonly VITE_OLLAMA_DEFAULT_MODEL?: string;

  /** 연결 타임아웃 (밀리초) */
  readonly VITE_OLLAMA_CONNECTION_TIMEOUT?: string;

  /** 응답 타임아웃 (밀리초) */
  readonly VITE_OLLAMA_RESPONSE_TIMEOUT?: string;

  /** 최대 재시도 횟수 */
  readonly VITE_OLLAMA_MAX_RETRIES?: string;

  // ========================================
  // 앱 설정
  // ========================================

  /** 앱 이름 */
  readonly VITE_APP_NAME?: string;

  /** 앱 버전 */
  readonly VITE_APP_VERSION?: string;

  /** 디버그 모드 */
  readonly VITE_DEBUG?: string;

  // ========================================
  // Vite 내장 환경 변수
  // ========================================

  /** 실행 모드 (development, production, test) */
  readonly MODE: string;

  /** 개발 서버 실행 여부 */
  readonly DEV: boolean;

  /** 프로덕션 빌드 여부 */
  readonly PROD: boolean;

  /** SSR 여부 */
  readonly SSR: boolean;

  /** 앱 베이스 URL */
  readonly BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
