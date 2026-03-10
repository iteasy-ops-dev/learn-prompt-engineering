/**
 * 렌더링 성능 최적화 유틸리티
 *
 * 메모이제이션, 가상화, 디바운싱, 스로틀링 등
 * 렌더링 성능을 최적화하기 위한 유틸리티 함수들을 제공합니다.
 */

// ============================================================================
// 타입 정의
// ============================================================================

/**
 * 메모이제이션 옵션
 */
export interface MemoizeOptions {
  /** 최대 캐시 크기 */
  maxCacheSize?: number;
  /** 캐시 키 생성 함수 */
  keyGenerator?: (...args: unknown[]) => string;
}

/**
 * 디바운스 옵션
 */
export interface DebounceOptions {
  /** 시작 시 즉시 실행 */
  leading?: boolean;
  /** 끝에 실행 */
  trailing?: boolean;
}

/**
 * 스로틀 옵션
 */
export interface ThrottleOptions {
  /** 시작 시 즉시 실행 */
  leading?: boolean;
  /** 끝에 실행 */
  trailing?: boolean;
}

/**
 * 가상 리스트 설정
 */
export interface VirtualListConfig {
  /** 아이템 높이 (px) */
  itemHeight: number;
  /** 컨테이너 높이 (px) */
  containerHeight: number;
  /** 총 아이템 수 */
  totalItems: number;
  /** 오버스캔 (버퍼 아이템 수) */
  overscan: number;
  /** 총 높이 (px) */
  totalHeight: number;
}

/**
 * 가상 리스트 생성 옵션
 */
export interface VirtualListOptions {
  itemHeight: number;
  containerHeight: number;
  totalItems: number;
  overscan?: number;
}

/**
 * 보이는 범위
 */
export interface VisibleRange {
  /** 시작 인덱스 */
  startIndex: number;
  /** 끝 인덱스 */
  endIndex: number;
  /** 오버스캔 포함 시작 인덱스 */
  overscanStart: number;
  /** 오버스캔 포함 끝 인덱스 */
  overscanEnd: number;
}

/**
 * 보이는 범위 계산 옵션
 */
export interface VisibleRangeOptions {
  scrollTop: number;
  containerHeight: number;
  itemHeight: number;
  totalItems: number;
  overscan?: number;
}

/**
 * 가상화된 아이템
 */
export interface VirtualizedItem<T> {
  item: T;
  index: number;
  offset: number;
}

/**
 * 가상화 결과
 */
export interface VirtualizedResult<T> {
  visibleItems: VirtualizedItem<T>[];
  startIndex: number;
  endIndex: number;
  totalHeight: number;
}

/**
 * 성능 측정 결과
 */
export interface RenderTimeMeasurement<T> {
  duration: number;
  result: T;
}

/**
 * 성능 지표
 */
export interface PerformanceMetrics {
  /** 컴포넌트 이름 */
  componentName: string;
  /** 렌더링 횟수 */
  renderCount: number;
  /** 평균 렌더링 시간 (ms) */
  averageRenderTime: number;
  /** 총 렌더링 시간 (ms) */
  totalRenderTime: number;
  /** 최소 렌더링 시간 (ms) */
  minRenderTime: number;
  /** 최대 렌더링 시간 (ms) */
  maxRenderTime: number;
}

/**
 * 성능 모니터
 */
export interface PerformanceMonitor {
  startMeasure: () => void;
  endMeasure: () => void;
  getMetrics: () => PerformanceMetrics;
  reset: () => void;
}

/**
 * 조건부 렌더링 비교 옵션
 */
export interface ShouldUpdateOptions {
  /** 비교할 props 키 목록 */
  propsKeys?: string[];
  /** 비교할 state 키 목록 */
  stateKeys?: string[];
  /** 깊은 비교 사용 여부 */
  deep?: boolean;
}

/**
 * 이미지 지연 로딩 설정
 */
export interface ImageLazyLoadConfig {
  /** 루트 마진 */
  rootMargin: string;
  /** 임계값 */
  threshold: number;
  /** 로딩 방식 */
  loading: 'lazy' | 'eager';
  /** 플레이스홀더 이미지 */
  placeholder?: string;
}

/**
 * 이미지 지연 로딩 옵션
 */
export interface ImageLazyLoadOptions {
  rootMargin?: string;
  threshold?: number;
  loading?: 'lazy' | 'eager';
  placeholder?: string;
}

/**
 * 이미지 크기 계산 옵션
 */
export interface ImageDimensionOptions {
  originalWidth: number;
  originalHeight: number;
  maxWidth?: number;
  maxHeight?: number;
}

/**
 * 이미지 크기 계산 결과
 */
export interface ImageDimensions {
  width: number;
  height: number;
  aspectRatio: number;
}

/**
 * 디바운스된 함수
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  cancel: () => void;
  flush: () => void;
}

/**
 * 스로틀된 함수
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ThrottledFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  cancel: () => void;
}

// ============================================================================
// 메모이제이션
// ============================================================================

/**
 * 함수 결과를 메모이제이션
 *
 * @param fn - 메모이제이션할 함수
 * @param options - 메모이제이션 옵션
 * @returns 메모이제이션된 함수
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function memoize<T extends (...args: any[]) => any>(
  fn: T,
  options: MemoizeOptions = {}
): T {
  const { maxCacheSize = 100, keyGenerator } = options;
  const cache = new Map<string, ReturnType<T>>();
  const keyOrder: string[] = [];

  const generateKey = keyGenerator ?? ((...args: unknown[]) => JSON.stringify(args));

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = generateKey(...args);

    if (cache.has(key)) {
      return cache.get(key)!;
    }

    const result = fn(...args) as ReturnType<T>;

    // 캐시 크기 제한 적용
    if (cache.size >= maxCacheSize) {
      const oldestKey = keyOrder.shift();
      if (oldestKey) {
        cache.delete(oldestKey);
      }
    }

    cache.set(key, result);
    keyOrder.push(key);

    return result;
  }) as T;
}

/**
 * 만료 시간이 있는 메모이제이션
 *
 * @param fn - 메모이제이션할 함수
 * @param expiryMs - 만료 시간 (밀리초)
 * @returns 메모이제이션된 함수
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function memoizeWithExpiry<T extends (...args: any[]) => any>(
  fn: T,
  expiryMs: number
): T {
  const cache = new Map<string, { value: ReturnType<T>; timestamp: number }>();

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = JSON.stringify(args);
    const now = Date.now();

    const cached = cache.get(key);
    if (cached && now - cached.timestamp < expiryMs) {
      return cached.value;
    }

    const result = fn(...args) as ReturnType<T>;
    cache.set(key, { value: result, timestamp: now });

    return result;
  }) as T;
}

/**
 * 메모이제이션된 셀렉터 생성
 *
 * @param inputSelectors - 입력 셀렉터 함수 배열
 * @param resultFunc - 결과 함수
 * @returns 메모이제이션된 셀렉터
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createMemoizedSelector<TState, TResult, TInputs extends any[]>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  inputSelectors: { [K in keyof TInputs]: (state: any) => TInputs[K] },
  resultFunc: (...inputs: TInputs) => TResult
): (state: TState) => TResult {
  let lastInputs: TInputs | null = null;
  let lastResult: TResult | null = null;

  return (state: TState): TResult => {
    const inputs = inputSelectors.map((selector) => selector(state)) as TInputs;

    // 입력이 동일하면 캐시된 결과 반환
    if (lastInputs !== null && inputs.every((input, i) => input === lastInputs![i])) {
      return lastResult!;
    }

    lastInputs = inputs;
    lastResult = resultFunc(...inputs);

    return lastResult;
  };
}

// ============================================================================
// 디바운스/스로틀
// ============================================================================

/**
 * 디바운스 함수
 *
 * @param fn - 디바운스할 함수
 * @param wait - 대기 시간 (밀리초)
 * @param options - 디바운스 옵션
 * @returns 디바운스된 함수
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait: number,
  options: DebounceOptions = {}
): DebouncedFunction<T> {
  const { leading = false, trailing = true } = options;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;
  let lastCallTime: number | null = null;

  const invokeFunc = () => {
    if (lastArgs !== null) {
      fn(...lastArgs);
      lastArgs = null;
    }
  };

  const startTimer = () => {
    timeoutId = setTimeout(() => {
      timeoutId = null;
      if (trailing && lastArgs !== null) {
        invokeFunc();
      }
    }, wait);
  };

  const debounced = (...args: Parameters<T>): void => {
    const now = Date.now();
    const isFirstCall = lastCallTime === null;

    lastCallTime = now;
    lastArgs = args;

    if (leading && isFirstCall && timeoutId === null) {
      invokeFunc();
    }

    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    startTimer();
  };

  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    lastArgs = null;
    lastCallTime = null;
  };

  debounced.flush = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (lastArgs !== null) {
      invokeFunc();
    }
  };

  return debounced;
}

/**
 * 스로틀 함수
 *
 * @param fn - 스로틀할 함수
 * @param wait - 대기 시간 (밀리초)
 * @param options - 스로틀 옵션
 * @returns 스로틀된 함수
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  wait: number,
  options: ThrottleOptions = {}
): ThrottledFunction<T> {
  const { leading = true, trailing = false } = options;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastArgs: Parameters<T> | null = null;
  let lastCallTime: number = 0;

  const invokeFunc = (args: Parameters<T>) => {
    lastCallTime = Date.now();
    fn(...args);
  };

  const throttled = (...args: Parameters<T>): void => {
    const now = Date.now();
    const remaining = wait - (now - lastCallTime);

    lastArgs = args;

    if (remaining <= 0 || remaining > wait) {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (leading || lastCallTime !== 0) {
        invokeFunc(args);
      } else {
        lastCallTime = now;
      }
    } else if (trailing && timeoutId === null) {
      timeoutId = setTimeout(() => {
        timeoutId = null;
        if (lastArgs !== null) {
          invokeFunc(lastArgs);
          lastArgs = null;
        }
      }, remaining);
    }
  };

  throttled.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    lastArgs = null;
    lastCallTime = 0;
  };

  return throttled;
}

// ============================================================================
// RAF 스케줄링
// ============================================================================

/**
 * 다음 애니메이션 프레임에 함수 실행 예약
 *
 * @param callback - 실행할 함수
 * @returns 애니메이션 프레임 ID
 */
export function scheduleRender(callback: () => void): number {
  return requestAnimationFrame(callback);
}

/**
 * 예약된 렌더 취소
 *
 * @param id - 애니메이션 프레임 ID
 */
export function cancelScheduledRender(id: number): void {
  cancelAnimationFrame(id);
}

/**
 * 여러 업데이트를 하나의 프레임에 배치
 *
 * @param updates - 업데이트 함수 배열
 */
export function batchUpdates(updates: Array<() => void>): void {
  if (updates.length === 0) {
    return;
  }

  requestAnimationFrame(() => {
    updates.forEach((update) => update());
  });
}

// ============================================================================
// 가상 스크롤
// ============================================================================

/**
 * 보이는 아이템 범위 계산
 *
 * @param options - 범위 계산 옵션
 * @returns 보이는 범위
 */
export function calculateVisibleRange(options: VisibleRangeOptions): VisibleRange {
  const { scrollTop, containerHeight, itemHeight, totalItems, overscan = 3 } = options;

  const startIndex = Math.floor(scrollTop / itemHeight);
  const visibleCount = Math.ceil(containerHeight / itemHeight);
  const endIndex = Math.min(startIndex + visibleCount, totalItems);

  const overscanStart = Math.max(0, startIndex - overscan);
  const overscanEnd = Math.min(totalItems, endIndex + overscan);

  return {
    startIndex,
    endIndex,
    overscanStart,
    overscanEnd,
  };
}

/**
 * 가상 리스트 설정 생성
 *
 * @param options - 리스트 옵션
 * @returns 가상 리스트 설정
 */
export function createVirtualListConfig(options: VirtualListOptions): VirtualListConfig {
  const { itemHeight, containerHeight, totalItems, overscan = 3 } = options;

  return {
    itemHeight,
    containerHeight,
    totalItems,
    overscan,
    totalHeight: itemHeight * totalItems,
  };
}

/**
 * 가상화된 아이템 목록 반환
 *
 * @param items - 전체 아이템 배열
 * @param scrollTop - 현재 스크롤 위치
 * @param config - 가상 리스트 설정
 * @returns 가상화 결과
 */
export function getVirtualizedItems<T>(
  items: T[],
  scrollTop: number,
  config: VirtualListConfig
): VirtualizedResult<T> {
  const range = calculateVisibleRange({
    scrollTop,
    containerHeight: config.containerHeight,
    itemHeight: config.itemHeight,
    totalItems: config.totalItems,
    overscan: config.overscan,
  });

  const visibleItems: VirtualizedItem<T>[] = [];

  for (let i = range.overscanStart; i < range.overscanEnd && i < items.length; i++) {
    visibleItems.push({
      item: items[i],
      index: i,
      offset: i * config.itemHeight,
    });
  }

  return {
    visibleItems,
    startIndex: range.startIndex,
    endIndex: range.endIndex,
    totalHeight: config.totalHeight,
  };
}

// ============================================================================
// 렌더링 성능 측정
// ============================================================================

/**
 * 렌더링 시간 측정
 *
 * @param fn - 측정할 함수
 * @returns 측정 결과
 */
export async function measureRenderTime<T>(
  fn: () => T | Promise<T>
): Promise<RenderTimeMeasurement<T>> {
  const startTime = performance.now();
  const result = await fn();
  const endTime = performance.now();

  return {
    duration: endTime - startTime,
    result,
  };
}

/**
 * 성능 모니터 생성
 *
 * @param componentName - 컴포넌트 이름
 * @returns 성능 모니터
 */
export function createPerformanceMonitor(componentName: string): PerformanceMonitor {
  let renderCount = 0;
  let totalRenderTime = 0;
  let minRenderTime = Infinity;
  let maxRenderTime = 0;
  let startTime: number | null = null;

  return {
    startMeasure() {
      startTime = performance.now();
    },

    endMeasure() {
      if (startTime === null) {
        return;
      }

      const duration = performance.now() - startTime;
      renderCount++;
      totalRenderTime += duration;
      minRenderTime = Math.min(minRenderTime, duration);
      maxRenderTime = Math.max(maxRenderTime, duration);
      startTime = null;
    },

    getMetrics(): PerformanceMetrics {
      return {
        componentName,
        renderCount,
        averageRenderTime: renderCount > 0 ? totalRenderTime / renderCount : 0,
        totalRenderTime,
        minRenderTime: renderCount > 0 ? minRenderTime : 0,
        maxRenderTime,
      };
    },

    reset() {
      renderCount = 0;
      totalRenderTime = 0;
      minRenderTime = Infinity;
      maxRenderTime = 0;
      startTime = null;
    },
  };
}

// ============================================================================
// 조건부 렌더링 최적화
// ============================================================================

/**
 * 얕은 비교
 *
 * @param objA - 첫 번째 객체
 * @param objB - 두 번째 객체
 * @returns 동일 여부
 */
export function shallowEqual(objA: unknown, objB: unknown): boolean {
  // 같은 참조면 true
  if (objA === objB) {
    return true;
  }

  // 하나라도 null이거나 객체가 아니면 false
  if (
    typeof objA !== 'object' ||
    objA === null ||
    typeof objB !== 'object' ||
    objB === null
  ) {
    return false;
  }

  // 배열 비교
  if (Array.isArray(objA) && Array.isArray(objB)) {
    if (objA.length !== objB.length) {
      return false;
    }
    for (let i = 0; i < objA.length; i++) {
      if (objA[i] !== objB[i]) {
        return false;
      }
    }
    return true;
  }

  // 배열과 객체가 섞여있으면 false
  if (Array.isArray(objA) !== Array.isArray(objB)) {
    return false;
  }

  const keysA = Object.keys(objA as Record<string, unknown>);
  const keysB = Object.keys(objB as Record<string, unknown>);

  if (keysA.length !== keysB.length) {
    return false;
  }

  for (const key of keysA) {
    if (
      !Object.prototype.hasOwnProperty.call(objB, key) ||
      (objA as Record<string, unknown>)[key] !== (objB as Record<string, unknown>)[key]
    ) {
      return false;
    }
  }

  return true;
}

/**
 * 깊은 비교
 *
 * @param objA - 첫 번째 객체
 * @param objB - 두 번째 객체
 * @returns 동일 여부
 */
export function deepEqual(objA: unknown, objB: unknown): boolean {
  // 같은 참조면 true
  if (objA === objB) {
    return true;
  }

  // 타입이 다르면 false
  if (typeof objA !== typeof objB) {
    return false;
  }

  // 원시값 비교
  if (typeof objA !== 'object' || objA === null || objB === null) {
    return objA === objB;
  }

  // 배열 비교
  if (Array.isArray(objA) && Array.isArray(objB)) {
    if (objA.length !== objB.length) {
      return false;
    }
    for (let i = 0; i < objA.length; i++) {
      if (!deepEqual(objA[i], objB[i])) {
        return false;
      }
    }
    return true;
  }

  // 배열과 객체가 섞여있으면 false
  if (Array.isArray(objA) !== Array.isArray(objB)) {
    return false;
  }

  // 객체 비교
  const keysA = Object.keys(objA as Record<string, unknown>);
  const keysB = Object.keys(objB as Record<string, unknown>);

  if (keysA.length !== keysB.length) {
    return false;
  }

  for (const key of keysA) {
    if (
      !Object.prototype.hasOwnProperty.call(objB, key) ||
      !deepEqual(
        (objA as Record<string, unknown>)[key],
        (objB as Record<string, unknown>)[key]
      )
    ) {
      return false;
    }
  }

  return true;
}

/**
 * 컴포넌트 업데이트 여부 결정
 *
 * @param prevProps - 이전 props
 * @param nextProps - 다음 props
 * @param prevState - 이전 state
 * @param nextState - 다음 state
 * @param options - 비교 옵션
 * @returns 업데이트 필요 여부
 */
export function shouldComponentUpdate<TProps, TState>(
  prevProps: TProps,
  nextProps: TProps,
  prevState: TState,
  nextState: TState,
  options: ShouldUpdateOptions = {}
): boolean {
  const { propsKeys, stateKeys, deep = false } = options;
  const compare = deep ? deepEqual : shallowEqual;

  // 특정 키만 비교하는 경우
  if (propsKeys) {
    for (const key of propsKeys) {
      const prevValue = (prevProps as Record<string, unknown>)[key];
      const nextValue = (nextProps as Record<string, unknown>)[key];
      if (!compare(prevValue, nextValue)) {
        return true;
      }
    }
  } else {
    // 전체 props 비교
    if (!compare(prevProps, nextProps)) {
      return true;
    }
  }

  // 특정 state 키만 비교하는 경우
  if (stateKeys) {
    for (const key of stateKeys) {
      const prevValue = (prevState as Record<string, unknown>)[key];
      const nextValue = (nextState as Record<string, unknown>)[key];
      if (!compare(prevValue, nextValue)) {
        return true;
      }
    }
  } else {
    // 전체 state 비교
    if (!compare(prevState, nextState)) {
      return true;
    }
  }

  return false;
}

// ============================================================================
// 이미지 최적화
// ============================================================================

/**
 * 이미지 지연 로딩 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 지연 로딩 설정
 */
export function createImageLazyLoadConfig(
  options: ImageLazyLoadOptions = {}
): ImageLazyLoadConfig {
  return {
    rootMargin: options.rootMargin ?? '50px',
    threshold: options.threshold ?? 0,
    loading: options.loading ?? 'lazy',
    placeholder: options.placeholder,
  };
}

/**
 * 이미지 크기 계산 (비율 유지)
 *
 * @param options - 크기 계산 옵션
 * @returns 계산된 크기
 */
export function calculateImageDimensions(
  options: ImageDimensionOptions
): ImageDimensions {
  const { originalWidth, originalHeight, maxWidth, maxHeight } = options;
  const aspectRatio = originalWidth / originalHeight;

  let width = originalWidth;
  let height = originalHeight;

  // 최대 너비 제한 적용
  if (maxWidth !== undefined && width > maxWidth) {
    width = maxWidth;
    height = width / aspectRatio;
  }

  // 최대 높이 제한 적용
  if (maxHeight !== undefined && height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }

  return {
    width: Math.round(width),
    height: Math.round(height),
    aspectRatio,
  };
}
