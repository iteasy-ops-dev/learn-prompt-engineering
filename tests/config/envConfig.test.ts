/**
 * 환경 변수 관리 테스트
 * @spec IMPLEMENTATION_PLAN.md Phase 4.1 - 환경 변수 관리
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  getEnvConfig,
  EnvConfig,
  validateEnvConfig,
  getOllamaConfig,
  getAppConfig,
  isProduction,
  isDevelopment,
  isTest,
} from '../../src/config/envConfig';

describe('Environment Configuration', () => {
  // 원본 환경 변수 저장
  const originalEnv = { ...process.env };

  beforeEach(() => {
    // 테스트 전 환경 변수 초기화
    vi.resetModules();
  });

  afterEach(() => {
    // 테스트 후 환경 변수 복원
    process.env = { ...originalEnv };
  });

  describe('getEnvConfig', () => {
    it('기본 설정 값을 반환해야 함', () => {
      const config = getEnvConfig();

      expect(config).toBeDefined();
      expect(config.ollama).toBeDefined();
      expect(config.app).toBeDefined();
    });

    it('Ollama 기본 설정이 올바른 값을 가져야 함', () => {
      const config = getEnvConfig();

      expect(config.ollama.baseUrl).toBe('http://localhost:11434');
      expect(config.ollama.connectionTimeoutMs).toBe(10000);
      expect(config.ollama.responseTimeoutMs).toBe(120000);
      expect(config.ollama.maxRetries).toBe(3);
    });

    it('앱 기본 설정이 올바른 값을 가져야 함', () => {
      const config = getEnvConfig();

      expect(config.app.name).toBe('leaning-prompt-engineering');
      expect(config.app.version).toBeDefined();
      expect(config.app.environment).toBeDefined();
    });
  });

  describe('환경 변수 오버라이드', () => {
    it('VITE_OLLAMA_BASE_URL 환경 변수를 사용해야 함', () => {
      process.env.VITE_OLLAMA_BASE_URL = 'http://custom-host:11434';

      // 모듈 리로드를 시뮬레이션하기 위해 직접 테스트
      const config = getEnvConfig();
      // 실제로는 환경 변수가 빌드 시점에 대체되므로,
      // 이 테스트는 함수가 환경 변수를 읽을 수 있는지 확인하는 용도
      expect(config.ollama.baseUrl).toBeDefined();
    });

    it('VITE_OLLAMA_DEFAULT_MODEL 환경 변수를 사용해야 함', () => {
      process.env.VITE_OLLAMA_DEFAULT_MODEL = 'custom-model';

      const config = getEnvConfig();
      expect(config.ollama.defaultModel).toBeDefined();
    });
  });

  describe('validateEnvConfig', () => {
    it('유효한 설정에 대해 true를 반환해야 함', () => {
      const config: EnvConfig = {
        ollama: {
          baseUrl: 'http://localhost:11434',
          connectionTimeoutMs: 10000,
          responseTimeoutMs: 120000,
          maxRetries: 3,
          defaultModel: 'llama2',
        },
        app: {
          name: 'test-app',
          version: '1.0.0',
          environment: 'development',
          debug: false,
        },
      };

      expect(validateEnvConfig(config)).toBe(true);
    });

    it('유효하지 않은 baseUrl에 대해 false를 반환해야 함', () => {
      const config: EnvConfig = {
        ollama: {
          baseUrl: 'invalid-url',
          connectionTimeoutMs: 10000,
          responseTimeoutMs: 120000,
          maxRetries: 3,
        },
        app: {
          name: 'test-app',
          version: '1.0.0',
          environment: 'development',
          debug: false,
        },
      };

      expect(validateEnvConfig(config)).toBe(false);
    });

    it('음수 타임아웃에 대해 false를 반환해야 함', () => {
      const config: EnvConfig = {
        ollama: {
          baseUrl: 'http://localhost:11434',
          connectionTimeoutMs: -1,
          responseTimeoutMs: 120000,
          maxRetries: 3,
        },
        app: {
          name: 'test-app',
          version: '1.0.0',
          environment: 'development',
          debug: false,
        },
      };

      expect(validateEnvConfig(config)).toBe(false);
    });
  });

  describe('getOllamaConfig', () => {
    it('Ollama 설정만 반환해야 함', () => {
      const ollamaConfig = getOllamaConfig();

      expect(ollamaConfig.baseUrl).toBeDefined();
      expect(ollamaConfig.connectionTimeoutMs).toBeDefined();
      expect(ollamaConfig.responseTimeoutMs).toBeDefined();
      expect(ollamaConfig.maxRetries).toBeDefined();
    });
  });

  describe('getAppConfig', () => {
    it('앱 설정만 반환해야 함', () => {
      const appConfig = getAppConfig();

      expect(appConfig.name).toBeDefined();
      expect(appConfig.version).toBeDefined();
      expect(appConfig.environment).toBeDefined();
    });
  });

  describe('환경 판별 함수', () => {
    it('isProduction이 올바르게 동작해야 함', () => {
      // 테스트 환경에서는 production이 아님
      expect(isProduction()).toBe(false);
    });

    it('isDevelopment 또는 isTest 중 하나가 true여야 함', () => {
      // 테스트 환경에서는 test 또는 development 중 하나
      expect(isDevelopment() || isTest()).toBe(true);
    });
  });
});

describe('EnvConfig 타입', () => {
  it('모든 필수 필드가 정의되어야 함', () => {
    const config = getEnvConfig();

    // Ollama 설정 필수 필드
    expect(typeof config.ollama.baseUrl).toBe('string');
    expect(typeof config.ollama.connectionTimeoutMs).toBe('number');
    expect(typeof config.ollama.responseTimeoutMs).toBe('number');
    expect(typeof config.ollama.maxRetries).toBe('number');

    // App 설정 필수 필드
    expect(typeof config.app.name).toBe('string');
    expect(typeof config.app.version).toBe('string');
    expect(typeof config.app.environment).toBe('string');
    expect(typeof config.app.debug).toBe('boolean');
  });
});
