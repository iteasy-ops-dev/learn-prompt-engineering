import { defineConfig } from 'vite';
import { resolve } from 'path';

/**
 * Vite 빌드 최적화 설정
 * 번들 사이즈 최적화를 위한 설정 포함
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },

  // 개발 서버 설정
  server: {
    proxy: {
      '/api/openai': {
        target: 'https://api.openai.com/v1',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/openai/, ''),
      },
    },
  },

  build: {
    // 출력 디렉토리
    outDir: 'dist',

    // 번들 사이즈 최적화 설정
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/index.ts'),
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
          // 앱 코어 (상태, 서비스, 렌더링, 핸들러)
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
        // 청크 파일명 패턴
        chunkFileNames: 'chunks/[name]-[hash].js',
        // 엔트리 파일명 패턴
        entryFileNames: '[name]-[hash].js',
        // 에셋 파일명 패턴
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },

    // 소스맵 설정 (프로덕션에서는 숨김)
    sourcemap: process.env.NODE_ENV !== 'production',

    // 번들 사이즈 경고 임계값 (KB)
    chunkSizeWarningLimit: 500,

    // 미니파이 설정
    minify: 'esbuild',

    // CSS 코드 스플리팅
    cssCodeSplit: true,

    // 타겟 브라우저
    target: 'es2022',

    // 모듈 프리로드 폴리필
    modulePreload: {
      polyfill: true,
    },

    // 빌드 리포트
    reportCompressedSize: true,
  },

  // esbuild 최적화 설정
  esbuild: {
    // 프로덕션에서 console.log 제거
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    // 트리 쉐이킹을 위한 순수 함수 표시
    pure: ['console.log', 'console.debug'],
    // 법적 코멘트 제거
    legalComments: 'none',
  },

  // 최적화 설정
  optimizeDeps: {
    // 사전 번들링할 의존성
    include: [],
    // 제외할 의존성
    exclude: [],
  },
});
