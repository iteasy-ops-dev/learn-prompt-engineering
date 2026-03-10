/**
 * 서비스 레이어
 * 앱에서 사용하는 모든 서비스 인스턴스 및 사용자 ID 관리
 */

import { createOpenAIClient } from '../openai/openaiClient';
import { createProgressService, type ProgressService } from '../module/progressService';
import { createHintService, type HintService } from '../module/hintService';
import { createEvaluationService, type EvaluationService } from '../module/evaluationService';
import { AuthService } from '../auth/authService';

/**
 * OpenAI API 클라이언트
 */
export const llmClient = createOpenAIClient({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY || '',
  baseUrl: '/api/openai',
  responseTimeoutMs: parseInt(import.meta.env.VITE_OPENAI_RESPONSE_TIMEOUT || '120000'),
  maxRetries: parseInt(import.meta.env.VITE_OPENAI_MAX_RETRIES || '3'),
});

/**
 * 학습 진행 상태 관리 서비스
 */
export const progressService: ProgressService = createProgressService();

/**
 * 힌트 서비스
 */
export const hintService: HintService = createHintService();

/**
 * 평가 서비스
 */
export const evaluationService: EvaluationService = createEvaluationService();

/**
 * 인증 서비스
 */
export const authService = new AuthService();

/**
 * 현재 사용자 ID 가져오기
 * 인증된 사용자가 있으면 해당 ID, 없으면 'demo-user' 반환
 */
export function getUserId(): string {
  const user = authService.getCurrentUser();
  return user?.id ?? 'demo-user';
}
