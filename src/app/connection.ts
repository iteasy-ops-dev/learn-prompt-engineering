/**
 * OpenAI 연결 관리
 */

import { llmClient } from './services';
import { elements } from './domElements';

/**
 * OpenAI API 연결 상태 확인 및 UI 업데이트
 */
export async function checkConnection(): Promise<boolean> {
  try {
    const connected = await llmClient.checkConnection();
    if (connected) {
      elements.connectionStatus.classList.add('connected');
      elements.connectionStatus.classList.remove('disconnected');
      elements.connectionText.textContent = 'OpenAI 연결됨';
      elements.errorBanner.classList.remove('visible');
      return true;
    }
    throw new Error('Connection failed');
  } catch {
    elements.connectionStatus.classList.add('disconnected');
    elements.connectionStatus.classList.remove('connected');
    elements.connectionText.textContent = 'OpenAI 연결 안됨';
    elements.errorBanner.classList.add('visible');
    elements.errorTitle.textContent = '연결 오류';
    elements.errorMessageText.textContent =
      'OpenAI API에 연결할 수 없습니다. API 키가 올바르게 설정되어 있는지 확인해주세요.';
    return false;
  }
}
