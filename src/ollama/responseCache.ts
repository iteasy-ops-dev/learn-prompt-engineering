/**
 * API 응답 캐싱 시스템
 * @spec specs/02-ollama-api.md
 *
 * 동일한 프롬프트에 대한 응답을 캐싱하여 불필요한 API 호출을 줄이고 응답 속도를 개선
 */

import type { GenerateRequest, GenerateResponse } from './types';

/**
 * 캐시 설정 인터페이스
 */
export interface CacheConfig {
  /** 최대 캐시 항목 수 (기본값: 100) */
  maxEntries?: number;
  /** 캐시 항목 유효 시간 (밀리초, 기본값: 5분) */
  ttlMs?: number;
  /** 캐싱 활성화 여부 (기본값: true) */
  enabled?: boolean;
}

/**
 * 캐시 항목 인터페이스
 */
export interface CacheEntry {
  /** 캐시된 응답 */
  response: GenerateResponse;
  /** 캐시 생성 시간 (밀리초 타임스탬프) */
  createdAt: number;
  /** 캐시 만료 시간 (밀리초 타임스탬프) */
  expiresAt: number;
}

/**
 * 캐시된 응답 (메타데이터 포함)
 */
export interface CachedResponse extends GenerateResponse {
  /** 캐시에서 가져온 응답인지 여부 */
  fromCache: boolean;
}

/**
 * 캐시 통계 인터페이스
 */
export interface CacheStats {
  /** 캐시 히트 수 */
  hits: number;
  /** 캐시 미스 수 */
  misses: number;
  /** 현재 캐시 크기 */
  size: number;
  /** 캐시 히트율 (0-1) */
  hitRate: number;
}

/**
 * 응답 캐시 인터페이스
 */
export interface ResponseCache {
  /**
   * 캐시에서 응답 조회
   * @param request 생성 요청
   * @returns 캐시된 응답 또는 null
   */
  get(request: GenerateRequest): CachedResponse | null;

  /**
   * 캐시에 응답 저장
   * @param request 생성 요청
   * @param response 생성 응답
   */
  set(request: GenerateRequest, response: GenerateResponse): void;

  /**
   * 캐시에 해당 요청이 존재하는지 확인
   * @param request 생성 요청
   * @returns 존재 여부
   */
  has(request: GenerateRequest): boolean;

  /**
   * 캐시에서 항목 삭제
   * @param request 생성 요청
   * @returns 삭제 성공 여부
   */
  delete(request: GenerateRequest): boolean;

  /**
   * 캐시 전체 삭제
   */
  clear(): void;

  /**
   * 현재 캐시된 항목 수 조회
   * @returns 캐시된 항목 수 (만료된 항목 제외)
   */
  size(): number;

  /**
   * 캐시 통계 조회
   * @returns 캐시 통계 정보
   */
  getStats(): CacheStats;
}

/**
 * 기본 캐시 설정
 */
const DEFAULT_CACHE_CONFIG: Required<CacheConfig> = {
  maxEntries: 100,
  ttlMs: 5 * 60 * 1000, // 5분
  enabled: true,
};

/**
 * 캐시 키 생성
 * 요청의 model, prompt, options를 기반으로 고유한 키를 생성
 *
 * @param request 생성 요청
 * @returns 캐시 키 문자열
 */
export function generateCacheKey(request: GenerateRequest): string {
  // 옵션을 정렬된 JSON 문자열로 변환하여 순서 무관하게 동일한 키 생성
  const sortedOptions = request.options
    ? JSON.stringify(
        Object.keys(request.options)
          .sort()
          .reduce(
            (acc, key) => {
              const typedKey = key as keyof typeof request.options;
              if (request.options![typedKey] !== undefined) {
                acc[typedKey] = request.options![typedKey];
              }
              return acc;
            },
            {} as Record<string, unknown>
          )
      )
    : '';

  // 간단한 해시 함수 (충돌 가능성 낮은 방식)
  const raw = `${request.model}:${request.prompt}:${sortedOptions}`;
  return raw;
}

/**
 * 캐시 항목 유효성 검사
 *
 * @param entry 캐시 항목
 * @returns 유효 여부
 */
export function isCacheEntryValid(entry: CacheEntry): boolean {
  return Date.now() < entry.expiresAt;
}

/**
 * 응답 캐시 생성
 *
 * @param config 캐시 설정 (선택)
 * @returns ResponseCache 인스턴스
 *
 * @example
 * ```typescript
 * // 기본 설정 사용
 * const cache = createResponseCache();
 *
 * // 커스텀 설정
 * const customCache = createResponseCache({
 *   maxEntries: 50,
 *   ttlMs: 60000, // 1분
 * });
 *
 * // 응답 캐싱
 * cache.set(request, response);
 * const cached = cache.get(request);
 * ```
 */
export function createResponseCache(config?: CacheConfig): ResponseCache {
  // 설정 병합
  const resolvedConfig: Required<CacheConfig> = {
    maxEntries: config?.maxEntries ?? DEFAULT_CACHE_CONFIG.maxEntries,
    ttlMs: config?.ttlMs ?? DEFAULT_CACHE_CONFIG.ttlMs,
    enabled: config?.enabled ?? DEFAULT_CACHE_CONFIG.enabled,
  };

  // 캐시 저장소 (Map 기반)
  const cache = new Map<string, CacheEntry>();

  // 캐시 통계
  let hits = 0;
  let misses = 0;

  /**
   * 만료된 항목 정리
   */
  const cleanupExpired = (): void => {
    const now = Date.now();
    for (const [key, entry] of cache.entries()) {
      if (now >= entry.expiresAt) {
        cache.delete(key);
      }
    }
  };

  /**
   * 가장 오래된 항목 삭제 (LRU와 유사)
   */
  const evictOldest = (): void => {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of cache.entries()) {
      if (entry.createdAt < oldestTime) {
        oldestTime = entry.createdAt;
        oldestKey = key;
      }
    }

    if (oldestKey !== null) {
      cache.delete(oldestKey);
    }
  };

  /**
   * 캐시에서 응답 조회
   */
  const get = (request: GenerateRequest): CachedResponse | null => {
    if (!resolvedConfig.enabled) {
      misses++;
      return null;
    }

    const key = generateCacheKey(request);
    const entry = cache.get(key);

    if (!entry) {
      misses++;
      return null;
    }

    // 만료 확인
    if (!isCacheEntryValid(entry)) {
      cache.delete(key);
      misses++;
      return null;
    }

    hits++;
    return {
      ...entry.response,
      fromCache: true,
    };
  };

  /**
   * 캐시에 응답 저장
   */
  const set = (request: GenerateRequest, response: GenerateResponse): void => {
    if (!resolvedConfig.enabled) {
      return;
    }

    // 스트리밍 요청은 캐싱하지 않음
    if (request.stream === true) {
      return;
    }

    // 만료된 항목 정리
    cleanupExpired();

    // 최대 항목 수 초과 시 가장 오래된 항목 삭제
    while (cache.size >= resolvedConfig.maxEntries) {
      evictOldest();
    }

    const key = generateCacheKey(request);
    const now = Date.now();

    cache.set(key, {
      response,
      createdAt: now,
      expiresAt: now + resolvedConfig.ttlMs,
    });
  };

  /**
   * 캐시에 해당 요청이 존재하는지 확인
   */
  const has = (request: GenerateRequest): boolean => {
    if (!resolvedConfig.enabled) {
      return false;
    }

    const key = generateCacheKey(request);
    const entry = cache.get(key);

    if (!entry) {
      return false;
    }

    // 만료 확인
    if (!isCacheEntryValid(entry)) {
      cache.delete(key);
      return false;
    }

    return true;
  };

  /**
   * 캐시에서 항목 삭제
   */
  const deleteEntry = (request: GenerateRequest): boolean => {
    const key = generateCacheKey(request);
    return cache.delete(key);
  };

  /**
   * 캐시 전체 삭제
   */
  const clear = (): void => {
    cache.clear();
    hits = 0;
    misses = 0;
  };

  /**
   * 현재 캐시된 항목 수 조회 (만료된 항목 제외)
   */
  const size = (): number => {
    cleanupExpired();
    return cache.size;
  };

  /**
   * 캐시 통계 조회
   */
  const getStats = (): CacheStats => {
    cleanupExpired();
    const total = hits + misses;
    return {
      hits,
      misses,
      size: cache.size,
      hitRate: total > 0 ? hits / total : 0,
    };
  };

  return {
    get,
    set,
    has,
    delete: deleteEntry,
    clear,
    size,
    getStats,
  };
}
