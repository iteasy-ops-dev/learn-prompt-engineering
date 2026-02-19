/**
 * 프로덕션 빌드 설정 테스트
 * 빌드 구성이 올바르게 설정되어 있는지 검증
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

const ROOT_DIR = resolve(__dirname, '../..');

describe('프로덕션 빌드 설정', () => {
  describe('필수 설정 파일 존재 확인', () => {
    it('vite.config.ts 파일이 존재해야 함', () => {
      const configPath = resolve(ROOT_DIR, 'vite.config.ts');
      expect(existsSync(configPath)).toBe(true);
    });

    it('tsconfig.json 파일이 존재해야 함', () => {
      const configPath = resolve(ROOT_DIR, 'tsconfig.json');
      expect(existsSync(configPath)).toBe(true);
    });

    it('tsconfig.build.json 파일이 존재해야 함', () => {
      const configPath = resolve(ROOT_DIR, 'tsconfig.build.json');
      expect(existsSync(configPath)).toBe(true);
    });

    it('vite.config.production.ts 파일이 존재해야 함', () => {
      const configPath = resolve(ROOT_DIR, 'vite.config.production.ts');
      expect(existsSync(configPath)).toBe(true);
    });
  });

  describe('package.json 스크립트 설정', () => {
    let packageJson: {
      scripts?: Record<string, string>;
      engines?: Record<string, string>;
    };

    beforeAll(() => {
      const packagePath = resolve(ROOT_DIR, 'package.json');
      packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
    });

    it('build:prod 스크립트가 정의되어 있어야 함', () => {
      expect(packageJson.scripts?.['build:prod']).toBeDefined();
    });

    it('build:analyze 스크립트가 정의되어 있어야 함', () => {
      expect(packageJson.scripts?.['build:analyze']).toBeDefined();
    });

    it('preview:prod 스크립트가 정의되어 있어야 함', () => {
      expect(packageJson.scripts?.['preview:prod']).toBeDefined();
    });

    it('engines 필드에 Node.js 버전이 지정되어 있어야 함', () => {
      expect(packageJson.engines?.node).toBeDefined();
    });
  });

  describe('tsconfig.build.json 설정 검증', () => {
    let buildConfig: {
      compilerOptions?: Record<string, unknown>;
      include?: string[];
      exclude?: string[];
    };

    beforeAll(() => {
      const configPath = resolve(ROOT_DIR, 'tsconfig.build.json');
      buildConfig = JSON.parse(readFileSync(configPath, 'utf-8'));
    });

    it('프로덕션 빌드를 위한 strict 모드가 활성화되어야 함', () => {
      expect(buildConfig.compilerOptions?.strict).toBe(true);
    });

    it('테스트 파일이 빌드에서 제외되어야 함', () => {
      expect(buildConfig.exclude).toContain('tests');
    });

    it('소스맵이 비활성화되어야 함 (프로덕션)', () => {
      expect(buildConfig.compilerOptions?.sourceMap).toBe(false);
    });

    it('declaration 파일이 생성되어야 함', () => {
      expect(buildConfig.compilerOptions?.declaration).toBe(true);
    });
  });

  describe('vite.config.production.ts 설정 검증', () => {
    let configContent: string;

    beforeAll(() => {
      const configPath = resolve(ROOT_DIR, 'vite.config.production.ts');
      configContent = readFileSync(configPath, 'utf-8');
    });

    it('minify 설정이 포함되어야 함', () => {
      expect(configContent).toContain('minify');
    });

    it('소스맵 비활성화 설정이 포함되어야 함', () => {
      expect(configContent).toContain('sourcemap');
    });

    it('청크 크기 경고 임계값이 설정되어야 함', () => {
      expect(configContent).toContain('chunkSizeWarningLimit');
    });

    it('코드 스플리팅 설정이 포함되어야 함', () => {
      expect(configContent).toContain('manualChunks');
    });

    it('프로덕션 최적화 설정이 포함되어야 함', () => {
      expect(configContent).toContain('esbuild');
    });
  });

  describe('빌드 출력 디렉토리 설정', () => {
    let viteConfig: string;

    beforeAll(() => {
      const configPath = resolve(ROOT_DIR, 'vite.config.production.ts');
      viteConfig = readFileSync(configPath, 'utf-8');
    });

    it('출력 디렉토리가 dist로 설정되어야 함', () => {
      expect(viteConfig).toContain("outDir: 'dist'");
    });

    it('에셋 파일명 패턴이 해시를 포함해야 함', () => {
      expect(viteConfig).toContain('[hash]');
    });
  });
});

describe('프로덕션 빌드 최적화 설정', () => {
  describe('번들 최적화', () => {
    let configContent: string;

    beforeAll(() => {
      const configPath = resolve(ROOT_DIR, 'vite.config.production.ts');
      configContent = readFileSync(configPath, 'utf-8');
    });

    it('트리 쉐이킹이 활성화되어야 함', () => {
      // esbuild의 pure 설정으로 트리 쉐이킹 지원
      expect(configContent).toContain('pure');
    });

    it('console.log 제거 설정이 포함되어야 함', () => {
      expect(configContent).toContain('console');
    });

    it('모듈 프리로드 설정이 포함되어야 함', () => {
      expect(configContent).toContain('modulePreload');
    });

    it('CSS 코드 스플리팅이 활성화되어야 함', () => {
      expect(configContent).toContain('cssCodeSplit');
    });
  });

  describe('보안 설정', () => {
    let configContent: string;

    beforeAll(() => {
      const configPath = resolve(ROOT_DIR, 'vite.config.production.ts');
      configContent = readFileSync(configPath, 'utf-8');
    });

    it('debugger 문 제거 설정이 포함되어야 함', () => {
      expect(configContent).toContain('debugger');
    });

    it('법적 코멘트 제거 설정이 포함되어야 함', () => {
      expect(configContent).toContain('legalComments');
    });
  });
});
