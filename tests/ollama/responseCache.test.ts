/**
 * API 응답 캐싱 테스트
 * @spec specs/02-ollama-api.md
 *
 * 동일한 프롬프트에 대한 응답을 캐싱하여 불필요한 API 호출을 줄이고 응답 속도를 개선
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  createResponseCache,
  type ResponseCache,
  type CacheEntry,
  type CacheConfig,
  generateCacheKey,
  isCacheEntryValid,
} from '../../src/ollama/responseCache';
import type { GenerateRequest, GenerateResponse } from '../../src/ollama/types';

describe('ResponseCache', () => {
  let cache: ResponseCache;

  const mockRequest: GenerateRequest = {
    model: 'llama2',
    prompt: 'Hello, world!',
  };

  const mockResponse: GenerateResponse = {
    model: 'llama2',
    response: 'Hello! How can I help you?',
    done: true,
    total_duration: 1000000000,
    eval_count: 10,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    cache = createResponseCache();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('createResponseCache', () => {
    it('기본 설정으로 캐시를 생성해야 한다', () => {
      const defaultCache = createResponseCache();
      expect(defaultCache).toBeDefined();
      expect(defaultCache.get).toBeInstanceOf(Function);
      expect(defaultCache.set).toBeInstanceOf(Function);
      expect(defaultCache.has).toBeInstanceOf(Function);
      expect(defaultCache.delete).toBeInstanceOf(Function);
      expect(defaultCache.clear).toBeInstanceOf(Function);
      expect(defaultCache.size).toBeInstanceOf(Function);
      expect(defaultCache.getStats).toBeInstanceOf(Function);
    });

    it('사용자 정의 설정으로 캐시를 생성해야 한다', () => {
      const customConfig: CacheConfig = {
        maxEntries: 50,
        ttlMs: 30000,
        enabled: true,
      };
      const customCache = createResponseCache(customConfig);
      expect(customCache).toBeDefined();
    });

    it('캐싱 비활성화 설정을 지원해야 한다', () => {
      const disabledCache = createResponseCache({ enabled: false });
      disabledCache.set(mockRequest, mockResponse);
      expect(disabledCache.has(mockRequest)).toBe(false);
    });
  });

  describe('generateCacheKey', () => {
    it('동일한 요청에 대해 동일한 키를 생성해야 한다', () => {
      const key1 = generateCacheKey(mockRequest);
      const key2 = generateCacheKey(mockRequest);
      expect(key1).toBe(key2);
    });

    it('다른 모델에 대해 다른 키를 생성해야 한다', () => {
      const request1 = { ...mockRequest, model: 'llama2' };
      const request2 = { ...mockRequest, model: 'mistral' };
      const key1 = generateCacheKey(request1);
      const key2 = generateCacheKey(request2);
      expect(key1).not.toBe(key2);
    });

    it('다른 프롬프트에 대해 다른 키를 생성해야 한다', () => {
      const request1 = { ...mockRequest, prompt: 'Hello' };
      const request2 = { ...mockRequest, prompt: 'World' };
      const key1 = generateCacheKey(request1);
      const key2 = generateCacheKey(request2);
      expect(key1).not.toBe(key2);
    });

    it('옵션이 다르면 다른 키를 생성해야 한다', () => {
      const request1 = { ...mockRequest, options: { temperature: 0.7 } };
      const request2 = { ...mockRequest, options: { temperature: 0.9 } };
      const key1 = generateCacheKey(request1);
      const key2 = generateCacheKey(request2);
      expect(key1).not.toBe(key2);
    });

    it('옵션 순서가 달라도 동일한 키를 생성해야 한다', () => {
      const request1 = { ...mockRequest, options: { temperature: 0.7, top_p: 0.9 } };
      const request2 = { ...mockRequest, options: { top_p: 0.9, temperature: 0.7 } };
      const key1 = generateCacheKey(request1);
      const key2 = generateCacheKey(request2);
      expect(key1).toBe(key2);
    });
  });

  describe('set/get', () => {
    it('응답을 저장하고 조회할 수 있어야 한다', () => {
      cache.set(mockRequest, mockResponse);
      const cached = cache.get(mockRequest);
      expect(cached).not.toBeNull();
      expect(cached?.response).toBe(mockResponse.response);
    });

    it('존재하지 않는 항목에 대해 null을 반환해야 한다', () => {
      const result = cache.get(mockRequest);
      expect(result).toBeNull();
    });

    it('TTL 만료 후 null을 반환해야 한다', () => {
      const shortTtlCache = createResponseCache({ ttlMs: 1000 });
      shortTtlCache.set(mockRequest, mockResponse);

      // TTL 만료 전
      expect(shortTtlCache.get(mockRequest)).not.toBeNull();

      // TTL 만료 후
      vi.advanceTimersByTime(1001);
      expect(shortTtlCache.get(mockRequest)).toBeNull();
    });

    it('스트리밍 요청은 캐싱하지 않아야 한다', () => {
      const streamingRequest = { ...mockRequest, stream: true };
      cache.set(streamingRequest, mockResponse);
      expect(cache.has(streamingRequest)).toBe(false);
    });
  });

  describe('has', () => {
    it('캐시된 항목에 대해 true를 반환해야 한다', () => {
      cache.set(mockRequest, mockResponse);
      expect(cache.has(mockRequest)).toBe(true);
    });

    it('캐시되지 않은 항목에 대해 false를 반환해야 한다', () => {
      expect(cache.has(mockRequest)).toBe(false);
    });

    it('TTL 만료된 항목에 대해 false를 반환해야 한다', () => {
      const shortTtlCache = createResponseCache({ ttlMs: 1000 });
      shortTtlCache.set(mockRequest, mockResponse);
      vi.advanceTimersByTime(1001);
      expect(shortTtlCache.has(mockRequest)).toBe(false);
    });
  });

  describe('delete', () => {
    it('캐시된 항목을 삭제할 수 있어야 한다', () => {
      cache.set(mockRequest, mockResponse);
      expect(cache.has(mockRequest)).toBe(true);

      const deleted = cache.delete(mockRequest);
      expect(deleted).toBe(true);
      expect(cache.has(mockRequest)).toBe(false);
    });

    it('존재하지 않는 항목 삭제 시 false를 반환해야 한다', () => {
      const deleted = cache.delete(mockRequest);
      expect(deleted).toBe(false);
    });
  });

  describe('clear', () => {
    it('모든 캐시 항목을 삭제해야 한다', () => {
      cache.set(mockRequest, mockResponse);
      cache.set({ ...mockRequest, prompt: 'Another prompt' }, mockResponse);
      expect(cache.size()).toBe(2);

      cache.clear();
      expect(cache.size()).toBe(0);
    });
  });

  describe('size', () => {
    it('캐시된 항목 수를 반환해야 한다', () => {
      expect(cache.size()).toBe(0);

      cache.set(mockRequest, mockResponse);
      expect(cache.size()).toBe(1);

      cache.set({ ...mockRequest, prompt: 'Another' }, mockResponse);
      expect(cache.size()).toBe(2);
    });

    it('만료된 항목은 카운트에서 제외해야 한다', () => {
      const shortTtlCache = createResponseCache({ ttlMs: 1000 });
      shortTtlCache.set(mockRequest, mockResponse);
      expect(shortTtlCache.size()).toBe(1);

      vi.advanceTimersByTime(1001);
      expect(shortTtlCache.size()).toBe(0);
    });
  });

  describe('maxEntries', () => {
    it('최대 항목 수를 초과하면 가장 오래된 항목을 삭제해야 한다', () => {
      const smallCache = createResponseCache({ maxEntries: 2 });

      smallCache.set({ ...mockRequest, prompt: 'first' }, mockResponse);
      vi.advanceTimersByTime(100);
      smallCache.set({ ...mockRequest, prompt: 'second' }, mockResponse);
      vi.advanceTimersByTime(100);
      smallCache.set({ ...mockRequest, prompt: 'third' }, mockResponse);

      // 가장 오래된 'first'가 삭제되어야 함
      expect(smallCache.size()).toBe(2);
      expect(smallCache.has({ ...mockRequest, prompt: 'first' })).toBe(false);
      expect(smallCache.has({ ...mockRequest, prompt: 'second' })).toBe(true);
      expect(smallCache.has({ ...mockRequest, prompt: 'third' })).toBe(true);
    });
  });

  describe('getStats', () => {
    it('캐시 통계를 반환해야 한다', () => {
      cache.set(mockRequest, mockResponse);

      // 캐시 히트
      cache.get(mockRequest);
      cache.get(mockRequest);

      // 캐시 미스
      cache.get({ ...mockRequest, prompt: 'nonexistent' });

      const stats = cache.getStats();
      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.size).toBe(1);
      expect(stats.hitRate).toBeCloseTo(2 / 3, 2);
    });

    it('조회가 없으면 hitRate는 0이어야 한다', () => {
      const stats = cache.getStats();
      expect(stats.hitRate).toBe(0);
    });
  });

  describe('isCacheEntryValid', () => {
    it('유효한 캐시 항목에 대해 true를 반환해야 한다', () => {
      const entry: CacheEntry = {
        response: mockResponse,
        createdAt: Date.now(),
        expiresAt: Date.now() + 60000,
      };
      expect(isCacheEntryValid(entry)).toBe(true);
    });

    it('만료된 캐시 항목에 대해 false를 반환해야 한다', () => {
      const entry: CacheEntry = {
        response: mockResponse,
        createdAt: Date.now() - 120000,
        expiresAt: Date.now() - 60000,
      };
      expect(isCacheEntryValid(entry)).toBe(false);
    });
  });

  describe('캐시와 클라이언트 통합', () => {
    it('캐시된 응답 사용 시 메타데이터에 캐시 정보가 포함되어야 한다', () => {
      cache.set(mockRequest, mockResponse);
      const cached = cache.get(mockRequest);

      expect(cached).not.toBeNull();
      // 캐시에서 가져온 응답임을 확인 가능
      expect(cached?.fromCache).toBe(true);
    });
  });
});
