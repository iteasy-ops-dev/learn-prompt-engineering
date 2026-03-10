/**
 * 인증 서비스 구현
 * @spec specs/01-auth.md
 */

import type { User, Session } from './types';
import { calculateSessionExpiry, isSessionExpired } from './types';
import { getSharedStorage, type StorageInterface } from '../app/storage';

/**
 * localStorage 키 상수
 */
export const STORAGE_KEYS = {
  USER: 'auth_user',
  SESSION: 'auth_session',
  USERS: 'users',
} as const;

/**
 * UUID v4 생성
 * 브라우저 crypto API 또는 폴백 사용
 */
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // 폴백: 간단한 UUID 생성
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * 사용자 데이터 직렬화 (Date → ISO string)
 */
interface SerializedUser {
  id: string;
  username: string;
  createdAt: string;
  lastLoginAt: string;
}

/**
 * 세션 데이터 직렬화
 */
interface SerializedSession {
  userId: string;
  createdAt: string;
  expiresAt: string;
}

/**
 * 직렬화된 사용자 데이터를 User 객체로 변환
 */
function deserializeUser(data: SerializedUser): User {
  return {
    id: data.id,
    username: data.username,
    createdAt: new Date(data.createdAt),
    lastLoginAt: new Date(data.lastLoginAt),
  };
}

/**
 * User 객체를 직렬화
 */
function serializeUser(user: User): SerializedUser {
  return {
    id: user.id,
    username: user.username,
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt.toISOString(),
  };
}

/**
 * 직렬화된 세션 데이터를 Session 객체로 변환
 */
function deserializeSession(data: SerializedSession): Session {
  return {
    userId: data.userId,
    createdAt: new Date(data.createdAt),
    expiresAt: new Date(data.expiresAt),
  };
}

/**
 * Session 객체를 직렬화
 */
function serializeSession(session: Session): SerializedSession {
  return {
    userId: session.userId,
    createdAt: session.createdAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
  };
}

/**
 * 인증 서비스
 * 로컬 환경에서 동작하는 간단한 사용자 인증 시스템
 */
export class AuthService {
  private currentUser: User | null = null;
  private currentSession: Session | null = null;
  private storage: StorageInterface;

  constructor(storage?: StorageInterface) {
    this.storage = storage ?? getSharedStorage();
    this.restoreSession();
  }

  /**
   * 로그인
   * 사용자명으로 로그인하며, 새 사용자는 자동 생성됨
   * @param username 사용자명
   * @returns 로그인한 사용자 정보
   * @throws 사용자명이 비어있을 경우
   */
  async login(username: string): Promise<User> {
    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      throw new Error('사용자명을 입력해주세요');
    }

    // 기존 사용자 찾기
    const users = this.loadUsers();
    let user = users.find((u) => u.username === trimmedUsername);

    const now = new Date();

    if (user) {
      // 기존 사용자: lastLoginAt 업데이트
      user = {
        ...user,
        lastLoginAt: now,
      };
      this.updateUser(user);
    } else {
      // 새 사용자 생성
      user = {
        id: generateUUID(),
        username: trimmedUsername,
        createdAt: now,
        lastLoginAt: now,
      };
      this.saveUser(user);
    }

    // 세션 생성
    const session: Session = {
      userId: user.id,
      createdAt: now,
      expiresAt: calculateSessionExpiry(now),
    };

    // 현재 상태 업데이트
    this.currentUser = user;
    this.currentSession = session;

    // localStorage에 저장
    this.persistCurrentState();

    return user;
  }

  /**
   * 로그아웃
   * 세션을 삭제하고 인증 상태를 초기화
   */
  async logout(): Promise<void> {
    // 현재 상태 초기화
    this.currentUser = null;
    this.currentSession = null;

    // localStorage에서 세션 삭제
    this.clearStoredSession();
  }

  /**
   * 현재 로그인한 사용자 반환
   * @returns 현재 사용자 또는 null
   */
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  /**
   * 인증 상태 확인
   * @returns 로그인 여부
   */
  isAuthenticated(): boolean {
    return this.currentUser !== null && this.currentSession !== null;
  }

  /**
   * 현재 세션 반환
   * @returns 현재 세션 또는 null
   */
  getCurrentSession(): Session | null {
    return this.currentSession;
  }

  /**
   * 세션 유효성 검사
   * 세션이 존재하고 만료되지 않았는지 확인
   * @returns 세션이 유효한지 여부
   */
  validateSession(): boolean {
    if (!this.currentSession) {
      return false;
    }
    return !isSessionExpired(this.currentSession);
  }

  /**
   * 세션 갱신
   * 현재 세션의 만료 시간을 연장 (24시간 추가)
   * @returns 갱신 성공 여부
   */
  refreshSession(): boolean {
    if (!this.currentSession || !this.currentUser) {
      return false;
    }

    // 새로운 만료 시간 계산
    const now = new Date();
    this.currentSession = {
      ...this.currentSession,
      expiresAt: calculateSessionExpiry(now),
    };

    // localStorage에 갱신된 세션 저장
    this.persistCurrentState();

    return true;
  }

  /**
   * 세션 남은 시간 반환 (밀리초)
   * @returns 남은 시간 (ms), 세션이 없거나 만료되었으면 0
   */
  getSessionRemainingTime(): number {
    if (!this.currentSession) {
      return 0;
    }

    const remaining = this.currentSession.expiresAt.getTime() - Date.now();
    return remaining > 0 ? remaining : 0;
  }

  /**
   * localStorage에서 세션 복원
   */
  private restoreSession(): void {
    try {
      const sessionData = this.storage.getItem(STORAGE_KEYS.SESSION);
      const userData = this.storage.getItem(STORAGE_KEYS.USER);

      if (!sessionData || !userData) {
        return;
      }

      const session = deserializeSession(JSON.parse(sessionData));
      const user = deserializeUser(JSON.parse(userData));

      // 세션 만료 확인
      if (isSessionExpired(session)) {
        this.clearStoredSession();
        return;
      }

      this.currentSession = session;
      this.currentUser = user;
    } catch {
      // 파싱 오류 시 세션 클리어
      this.clearStoredSession();
    }
  }

  /**
   * 저장된 사용자 목록 로드
   */
  private loadUsers(): User[] {
    try {
      const data = this.storage.getItem(STORAGE_KEYS.USERS);
      if (!data) {
        return [];
      }
      const serializedUsers: SerializedUser[] = JSON.parse(data);
      return serializedUsers.map(deserializeUser);
    } catch {
      return [];
    }
  }

  /**
   * 사용자 저장 (신규)
   */
  private saveUser(user: User): void {
    const users = this.loadUsers();
    users.push(user);
    this.storage.setItem(
      STORAGE_KEYS.USERS,
      JSON.stringify(users.map(serializeUser))
    );
  }

  /**
   * 사용자 업데이트 (기존)
   */
  private updateUser(user: User): void {
    const users = this.loadUsers();
    const index = users.findIndex((u) => u.id === user.id);
    if (index !== -1) {
      users[index] = user;
      this.storage.setItem(
        STORAGE_KEYS.USERS,
        JSON.stringify(users.map(serializeUser))
      );
    }
  }

  /**
   * 현재 상태를 localStorage에 저장
   */
  private persistCurrentState(): void {
    if (this.currentUser && this.currentSession) {
      this.storage.setItem(
        STORAGE_KEYS.USER,
        JSON.stringify(serializeUser(this.currentUser))
      );
      this.storage.setItem(
        STORAGE_KEYS.SESSION,
        JSON.stringify(serializeSession(this.currentSession))
      );
    }
  }

  /**
   * 저장된 세션 삭제
   */
  private clearStoredSession(): void {
    this.storage.removeItem(STORAGE_KEYS.USER);
    this.storage.removeItem(STORAGE_KEYS.SESSION);
  }
}
