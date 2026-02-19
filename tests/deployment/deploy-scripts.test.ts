/**
 * 배포 스크립트 테스트
 * 배포 관련 스크립트가 올바르게 구성되어 있는지 검증
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync, statSync } from 'fs';
import { resolve } from 'path';

const ROOT_DIR = resolve(__dirname, '../..');
const SCRIPTS_DIR = resolve(ROOT_DIR, 'scripts');

describe('배포 스크립트', () => {
  describe('스크립트 파일 존재 확인', () => {
    it('scripts 디렉토리가 존재해야 함', () => {
      expect(existsSync(SCRIPTS_DIR)).toBe(true);
    });

    it('deploy.sh 파일이 존재해야 함', () => {
      const deployPath = resolve(SCRIPTS_DIR, 'deploy.sh');
      expect(existsSync(deployPath)).toBe(true);
    });

    it('deploy.sh 파일이 실행 가능해야 함', () => {
      const deployPath = resolve(SCRIPTS_DIR, 'deploy.sh');
      const stats = statSync(deployPath);
      // Unix에서 실행 권한 확인 (user execute bit)
      const isExecutable = (stats.mode & 0o100) !== 0;
      expect(isExecutable).toBe(true);
    });
  });

  describe('deploy.sh 스크립트 내용 검증', () => {
    let scriptContent: string;

    beforeAll(() => {
      const deployPath = resolve(SCRIPTS_DIR, 'deploy.sh');
      scriptContent = readFileSync(deployPath, 'utf-8');
    });

    it('shebang이 올바르게 설정되어야 함', () => {
      expect(scriptContent.startsWith('#!/bin/bash')).toBe(true);
    });

    it('set -e 옵션이 포함되어야 함 (오류 시 중단)', () => {
      expect(scriptContent).toContain('set -e');
    });

    it('빌드 명령이 포함되어야 함', () => {
      expect(scriptContent).toContain('npm run build:prod');
    });

    it('테스트 명령이 포함되어야 함', () => {
      expect(scriptContent).toContain('npm test');
    });

    it('환경 변수 검증이 포함되어야 함', () => {
      expect(scriptContent).toContain('NODE_ENV');
    });

    it('배포 디렉토리 정의가 포함되어야 함', () => {
      expect(scriptContent).toContain('dist');
    });

    it('도움말 옵션이 포함되어야 함', () => {
      expect(scriptContent).toContain('--help');
    });

    it('버전 정보 표시가 포함되어야 함', () => {
      expect(scriptContent).toContain('version');
    });

    it('clean 명령이 포함되어야 함', () => {
      expect(scriptContent).toContain('clean');
    });
  });

  describe('배포 단계 검증', () => {
    let scriptContent: string;

    beforeAll(() => {
      const deployPath = resolve(SCRIPTS_DIR, 'deploy.sh');
      scriptContent = readFileSync(deployPath, 'utf-8');
    });

    it('사전 검증 단계가 포함되어야 함', () => {
      expect(scriptContent).toContain('pre_deploy');
    });

    it('빌드 단계가 포함되어야 함', () => {
      expect(scriptContent).toContain('build');
    });

    it('검증 단계가 포함되어야 함', () => {
      expect(scriptContent).toContain('validate');
    });

    it('배포 완료 메시지가 포함되어야 함', () => {
      expect(scriptContent).toMatch(/deploy.*complete|success/i);
    });
  });

  describe('에러 핸들링 검증', () => {
    let scriptContent: string;

    beforeAll(() => {
      const deployPath = resolve(SCRIPTS_DIR, 'deploy.sh');
      scriptContent = readFileSync(deployPath, 'utf-8');
    });

    it('에러 핸들링 함수가 포함되어야 함', () => {
      expect(scriptContent).toContain('error');
    });

    it('색상 출력 코드가 포함되어야 함', () => {
      expect(scriptContent).toContain('\\033');
    });

    it('종료 코드 처리가 포함되어야 함', () => {
      expect(scriptContent).toContain('exit');
    });
  });
});

describe('package.json 배포 스크립트 설정', () => {
  let packageJson: {
    scripts?: Record<string, string>;
  };

  beforeAll(() => {
    const packagePath = resolve(ROOT_DIR, 'package.json');
    packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
  });

  it('deploy 스크립트가 정의되어 있어야 함', () => {
    expect(packageJson.scripts?.['deploy']).toBeDefined();
  });

  it('deploy:preview 스크립트가 정의되어 있어야 함', () => {
    expect(packageJson.scripts?.['deploy:preview']).toBeDefined();
  });

  it('deploy 스크립트가 deploy.sh를 호출해야 함', () => {
    expect(packageJson.scripts?.['deploy']).toContain('scripts/deploy.sh');
  });
});

describe('배포 환경 설정', () => {
  it('.env.example 또는 환경 변수 문서가 존재해야 함', () => {
    const envExamplePath = resolve(ROOT_DIR, '.env.example');
    const envDocPath = resolve(ROOT_DIR, 'docs/env-vars.md');
    const envConfigExists = existsSync(envExamplePath) || existsSync(envDocPath);
    // 환경 변수 문서나 예시 파일 중 하나가 있으면 통과
    // 현재 프로젝트에서는 docs 폴더에 환경 변수 관련 내용이 포함됨
    expect(envConfigExists || existsSync(resolve(ROOT_DIR, 'src/config/envConfig.ts'))).toBe(true);
  });
});
