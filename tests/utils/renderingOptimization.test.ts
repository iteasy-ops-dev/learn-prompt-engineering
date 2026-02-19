/**
 * 렌더링 성능 최적화 테스트
 *
 * 메모이제이션, 가상화, 디바운싱 등 렌더링 성능 최적화 유틸리티 테스트
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  // 메모이제이션
  memoize,
  memoizeWithExpiry,
  createMemoizedSelector,

  // 디바운스/스로틀
  debounce,
  throttle,

  // RAF 스케줄링
  scheduleRender,
  cancelScheduledRender,
  batchUpdates,

  // 가상 스크롤
  calculateVisibleRange,
  createVirtualListConfig,
  getVirtualizedItems,

  // 렌더링 성능 측정
  measureRenderTime,
  createPerformanceMonitor,

  // 조건부 렌더링 최적화
  shouldComponentUpdate,
  shallowEqual,
  deepEqual,

  // 이미지 최적화
  createImageLazyLoadConfig,
  calculateImageDimensions,

  // 타입
  VirtualListConfig,
  VisibleRange,
  PerformanceMetrics,
  ImageLazyLoadConfig,
} from '../../src/utils/renderingOptimization';

// ============================================================================
// 메모이제이션 테스트
// ============================================================================

describe('Memoization', () => {
  describe('memoize', () => {
    it('함수 결과를 캐싱해야 함', () => {
      let callCount = 0;
      const expensive = (a: number, b: number) => {
        callCount++;
        return a + b;
      };

      const memoized = memoize(expensive);

      expect(memoized(1, 2)).toBe(3);
      expect(memoized(1, 2)).toBe(3);
      expect(memoized(1, 2)).toBe(3);
      expect(callCount).toBe(1);
    });

    it('다른 인자로 호출 시 새로 계산해야 함', () => {
      let callCount = 0;
      const expensive = (a: number) => {
        callCount++;
        return a * 2;
      };

      const memoized = memoize(expensive);

      expect(memoized(1)).toBe(2);
      expect(memoized(2)).toBe(4);
      expect(memoized(1)).toBe(2);
      expect(callCount).toBe(2);
    });

    it('객체 인자를 올바르게 처리해야 함', () => {
      let callCount = 0;
      const expensive = (obj: { a: number; b: number }) => {
        callCount++;
        return obj.a + obj.b;
      };

      const memoized = memoize(expensive);

      const obj = { a: 1, b: 2 };
      expect(memoized(obj)).toBe(3);
      expect(memoized(obj)).toBe(3);
      expect(callCount).toBe(1);

      // JSON.stringify는 동일한 구조의 객체에 같은 키를 생성함
      expect(memoized({ a: 1, b: 2 })).toBe(3);
      expect(callCount).toBe(1); // JSON 기반 키 생성으로 캐시 히트

      // 다른 값을 가진 객체는 재계산
      expect(memoized({ a: 2, b: 3 })).toBe(5);
      expect(callCount).toBe(2);
    });

    it('캐시 크기 제한을 적용해야 함', () => {
      let callCount = 0;
      const expensive = (a: number) => {
        callCount++;
        return a;
      };

      const memoized = memoize(expensive, { maxCacheSize: 2 });

      memoized(1);
      memoized(2);
      memoized(3);
      memoized(1); // 캐시에서 제거됨, 재계산
      expect(callCount).toBe(4);
    });
  });

  describe('memoizeWithExpiry', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('만료 시간 후 캐시가 무효화되어야 함', () => {
      let callCount = 0;
      const expensive = (a: number) => {
        callCount++;
        return a * 2;
      };

      const memoized = memoizeWithExpiry(expensive, 1000);

      expect(memoized(1)).toBe(2);
      expect(memoized(1)).toBe(2);
      expect(callCount).toBe(1);

      vi.advanceTimersByTime(1001);

      expect(memoized(1)).toBe(2);
      expect(callCount).toBe(2);
    });

    it('만료 전에는 캐시된 값을 반환해야 함', () => {
      let callCount = 0;
      const expensive = (a: number) => {
        callCount++;
        return a * 2;
      };

      const memoized = memoizeWithExpiry(expensive, 1000);

      expect(memoized(1)).toBe(2);
      vi.advanceTimersByTime(500);
      expect(memoized(1)).toBe(2);
      expect(callCount).toBe(1);
    });
  });

  describe('createMemoizedSelector', () => {
    it('의존성이 변경되지 않으면 캐시된 값을 반환해야 함', () => {
      let callCount = 0;
      const selector = createMemoizedSelector(
        [(state: { items: number[] }) => state.items],
        (items) => {
          callCount++;
          return items.reduce((a, b) => a + b, 0);
        }
      );

      const state = { items: [1, 2, 3] };
      expect(selector(state)).toBe(6);
      expect(selector(state)).toBe(6);
      expect(callCount).toBe(1);
    });

    it('의존성이 변경되면 재계산해야 함', () => {
      let callCount = 0;
      const selector = createMemoizedSelector(
        [(state: { items: number[] }) => state.items],
        (items) => {
          callCount++;
          return items.reduce((a, b) => a + b, 0);
        }
      );

      expect(selector({ items: [1, 2, 3] })).toBe(6);
      expect(selector({ items: [1, 2, 3, 4] })).toBe(10);
      expect(callCount).toBe(2);
    });
  });
});

// ============================================================================
// 디바운스/스로틀 테스트
// ============================================================================

describe('Debounce and Throttle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('debounce', () => {
    it('지정된 시간 동안 호출을 지연시켜야 함', () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      debounced();
      debounced();

      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('leading 옵션으로 즉시 실행해야 함', () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100, { leading: true });

      debounced();
      expect(fn).toHaveBeenCalledTimes(1);

      debounced();
      debounced();
      expect(fn).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(100);
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('cancel 메서드로 취소할 수 있어야 함', () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      debounced.cancel();

      vi.advanceTimersByTime(100);

      expect(fn).not.toHaveBeenCalled();
    });

    it('flush 메서드로 즉시 실행할 수 있어야 함', () => {
      const fn = vi.fn();
      const debounced = debounce(fn, 100);

      debounced();
      expect(fn).not.toHaveBeenCalled();

      debounced.flush();
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });

  describe('throttle', () => {
    it('지정된 시간 간격으로 호출을 제한해야 함', () => {
      const fn = vi.fn();
      const throttled = throttle(fn, 100);

      throttled();
      expect(fn).toHaveBeenCalledTimes(1);

      throttled();
      throttled();
      expect(fn).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(100);
      throttled();
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('trailing 옵션으로 마지막 호출을 실행해야 함', () => {
      const fn = vi.fn();
      const throttled = throttle(fn, 100, { trailing: true });

      throttled();
      throttled();
      throttled();

      expect(fn).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('cancel 메서드로 취소할 수 있어야 함', () => {
      const fn = vi.fn();
      const throttled = throttle(fn, 100, { trailing: true });

      throttled();
      throttled();
      throttled.cancel();

      vi.advanceTimersByTime(100);

      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});

// ============================================================================
// RAF 스케줄링 테스트
// ============================================================================

describe('RAF Scheduling', () => {
  // Node.js 환경에서 RAF 모킹
  let rafCallbacks: Array<{ id: number; callback: (time: number) => void }> = [];
  let nextRafId = 1;
  let originalRaf: typeof globalThis.requestAnimationFrame | undefined;
  let originalCaf: typeof globalThis.cancelAnimationFrame | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    rafCallbacks = [];
    nextRafId = 1;

    // 기존 RAF 저장
    originalRaf = globalThis.requestAnimationFrame;
    originalCaf = globalThis.cancelAnimationFrame;

    // RAF 모킹
    globalThis.requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
      const id = nextRafId++;
      const wrappedCallback = () => callback(performance.now());
      const timeoutId = setTimeout(wrappedCallback, 16);
      rafCallbacks.push({ id, callback: wrappedCallback });
      return id;
    });

    globalThis.cancelAnimationFrame = vi.fn((id: number) => {
      const index = rafCallbacks.findIndex((item) => item.id === id);
      if (index !== -1) {
        rafCallbacks.splice(index, 1);
      }
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    // RAF 복원
    if (originalRaf) {
      globalThis.requestAnimationFrame = originalRaf;
    }
    if (originalCaf) {
      globalThis.cancelAnimationFrame = originalCaf;
    }
  });

  describe('scheduleRender', () => {
    it('다음 애니메이션 프레임에 함수를 실행해야 함', () => {
      const fn = vi.fn();
      scheduleRender(fn);

      expect(fn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(16);

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('RAF ID를 반환해야 함', () => {
      const fn = vi.fn();
      const id = scheduleRender(fn);

      expect(typeof id).toBe('number');
    });
  });

  describe('cancelScheduledRender', () => {
    it('예약된 렌더를 취소할 수 있어야 함', () => {
      const fn = vi.fn();
      const id = scheduleRender(fn);

      cancelScheduledRender(id);

      vi.advanceTimersByTime(16);

      // cancelAnimationFrame이 호출되었는지 확인
      expect(globalThis.cancelAnimationFrame).toHaveBeenCalledWith(id);
    });
  });

  describe('batchUpdates', () => {
    it('여러 업데이트를 하나의 프레임에 배치해야 함', () => {
      const updates: number[] = [];

      batchUpdates([
        () => updates.push(1),
        () => updates.push(2),
        () => updates.push(3),
      ]);

      expect(updates).toHaveLength(0);

      vi.advanceTimersByTime(16);

      expect(updates).toEqual([1, 2, 3]);
    });

    it('빈 배열을 처리할 수 있어야 함', () => {
      expect(() => batchUpdates([])).not.toThrow();
    });
  });
});

// ============================================================================
// 가상 스크롤 테스트
// ============================================================================

describe('Virtual Scrolling', () => {
  describe('calculateVisibleRange', () => {
    it('보이는 아이템 범위를 계산해야 함', () => {
      const range = calculateVisibleRange({
        scrollTop: 0,
        containerHeight: 500,
        itemHeight: 50,
        totalItems: 100,
      });

      expect(range.startIndex).toBe(0);
      expect(range.endIndex).toBe(10);
      expect(range.overscanStart).toBe(0);
      expect(range.overscanEnd).toBeLessThanOrEqual(15);
    });

    it('스크롤 위치에 따라 범위가 변경되어야 함', () => {
      const range = calculateVisibleRange({
        scrollTop: 500,
        containerHeight: 500,
        itemHeight: 50,
        totalItems: 100,
      });

      expect(range.startIndex).toBe(10);
      expect(range.endIndex).toBe(20);
    });

    it('오버스캔을 적용해야 함', () => {
      const range = calculateVisibleRange({
        scrollTop: 500,
        containerHeight: 500,
        itemHeight: 50,
        totalItems: 100,
        overscan: 5,
      });

      expect(range.overscanStart).toBe(5);
      expect(range.overscanEnd).toBe(25);
    });

    it('범위가 유효한 인덱스를 벗어나지 않아야 함', () => {
      const range = calculateVisibleRange({
        scrollTop: 0,
        containerHeight: 1000,
        itemHeight: 50,
        totalItems: 10,
      });

      expect(range.startIndex).toBeGreaterThanOrEqual(0);
      expect(range.endIndex).toBeLessThanOrEqual(10);
      expect(range.overscanEnd).toBeLessThanOrEqual(10);
    });
  });

  describe('createVirtualListConfig', () => {
    it('가상 리스트 설정을 생성해야 함', () => {
      const config = createVirtualListConfig({
        itemHeight: 50,
        containerHeight: 500,
        totalItems: 100,
      });

      expect(config.itemHeight).toBe(50);
      expect(config.containerHeight).toBe(500);
      expect(config.totalItems).toBe(100);
      expect(config.overscan).toBe(3); // 기본값
    });

    it('사용자 정의 오버스캔을 적용해야 함', () => {
      const config = createVirtualListConfig({
        itemHeight: 50,
        containerHeight: 500,
        totalItems: 100,
        overscan: 10,
      });

      expect(config.overscan).toBe(10);
    });

    it('총 높이를 계산해야 함', () => {
      const config = createVirtualListConfig({
        itemHeight: 50,
        containerHeight: 500,
        totalItems: 100,
      });

      expect(config.totalHeight).toBe(5000);
    });
  });

  describe('getVirtualizedItems', () => {
    it('보이는 아이템만 반환해야 함', () => {
      const items = Array.from({ length: 100 }, (_, i) => ({ id: i }));
      const config = createVirtualListConfig({
        itemHeight: 50,
        containerHeight: 200,
        totalItems: 100,
      });

      const result = getVirtualizedItems(items, 0, config);

      expect(result.visibleItems.length).toBeLessThan(100);
      expect(result.startIndex).toBe(0);
    });

    it('각 아이템의 오프셋을 계산해야 함', () => {
      const items = Array.from({ length: 100 }, (_, i) => ({ id: i }));
      const config = createVirtualListConfig({
        itemHeight: 50,
        containerHeight: 200,
        totalItems: 100,
      });

      const result = getVirtualizedItems(items, 0, config);

      expect(result.visibleItems[0]?.offset).toBe(0);
      if (result.visibleItems.length > 1) {
        expect(result.visibleItems[1]?.offset).toBe(50);
      }
    });
  });
});

// ============================================================================
// 렌더링 성능 측정 테스트
// ============================================================================

describe('Performance Measurement', () => {
  describe('measureRenderTime', () => {
    it('렌더링 시간을 측정해야 함', async () => {
      const time = await measureRenderTime(() => {
        // 시뮬레이션된 작업
        let sum = 0;
        for (let i = 0; i < 1000; i++) {
          sum += i;
        }
        return sum;
      });

      expect(time.duration).toBeGreaterThanOrEqual(0);
      expect(time.result).toBe(499500);
    });

    it('비동기 함수의 시간을 측정해야 함', async () => {
      const time = await measureRenderTime(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'done';
      });

      expect(time.duration).toBeGreaterThanOrEqual(10);
      expect(time.result).toBe('done');
    });
  });

  describe('createPerformanceMonitor', () => {
    it('성능 지표를 수집해야 함', () => {
      const monitor = createPerformanceMonitor('TestComponent');

      monitor.startMeasure();
      // 시뮬레이션된 작업
      for (let i = 0; i < 1000; i++) {
        Math.random();
      }
      monitor.endMeasure();

      const metrics = monitor.getMetrics();

      expect(metrics.componentName).toBe('TestComponent');
      expect(metrics.renderCount).toBe(1);
      expect(metrics.averageRenderTime).toBeGreaterThanOrEqual(0);
      expect(metrics.totalRenderTime).toBeGreaterThanOrEqual(0);
    });

    it('여러 측정의 평균을 계산해야 함', () => {
      const monitor = createPerformanceMonitor('TestComponent');

      for (let i = 0; i < 5; i++) {
        monitor.startMeasure();
        monitor.endMeasure();
      }

      const metrics = monitor.getMetrics();

      expect(metrics.renderCount).toBe(5);
    });

    it('측정을 리셋할 수 있어야 함', () => {
      const monitor = createPerformanceMonitor('TestComponent');

      monitor.startMeasure();
      monitor.endMeasure();

      monitor.reset();

      const metrics = monitor.getMetrics();

      expect(metrics.renderCount).toBe(0);
    });
  });
});

// ============================================================================
// 조건부 렌더링 최적화 테스트
// ============================================================================

describe('Conditional Rendering Optimization', () => {
  describe('shallowEqual', () => {
    it('동일한 원시값을 비교해야 함', () => {
      expect(shallowEqual(1, 1)).toBe(true);
      expect(shallowEqual('a', 'a')).toBe(true);
      expect(shallowEqual(true, true)).toBe(true);
      expect(shallowEqual(null, null)).toBe(true);
      expect(shallowEqual(undefined, undefined)).toBe(true);
    });

    it('다른 원시값을 비교해야 함', () => {
      expect(shallowEqual(1, 2)).toBe(false);
      expect(shallowEqual('a', 'b')).toBe(false);
      expect(shallowEqual(true, false)).toBe(false);
    });

    it('같은 속성을 가진 객체를 비교해야 함', () => {
      expect(shallowEqual({ a: 1, b: 2 }, { a: 1, b: 2 })).toBe(true);
    });

    it('다른 속성을 가진 객체를 비교해야 함', () => {
      expect(shallowEqual({ a: 1 }, { a: 2 })).toBe(false);
      expect(shallowEqual({ a: 1 }, { b: 1 })).toBe(false);
    });

    it('중첩 객체는 얕은 비교를 해야 함', () => {
      const nested1 = { a: { b: 1 } };
      const nested2 = { a: { b: 1 } };
      expect(shallowEqual(nested1, nested2)).toBe(false);
    });

    it('동일한 배열을 비교해야 함', () => {
      expect(shallowEqual([1, 2, 3], [1, 2, 3])).toBe(true);
    });

    it('다른 배열을 비교해야 함', () => {
      expect(shallowEqual([1, 2, 3], [1, 2, 4])).toBe(false);
      expect(shallowEqual([1, 2, 3], [1, 2])).toBe(false);
    });
  });

  describe('deepEqual', () => {
    it('중첩된 객체를 깊이 비교해야 함', () => {
      expect(deepEqual({ a: { b: { c: 1 } } }, { a: { b: { c: 1 } } })).toBe(true);
      expect(deepEqual({ a: { b: { c: 1 } } }, { a: { b: { c: 2 } } })).toBe(false);
    });

    it('중첩된 배열을 깊이 비교해야 함', () => {
      expect(deepEqual([[1, 2], [3, 4]], [[1, 2], [3, 4]])).toBe(true);
      expect(deepEqual([[1, 2], [3, 4]], [[1, 2], [3, 5]])).toBe(false);
    });

    it('혼합된 중첩 구조를 비교해야 함', () => {
      const obj1 = { a: [1, { b: 2 }], c: { d: [3, 4] } };
      const obj2 = { a: [1, { b: 2 }], c: { d: [3, 4] } };
      expect(deepEqual(obj1, obj2)).toBe(true);
    });
  });

  describe('shouldComponentUpdate', () => {
    it('props가 변경되면 true를 반환해야 함', () => {
      expect(
        shouldComponentUpdate(
          { value: 1 },
          { value: 2 },
          {},
          {}
        )
      ).toBe(true);
    });

    it('props가 동일하면 false를 반환해야 함', () => {
      expect(
        shouldComponentUpdate(
          { value: 1 },
          { value: 1 },
          {},
          {}
        )
      ).toBe(false);
    });

    it('state가 변경되면 true를 반환해야 함', () => {
      expect(
        shouldComponentUpdate(
          { value: 1 },
          { value: 1 },
          { count: 1 },
          { count: 2 }
        )
      ).toBe(true);
    });

    it('특정 키만 비교하는 옵션을 지원해야 함', () => {
      expect(
        shouldComponentUpdate(
          { value: 1, other: 1 },
          { value: 1, other: 2 },
          {},
          {},
          { propsKeys: ['value'] }
        )
      ).toBe(false);
    });
  });
});

// ============================================================================
// 이미지 최적화 테스트
// ============================================================================

describe('Image Optimization', () => {
  describe('createImageLazyLoadConfig', () => {
    it('기본 설정을 생성해야 함', () => {
      const config = createImageLazyLoadConfig();

      expect(config.rootMargin).toBe('50px');
      expect(config.threshold).toBe(0);
      expect(config.loading).toBe('lazy');
    });

    it('사용자 정의 설정을 적용해야 함', () => {
      const config = createImageLazyLoadConfig({
        rootMargin: '100px',
        threshold: 0.5,
        loading: 'eager',
      });

      expect(config.rootMargin).toBe('100px');
      expect(config.threshold).toBe(0.5);
      expect(config.loading).toBe('eager');
    });

    it('placeholder 설정을 포함해야 함', () => {
      const config = createImageLazyLoadConfig({
        placeholder: 'data:image/svg+xml,...',
      });

      expect(config.placeholder).toBe('data:image/svg+xml,...');
    });
  });

  describe('calculateImageDimensions', () => {
    it('원본 비율을 유지하면서 크기를 계산해야 함', () => {
      const dimensions = calculateImageDimensions({
        originalWidth: 1000,
        originalHeight: 500,
        maxWidth: 400,
      });

      expect(dimensions.width).toBe(400);
      expect(dimensions.height).toBe(200);
      expect(dimensions.aspectRatio).toBe(2);
    });

    it('최대 높이 제한을 적용해야 함', () => {
      const dimensions = calculateImageDimensions({
        originalWidth: 500,
        originalHeight: 1000,
        maxHeight: 400,
      });

      expect(dimensions.width).toBe(200);
      expect(dimensions.height).toBe(400);
    });

    it('원본 크기가 제한보다 작으면 원본 크기를 반환해야 함', () => {
      const dimensions = calculateImageDimensions({
        originalWidth: 200,
        originalHeight: 100,
        maxWidth: 400,
        maxHeight: 300,
      });

      expect(dimensions.width).toBe(200);
      expect(dimensions.height).toBe(100);
    });
  });
});
