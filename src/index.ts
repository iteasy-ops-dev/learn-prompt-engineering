/**
 * leaning-prompt-engineering
 * 로컬 Ollama API를 활용한 프롬프트 엔지니어링 학습 웹 애플리케이션
 */

export const APP_NAME = 'leaning-prompt-engineering';
export const APP_VERSION = '0.1.0';

/**
 * 애플리케이션 정보 반환
 */
export function getAppInfo(): { name: string; version: string } {
  return {
    name: APP_NAME,
    version: APP_VERSION,
  };
}
