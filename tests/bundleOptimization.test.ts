import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_BUNDLE_CONFIG,
  LazyModule,
  createLazyModule,
  analyzeChunks,
  formatBytes,
  extractChunkName,
  generateOptimizationRecommendations,
  ChunkInfo,
  BundleConfig,
} from '../src/utils/bundleOptimization';

describe('BundleOptimization', () => {
  describe('DEFAULT_BUNDLE_CONFIG', () => {
    it('should have default values', () => {
      expect(DEFAULT_BUNDLE_CONFIG.chunkSizeWarningLimit).toBe(500);
      expect(DEFAULT_BUNDLE_CONFIG.enableLazyLoading).toBe(true);
      expect(DEFAULT_BUNDLE_CONFIG.enablePrefetch).toBe(true);
      expect(DEFAULT_BUNDLE_CONFIG.enableCompression).toBe(true);
    });
  });

  describe('LazyModule', () => {
    it('should load module on first access', async () => {
      const mockModule = { value: 42 };
      const loader = vi.fn().mockResolvedValue(mockModule);

      const lazyModule = new LazyModule(loader);
      const result = await lazyModule.load();

      expect(result).toBe(mockModule);
      expect(loader).toHaveBeenCalledTimes(1);
    });

    it('should return cached module on subsequent access', async () => {
      const mockModule = { value: 42 };
      const loader = vi.fn().mockResolvedValue(mockModule);

      const lazyModule = new LazyModule(loader);
      await lazyModule.load();
      await lazyModule.load();
      await lazyModule.load();

      expect(loader).toHaveBeenCalledTimes(1);
    });

    it('should handle loading state correctly', async () => {
      const mockModule = { value: 42 };
      let resolveLoader: (value: unknown) => void;
      const loadPromise = new Promise((resolve) => {
        resolveLoader = resolve;
      });
      const loader = vi.fn().mockReturnValue(loadPromise);

      const lazyModule = new LazyModule(loader);

      // 초기 상태
      let state = lazyModule.getState();
      expect(state.isLoading).toBe(false);
      expect(state.isLoaded).toBe(false);
      expect(state.module).toBeNull();

      // 로딩 시작
      const loadingPromise = lazyModule.load();
      state = lazyModule.getState();
      expect(state.isLoading).toBe(true);

      // 로딩 완료
      resolveLoader!(mockModule);
      await loadingPromise;
      state = lazyModule.getState();
      expect(state.isLoading).toBe(false);
      expect(state.isLoaded).toBe(true);
      expect(state.module).toBe(mockModule);
    });

    it('should handle load errors', async () => {
      const error = new Error('Load failed');
      const loader = vi.fn().mockRejectedValue(error);

      const lazyModule = new LazyModule(loader);

      await expect(lazyModule.load()).rejects.toThrow('Load failed');

      const state = lazyModule.getState();
      expect(state.error).toBe(error);
      expect(state.isLoaded).toBe(false);
    });

    it('should preload module in background', async () => {
      const mockModule = { value: 42 };
      const loader = vi.fn().mockResolvedValue(mockModule);

      const lazyModule = new LazyModule(loader);
      lazyModule.preload();

      // 약간의 시간을 주어 비동기 로드가 시작되도록 함
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(loader).toHaveBeenCalledTimes(1);
    });

    it('should return cached module synchronously', async () => {
      const mockModule = { value: 42 };
      const loader = vi.fn().mockResolvedValue(mockModule);

      const lazyModule = new LazyModule(loader);

      // 로드 전에는 null
      expect(lazyModule.getCached()).toBeNull();

      // 로드 후에는 모듈 반환
      await lazyModule.load();
      expect(lazyModule.getCached()).toBe(mockModule);
    });

    it('should unload module and clear cache', async () => {
      const mockModule = { value: 42 };
      const loader = vi.fn().mockResolvedValue(mockModule);

      const lazyModule = new LazyModule(loader);
      await lazyModule.load();

      expect(lazyModule.getCached()).toBe(mockModule);

      lazyModule.unload();

      expect(lazyModule.getCached()).toBeNull();
      const state = lazyModule.getState();
      expect(state.isLoaded).toBe(false);
    });

    it('should not call loader multiple times during concurrent load', async () => {
      const mockModule = { value: 42 };
      let resolveLoader: (value: unknown) => void;
      const loadPromise = new Promise((resolve) => {
        resolveLoader = resolve;
      });
      const loader = vi.fn().mockReturnValue(loadPromise);

      const lazyModule = new LazyModule(loader);

      // 동시에 여러 번 로드 시도
      const promise1 = lazyModule.load();
      const promise2 = lazyModule.load();
      const promise3 = lazyModule.load();

      resolveLoader!(mockModule);

      const [result1, result2, result3] = await Promise.all([
        promise1,
        promise2,
        promise3,
      ]);

      expect(result1).toBe(mockModule);
      expect(result2).toBe(mockModule);
      expect(result3).toBe(mockModule);
      expect(loader).toHaveBeenCalledTimes(1);
    });
  });

  describe('createLazyModule', () => {
    it('should create a LazyModule instance', () => {
      const loader = vi.fn().mockResolvedValue({});
      const lazyModule = createLazyModule(loader);

      expect(lazyModule).toBeInstanceOf(LazyModule);
    });
  });

  describe('analyzeChunks', () => {
    it('should calculate total size correctly', () => {
      const chunks: ChunkInfo[] = [
        { name: 'main', size: 100000, modules: ['src/index.ts'] },
        { name: 'auth', size: 50000, modules: ['src/auth/index.ts'] },
        { name: 'ui', size: 75000, modules: ['src/ui/index.ts'] },
      ];

      const analysis = analyzeChunks(chunks);

      expect(analysis.totalSize).toBe(225000);
    });

    it('should identify large chunks', () => {
      const chunks: ChunkInfo[] = [
        { name: 'main', size: 100000, modules: ['src/index.ts'] }, // ~100KB
        { name: 'large', size: 600000, modules: ['src/large.ts'] }, // ~600KB > 500KB
        { name: 'small', size: 50000, modules: ['src/small.ts'] }, // ~50KB
      ];

      const analysis = analyzeChunks(chunks, 500);

      expect(analysis.largeChunks).toHaveLength(1);
      expect(analysis.largeChunks[0].name).toBe('large');
    });

    it('should provide recommendations for large chunks', () => {
      const chunks: ChunkInfo[] = [
        { name: 'huge', size: 1100000, modules: ['src/huge.ts'] }, // > 1MB
      ];

      const analysis = analyzeChunks(chunks, 500);

      expect(analysis.recommendations.length).toBeGreaterThan(0);
      expect(analysis.recommendations.some((r) => r.includes('코드 스플리팅'))).toBe(
        true
      );
    });

    it('should recommend for very large total bundle size', () => {
      const chunks: ChunkInfo[] = [
        { name: 'chunk1', size: 400000, modules: [] },
        { name: 'chunk2', size: 400000, modules: [] },
        { name: 'chunk3', size: 400000, modules: [] },
      ];

      const analysis = analyzeChunks(chunks, 500);

      expect(analysis.recommendations.some((r) => r.includes('1MB'))).toBe(true);
    });

    it('should return empty recommendations for optimized bundles', () => {
      const chunks: ChunkInfo[] = [
        { name: 'main', size: 100000, modules: ['src/index.ts'] },
        { name: 'auth', size: 50000, modules: ['src/auth/index.ts'] },
      ];

      const analysis = analyzeChunks(chunks, 500);

      expect(analysis.largeChunks).toHaveLength(0);
    });
  });

  describe('formatBytes', () => {
    it('should format 0 bytes', () => {
      expect(formatBytes(0)).toBe('0 B');
    });

    it('should format bytes', () => {
      expect(formatBytes(500)).toBe('500 B');
    });

    it('should format kilobytes', () => {
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1536)).toBe('1.5 KB');
    });

    it('should format megabytes', () => {
      expect(formatBytes(1048576)).toBe('1 MB');
      expect(formatBytes(1572864)).toBe('1.5 MB');
    });

    it('should format gigabytes', () => {
      expect(formatBytes(1073741824)).toBe('1 GB');
    });
  });

  describe('extractChunkName', () => {
    it('should extract chunk name from module path', () => {
      expect(extractChunkName('src/auth/index.ts')).toBe('auth');
      expect(extractChunkName('src/ollama/types.ts')).toBe('ollama');
      expect(extractChunkName('src/learning/repository.ts')).toBe('learning');
      expect(extractChunkName('src/ui/components/Button.tsx')).toBe('ui');
    });

    it('should return main for root modules', () => {
      expect(extractChunkName('index.ts')).toBe('main');
      expect(extractChunkName('app.ts')).toBe('main');
    });

    it('should return main for unmatched paths', () => {
      expect(extractChunkName('lib/utils.ts')).toBe('main');
    });
  });

  describe('generateOptimizationRecommendations', () => {
    it('should include base recommendations from analysis', () => {
      const analysis = {
        totalSize: 100000,
        chunks: [{ name: 'main', size: 100000, modules: [] }],
        largeChunks: [],
        recommendations: ['기존 권장사항'],
      };

      const recommendations = generateOptimizationRecommendations(analysis);

      expect(recommendations).toContain('기존 권장사항');
    });

    it('should recommend more chunking for few chunks', () => {
      const analysis = {
        totalSize: 100000,
        chunks: [{ name: 'main', size: 100000, modules: [] }],
        largeChunks: [],
        recommendations: [],
      };

      const recommendations = generateOptimizationRecommendations(analysis);

      expect(
        recommendations.some((r) => r.includes('청크가 너무 적습니다'))
      ).toBe(true);
    });

    it('should recommend chunk consolidation for too many chunks', () => {
      const chunks: ChunkInfo[] = Array.from({ length: 25 }, (_, i) => ({
        name: `chunk${i}`,
        size: 10000,
        modules: [],
      }));

      const analysis = {
        totalSize: 250000,
        chunks,
        largeChunks: [],
        recommendations: [],
      };

      const recommendations = generateOptimizationRecommendations(analysis);

      expect(
        recommendations.some((r) => r.includes('청크가 너무 많습니다'))
      ).toBe(true);
    });

    it('should not add extra recommendations for optimal chunk count', () => {
      const chunks: ChunkInfo[] = Array.from({ length: 5 }, (_, i) => ({
        name: `chunk${i}`,
        size: 50000,
        modules: [],
      }));

      const analysis = {
        totalSize: 250000,
        chunks,
        largeChunks: [],
        recommendations: [],
      };

      const recommendations = generateOptimizationRecommendations(analysis);

      expect(recommendations).toHaveLength(0);
    });
  });
});

describe('BundleConfig', () => {
  it('should have correct interface structure', () => {
    const config: BundleConfig = {
      chunkSizeWarningLimit: 300,
      enableLazyLoading: false,
      enablePrefetch: false,
      enableCompression: true,
    };

    expect(config.chunkSizeWarningLimit).toBe(300);
    expect(config.enableLazyLoading).toBe(false);
  });
});
