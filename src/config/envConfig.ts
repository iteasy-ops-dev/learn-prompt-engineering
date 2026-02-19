/**
 * 환경 변수 관리 모듈
 * @description 애플리케이션 설정을 환경 변수에서 로드하고 관리
 * @spec IMPLEMENTATION_PLAN.md Phase 4.1 - 환경 변수 관리
 */

/**
 * Ollama API 설정 인터페이스
 */
export interface OllamaEnvConfig {
  /** Ollama 서버 기본 URL */
  baseUrl: string;
  /** 연결 타임아웃 (밀리초) */
  connectionTimeoutMs: number;
  /** 응답 타임아웃 (밀리초) */
  responseTimeoutMs: number;
  /** 최대 재시도 횟수 */
  maxRetries: number;
  /** 기본 모델 */
  defaultModel?: string;
}

/**
 * 앱 설정 인터페이스
 */
export interface AppEnvConfig {
  /** 앱 이름 */
  name: string;
  /** 앱 버전 */
  version: string;
  /** 실행 환경 */
  environment: 'development' | 'production' | 'test';
  /** 디버그 모드 */
  debug: boolean;
}

/**
 * 전체 환경 설정 인터페이스
 */
export interface EnvConfig {
  /** Ollama 관련 설정 */
  ollama: OllamaEnvConfig;
  /** 앱 관련 설정 */
  app: AppEnvConfig;
}

/**
 * 기본 설정 값
 */
const DEFAULT_CONFIG: EnvConfig = {
  ollama: {
    baseUrl: 'http://localhost:11434',
    connectionTimeoutMs: 10 * 1000, // 10초
    responseTimeoutMs: 120 * 1000, // 120초
    maxRetries: 3,
    defaultModel: 'llama2',
  },
  app: {
    name: 'leaning-prompt-engineering',
    version: '0.1.0',
    environment: 'development',
    debug: false,
  },
};

/**
 * 환경 변수에서 값을 가져오는 유틸리티 함수
 * Vite 환경에서는 import.meta.env 사용, Node.js에서는 process.env 사용
 */
function getEnvValue(key: string, defaultValue: string): string {
  // Vite 환경 (브라우저)
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return (import.meta.env[key] as string) || defaultValue;
  }

  // Node.js 환경 (테스트, 서버)
  if (typeof process !== 'undefined' && process.env) {
    return process.env[key] || defaultValue;
  }

  return defaultValue;
}

/**
 * 숫자형 환경 변수를 파싱하는 유틸리티 함수
 */
function parseEnvNumber(key: string, defaultValue: number): number {
  const value = getEnvValue(key, String(defaultValue));
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * 불린형 환경 변수를 파싱하는 유틸리티 함수
 */
function parseEnvBoolean(key: string, defaultValue: boolean): boolean {
  const value = getEnvValue(key, String(defaultValue));
  return value.toLowerCase() === 'true';
}

/**
 * 현재 환경(development/production/test) 판별
 */
function getCurrentEnvironment(): 'development' | 'production' | 'test' {
  const env = getEnvValue('NODE_ENV', 'development');
  const mode = getEnvValue('MODE', env);

  if (mode === 'production') return 'production';
  if (mode === 'test') return 'test';
  return 'development';
}

/**
 * 환경 설정 로드
 * 환경 변수에서 설정을 읽어 기본값과 병합
 */
export function getEnvConfig(): EnvConfig {
  const environment = getCurrentEnvironment();

  return {
    ollama: {
      baseUrl: getEnvValue(
        'VITE_OLLAMA_BASE_URL',
        DEFAULT_CONFIG.ollama.baseUrl
      ),
      connectionTimeoutMs: parseEnvNumber(
        'VITE_OLLAMA_CONNECTION_TIMEOUT',
        DEFAULT_CONFIG.ollama.connectionTimeoutMs
      ),
      responseTimeoutMs: parseEnvNumber(
        'VITE_OLLAMA_RESPONSE_TIMEOUT',
        DEFAULT_CONFIG.ollama.responseTimeoutMs
      ),
      maxRetries: parseEnvNumber(
        'VITE_OLLAMA_MAX_RETRIES',
        DEFAULT_CONFIG.ollama.maxRetries
      ),
      defaultModel: getEnvValue(
        'VITE_OLLAMA_DEFAULT_MODEL',
        DEFAULT_CONFIG.ollama.defaultModel || 'llama2'
      ),
    },
    app: {
      name: getEnvValue('VITE_APP_NAME', DEFAULT_CONFIG.app.name),
      version: getEnvValue('VITE_APP_VERSION', DEFAULT_CONFIG.app.version),
      environment,
      debug: parseEnvBoolean(
        'VITE_DEBUG',
        environment === 'development'
      ),
    },
  };
}

/**
 * URL 유효성 검사
 */
function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * 환경 설정 유효성 검사
 * @param config 검사할 설정
 * @returns 유효성 여부
 */
export function validateEnvConfig(config: EnvConfig): boolean {
  // Ollama URL 검사
  if (!isValidUrl(config.ollama.baseUrl)) {
    console.error(
      `[EnvConfig] Invalid Ollama base URL: ${config.ollama.baseUrl}`
    );
    return false;
  }

  // 타임아웃 값 검사
  if (config.ollama.connectionTimeoutMs <= 0) {
    console.error(
      `[EnvConfig] Invalid connection timeout: ${config.ollama.connectionTimeoutMs}`
    );
    return false;
  }

  if (config.ollama.responseTimeoutMs <= 0) {
    console.error(
      `[EnvConfig] Invalid response timeout: ${config.ollama.responseTimeoutMs}`
    );
    return false;
  }

  // 재시도 횟수 검사
  if (config.ollama.maxRetries < 0) {
    console.error(
      `[EnvConfig] Invalid max retries: ${config.ollama.maxRetries}`
    );
    return false;
  }

  // 앱 이름 검사
  if (!config.app.name || config.app.name.trim().length === 0) {
    console.error('[EnvConfig] App name is required');
    return false;
  }

  // 버전 검사 (간단한 형식 체크)
  if (!config.app.version || config.app.version.trim().length === 0) {
    console.error('[EnvConfig] App version is required');
    return false;
  }

  return true;
}

/**
 * Ollama 설정만 반환
 */
export function getOllamaConfig(): OllamaEnvConfig {
  return getEnvConfig().ollama;
}

/**
 * 앱 설정만 반환
 */
export function getAppConfig(): AppEnvConfig {
  return getEnvConfig().app;
}

/**
 * 프로덕션 환경 여부 확인
 */
export function isProduction(): boolean {
  return getEnvConfig().app.environment === 'production';
}

/**
 * 개발 환경 여부 확인
 */
export function isDevelopment(): boolean {
  return getEnvConfig().app.environment === 'development';
}

/**
 * 테스트 환경 여부 확인
 */
export function isTest(): boolean {
  return getEnvConfig().app.environment === 'test';
}

/**
 * 디버그 모드 여부 확인
 */
export function isDebug(): boolean {
  return getEnvConfig().app.debug;
}

/**
 * 설정된 환경 변수 목록 출력 (디버깅용)
 * 프로덕션에서는 민감한 정보가 노출되지 않도록 일부만 표시
 */
export function printEnvConfig(): void {
  const config = getEnvConfig();

  console.group('[EnvConfig] Current Configuration');
  console.log(`Environment: ${config.app.environment}`);
  console.log(`App Name: ${config.app.name}`);
  console.log(`App Version: ${config.app.version}`);
  console.log(`Debug Mode: ${config.app.debug}`);

  if (!isProduction()) {
    console.log(`Ollama URL: ${config.ollama.baseUrl}`);
    console.log(`Default Model: ${config.ollama.defaultModel}`);
    console.log(
      `Connection Timeout: ${config.ollama.connectionTimeoutMs}ms`
    );
    console.log(`Response Timeout: ${config.ollama.responseTimeoutMs}ms`);
    console.log(`Max Retries: ${config.ollama.maxRetries}`);
  }
  console.groupEnd();
}
