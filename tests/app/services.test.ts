/**
 * services.ts 테스트
 * 서비스 인스턴스 및 사용자 ID 관리 검증
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock localStorage before importing services
beforeEach(() => {
  const store: Record<string, string> = {};
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: vi.fn((key: string) => store[key] ?? null),
      setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
      removeItem: vi.fn((key: string) => { delete store[key]; }),
      clear: vi.fn(() => { Object.keys(store).forEach(k => delete store[k]); }),
      length: 0,
      key: vi.fn(),
    },
    writable: true,
    configurable: true,
  });
});

describe('서비스 인스턴스', () => {
  it('llmClient가 정의되어 있어야 함', async () => {
    const { llmClient } = await import('../../src/app/services');
    expect(llmClient).toBeDefined();
    expect(typeof llmClient.checkConnection).toBe('function');
  });

  it('progressService가 정의되어 있어야 함', async () => {
    const { progressService } = await import('../../src/app/services');
    expect(progressService).toBeDefined();
  });

  it('hintService가 정의되어 있어야 함', async () => {
    const { hintService } = await import('../../src/app/services');
    expect(hintService).toBeDefined();
  });

  it('evaluationService가 정의되어 있어야 함', async () => {
    const { evaluationService } = await import('../../src/app/services');
    expect(evaluationService).toBeDefined();
  });
});

describe('getUserId', () => {
  it('인증되지 않은 경우 demo-user를 반환해야 함', async () => {
    const { getUserId } = await import('../../src/app/services');
    const userId = getUserId();
    expect(userId).toBe('demo-user');
  });

  it('문자열을 반환해야 함', async () => {
    const { getUserId } = await import('../../src/app/services');
    expect(typeof getUserId()).toBe('string');
  });
});
