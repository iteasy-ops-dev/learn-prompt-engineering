/**
 * Vite 프로덕션 빌드 설정
 * 최적화된 프로덕션 번들을 생성하기 위한 설정
 */

import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  // 모드 설정
  mode: 'production',

  // 기본 URL 설정 (배포 환경에 맞게 조정 가능)
  base: '/',

  // 경로 별칭 설정
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },

  // 프로덕션 빌드 설정
  build: {
    // 출력 디렉토리
    outDir: 'dist',

    // 빌드 전 출력 디렉토리 비우기
    emptyOutDir: true,

    // 소스맵 비활성화 (프로덕션)
    sourcemap: false,

    // 미니파이 설정 (esbuild 사용)
    minify: 'esbuild',

    // 번들 사이즈 경고 임계값 (KB)
    chunkSizeWarningLimit: 500,

    // CSS 코드 스플리팅 활성화
    cssCodeSplit: true,

    // 타겟 브라우저 설정
    target: 'es2022',

    // 모듈 프리로드 설정
    modulePreload: {
      polyfill: true,
    },

    // 압축 사이즈 리포트
    reportCompressedSize: true,

    // Rollup 옵션
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
      output: {
        // 수동 청크 분리 (코드 스플리팅)
        manualChunks: {
          // 인증 관련 코드
          auth: ['./src/auth/index.ts'],
          // LLM API 클라이언트
          ollama: ['./src/ollama/index.ts'],
          openai: ['./src/openai/openaiClient.ts'],
          // 학습 기록 관리
          learning: ['./src/learning/index.ts'],
          // 학습 모듈 시스템
          module: ['./src/module/index.ts'],
          // UI 컴포넌트
          ui: ['./src/ui/index.ts'],
          // 유틸리티
          utils: ['./src/utils/index.ts'],
          // 앱 코어
          app: [
            './src/app/state.ts',
            './src/app/storage.ts',
            './src/app/markdown.ts',
            './src/app/domElements.ts',
            './src/app/services.ts',
            './src/app/connection.ts',
            './src/app/navigation.ts',
            './src/app/renderers.ts',
            './src/app/handlers.ts',
          ],
        },
        // 청크 파일명 패턴 (해시 포함)
        chunkFileNames: 'chunks/[name]-[hash].js',
        // 엔트리 파일명 패턴 (해시 포함)
        entryFileNames: '[name]-[hash].js',
        // 에셋 파일명 패턴 (해시 포함)
        assetFileNames: 'assets/[name]-[hash].[ext]',
        // 순환 의존성 경고 표시
        format: 'es',
        // 외부 의존성 번들링 설정
        inlineDynamicImports: false,
      },
      // 외부 모듈 처리
      external: [],
      // 순환 의존성 경고 처리
      onwarn(warning, warn) {
        // 순환 의존성 경고 무시 (필요시)
        if (warning.code === 'CIRCULAR_DEPENDENCY') {
          return;
        }
        warn(warning);
      },
    },

    // 라이브러리 모드 설정 (라이브러리로 빌드 시 사용)
    lib: undefined,

    // SSR 빌드 설정
    ssr: false,

    // 매니페스트 생성
    manifest: true,

    // 빌드 캐시 디렉토리
    // cacheDir: 'node_modules/.vite',
  },

  // esbuild 최적화 설정
  esbuild: {
    // 프로덕션에서 console.log와 debugger 제거
    drop: ['console', 'debugger'],
    // 트리 쉐이킹을 위한 순수 함수 표시
    pure: ['console.log', 'console.debug', 'console.info', 'console.warn'],
    // 법적 코멘트 제거
    legalComments: 'none',
    // 미니파이 활성화
    minifyIdentifiers: true,
    minifySyntax: true,
    minifyWhitespace: true,
    // 타겟 설정
    target: 'es2022',
    // 소스맵 비활성화
    sourcemap: false,
  },

  // 의존성 최적화 설정
  optimizeDeps: {
    // 사전 번들링할 의존성
    include: [],
    // 제외할 의존성
    exclude: [],
    // esbuild 옵션
    esbuildOptions: {
      target: 'es2022',
    },
  },

  // 프리뷰 서버 설정 (빌드 결과물 미리보기)
  preview: {
    port: 4173,
    strictPort: true,
    host: true,
    open: true,
  },

  // JSON 설정
  json: {
    // JSON 파일을 네임드 익스포트로 변환
    namedExports: true,
    // JSON 문자열화
    stringify: false,
  },

  // 로그 레벨
  logLevel: 'info',

  // 클리어 스크린
  clearScreen: true,
});
