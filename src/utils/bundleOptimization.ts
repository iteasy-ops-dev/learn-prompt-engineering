/**
 * 번들 사이즈 최적화 유틸리티
 * 동적 임포트 및 지연 로딩을 위한 헬퍼 함수들
 */

/**
 * 번들 최적화 설정
 */
export interface BundleConfig {
  // 청크 사이즈 경고 임계값 (KB)
  chunkSizeWarningLimit: number;
  // 지연 로딩 활성화 여부
  enableLazyLoading: boolean;
  // 프리페칭 활성화 여부
  enablePrefetch: boolean;
  // 압축 활성화 여부
  enableCompression: boolean;
}

/**
 * 기본 번들 설정
 */
export const DEFAULT_BUNDLE_CONFIG: BundleConfig = {
  chunkSizeWarningLimit: 500,
  enableLazyLoading: true,
  enablePrefetch: true,
  enableCompression: true,
};

/**
 * 동적 임포트를 위한 모듈 로더
 * 지연 로딩을 통해 초기 번들 사이즈를 줄임
 */
export type ModuleLoader<T> = () => Promise<T>;

/**
 * 모듈 로딩 상태
 */
export interface ModuleLoadState<T> {
  isLoading: boolean;
  isLoaded: boolean;
  error: Error | null;
  module: T | null;
}

/**
 * 지연 로딩 모듈 래퍼
 * 모듈을 필요할 때만 로드하여 초기 번들 사이즈를 줄임
 */
export class LazyModule<T> {
  private _module: T | null = null;
  private _loading: Promise<T> | null = null;
  private _error: Error | null = null;

  constructor(private readonly loader: ModuleLoader<T>) {}

  /**
   * 모듈 로드
   */
  async load(): Promise<T> {
    if (this._module) {
      return this._module;
    }

    if (this._loading) {
      return this._loading;
    }

    this._loading = this.loader()
      .then((mod) => {
        this._module = mod;
        return mod;
      })
      .catch((err) => {
        this._error = err instanceof Error ? err : new Error(String(err));
        throw this._error;
      })
      .finally(() => {
        this._loading = null;
      });

    return this._loading;
  }

  /**
   * 현재 상태 반환
   */
  getState(): ModuleLoadState<T> {
    return {
      isLoading: this._loading !== null,
      isLoaded: this._module !== null,
      error: this._error,
      module: this._module,
    };
  }

  /**
   * 모듈 프리로드 (백그라운드에서 미리 로드)
   */
  preload(): void {
    if (!this._module && !this._loading) {
      this.load().catch(() => {
        // 프리로드 에러는 무시 (실제 사용 시 재시도)
      });
    }
  }

  /**
   * 캐시된 모듈 반환 (동기적)
   * 로드되지 않았으면 null 반환
   */
  getCached(): T | null {
    return this._module;
  }

  /**
   * 모듈 언로드 (메모리 해제)
   */
  unload(): void {
    this._module = null;
    this._error = null;
  }
}

/**
 * 지연 로딩 모듈 생성 헬퍼
 */
export function createLazyModule<T>(loader: ModuleLoader<T>): LazyModule<T> {
  return new LazyModule(loader);
}

/**
 * 청크 정보
 */
export interface ChunkInfo {
  name: string;
  size: number; // bytes
  modules: string[];
}

/**
 * 번들 분석 결과
 */
export interface BundleAnalysis {
  totalSize: number; // bytes
  chunks: ChunkInfo[];
  largeChunks: ChunkInfo[]; // 경고 임계값 초과 청크
  recommendations: string[];
}

/**
 * 청크 사이즈 분석
 * 대용량 청크를 식별하고 최적화 권장사항 제공
 */
export function analyzeChunks(
  chunks: ChunkInfo[],
  warningLimit: number = 500 // KB
): BundleAnalysis {
  const warningLimitBytes = warningLimit * 1024;
  const totalSize = chunks.reduce((sum, chunk) => sum + chunk.size, 0);
  const largeChunks = chunks.filter((chunk) => chunk.size > warningLimitBytes);

  const recommendations: string[] = [];

  if (largeChunks.length > 0) {
    recommendations.push(
      `${largeChunks.length}개의 청크가 ${warningLimit}KB를 초과합니다. 코드 스플리팅을 고려하세요.`
    );
  }

  // 단일 대용량 청크 감지
  const veryLargeChunks = largeChunks.filter(
    (chunk) => chunk.size > warningLimitBytes * 2
  );
  if (veryLargeChunks.length > 0) {
    recommendations.push(
      '일부 청크가 매우 큽니다. 동적 임포트를 사용하여 분할하세요.'
    );
  }

  // 총 번들 사이즈 체크
  if (totalSize > 1024 * 1024) {
    // 1MB 초과
    recommendations.push(
      '총 번들 사이즈가 1MB를 초과합니다. 트리 쉐이킹과 코드 스플리팅을 검토하세요.'
    );
  }

  return {
    totalSize,
    chunks,
    largeChunks,
    recommendations,
  };
}

/**
 * 바이트를 읽기 쉬운 형식으로 변환
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 모듈 경로에서 청크 이름 추출
 */
export function extractChunkName(modulePath: string): string {
  // src/auth/index.ts -> auth
  // src/ollama/types.ts -> ollama
  const match = modulePath.match(/src\/([^/]+)/);
  return match ? match[1] : 'main';
}

/**
 * 프리페치 링크 생성
 * 브라우저에게 미리 리소스를 로드하도록 힌트 제공
 */
export function createPrefetchLink(href: string): HTMLLinkElement {
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = href;
  link.as = 'script';
  return link;
}

/**
 * 프리로드 링크 생성
 * 높은 우선순위로 리소스 로드
 */
export function createPreloadLink(href: string): HTMLLinkElement {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.href = href;
  link.as = 'script';
  return link;
}

/**
 * 인터섹션 옵저버를 활용한 지연 로딩
 * 요소가 뷰포트에 들어올 때 모듈 로드
 */
export function observeAndLoad<T>(
  element: Element,
  loader: ModuleLoader<T>,
  options?: IntersectionObserverInit
): Promise<T> {
  return new Promise((resolve, reject) => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            observer.disconnect();
            loader().then(resolve).catch(reject);
          }
        });
      },
      {
        rootMargin: '50px',
        threshold: 0,
        ...options,
      }
    );

    observer.observe(element);
  });
}

/**
 * 번들 최적화 권장사항 생성
 */
export function generateOptimizationRecommendations(
  analysis: BundleAnalysis
): string[] {
  const recommendations: string[] = [...analysis.recommendations];

  // 추가 권장사항
  if (analysis.chunks.length < 3) {
    recommendations.push(
      '청크가 너무 적습니다. 더 많은 코드 스플리팅을 고려하세요.'
    );
  }

  if (analysis.chunks.length > 20) {
    recommendations.push(
      '청크가 너무 많습니다. HTTP/2 멀티플렉싱을 활용하거나 청크를 병합하세요.'
    );
  }

  return recommendations;
}
