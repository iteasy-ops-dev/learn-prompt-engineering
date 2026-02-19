/**
 * 사용자 인증 관련 타입 정의
 * @spec specs/01-auth.md
 */

/**
 * 세션 유효 기간 (24시간)
 */
export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

/**
 * 사용자 정보 인터페이스
 * 로컬 환경에서 동작하는 간단한 사용자 모델
 */
export interface User {
  /** 고유 식별자 (UUID) */
  id: string;
  /** 사용자명 (로그인에 사용) */
  username: string;
  /** 계정 생성 시간 */
  createdAt: Date;
  /** 마지막 로그인 시간 */
  lastLoginAt: Date;
}

/**
 * 세션 정보 인터페이스
 * localStorage 기반 세션 저장
 */
export interface Session {
  /** 연결된 사용자 ID */
  userId: string;
  /** 세션 생성 시간 */
  createdAt: Date;
  /** 세션 만료 시간 */
  expiresAt: Date;
}

/**
 * 객체가 User 타입인지 검증하는 타입 가드
 * @param obj 검증할 객체
 * @returns User 타입 여부
 */
export function isUser(obj: unknown): obj is User {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  return (
    typeof candidate.id === 'string' &&
    typeof candidate.username === 'string' &&
    candidate.createdAt instanceof Date &&
    candidate.lastLoginAt instanceof Date
  );
}

/**
 * 객체가 Session 타입인지 검증하는 타입 가드
 * @param obj 검증할 객체
 * @returns Session 타입 여부
 */
export function isSession(obj: unknown): obj is Session {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  return (
    typeof candidate.userId === 'string' &&
    candidate.createdAt instanceof Date &&
    candidate.expiresAt instanceof Date
  );
}

/**
 * 세션이 만료되었는지 확인
 * @param session 확인할 세션
 * @returns 만료 여부 (true = 만료됨)
 */
export function isSessionExpired(session: Session): boolean {
  return new Date() > session.expiresAt;
}

/**
 * 새 세션 만료 시간 계산
 * @param from 기준 시간 (기본: 현재 시간)
 * @returns 만료 시간 (24시간 후)
 */
export function calculateSessionExpiry(from: Date = new Date()): Date {
  return new Date(from.getTime() + SESSION_DURATION_MS);
}
