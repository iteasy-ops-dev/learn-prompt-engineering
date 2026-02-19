/**
 * 인증 모듈 엔트리 포인트
 * @module auth
 */

export type { User, Session } from './types';
export {
  SESSION_DURATION_MS,
  isUser,
  isSession,
  isSessionExpired,
  calculateSessionExpiry,
} from './types';

export { AuthService, STORAGE_KEYS } from './authService';
