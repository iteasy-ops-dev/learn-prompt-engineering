/**
 * AuthService 테스트
 * @spec specs/01-auth.md
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// localStorage mock 설정
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  };
})();

// 전역 localStorage를 mock으로 대체
vi.stubGlobal('localStorage', localStorageMock);

describe('AuthService', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('login', () => {
    it('새 사용자 로그인 시 사용자를 생성하고 세션을 반환해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      const user = await authService.login('newuser');

      expect(user).toBeDefined();
      expect(user.username).toBe('newuser');
      expect(user.id).toBeTruthy();
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.lastLoginAt).toBeInstanceOf(Date);
    });

    it('빈 사용자명으로 로그인 시 에러를 발생시켜야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      await expect(authService.login('')).rejects.toThrow('사용자명을 입력해주세요');
    });

    it('공백만 있는 사용자명으로 로그인 시 에러를 발생시켜야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      await expect(authService.login('   ')).rejects.toThrow('사용자명을 입력해주세요');
    });

    it('기존 사용자 로그인 시 lastLoginAt이 업데이트되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      // 첫 번째 로그인
      const firstLogin = await authService.login('existinguser');
      const firstLoginAt = firstLogin.lastLoginAt;

      // 시간 경과 시뮬레이션
      await new Promise(resolve => setTimeout(resolve, 10));

      // 두 번째 로그인
      const secondLogin = await authService.login('existinguser');

      expect(secondLogin.id).toBe(firstLogin.id); // 같은 사용자
      expect(secondLogin.lastLoginAt.getTime()).toBeGreaterThan(firstLoginAt.getTime());
    });

    it('로그인 후 인증 상태가 true여야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      expect(authService.isAuthenticated()).toBe(false);

      await authService.login('testuser');

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('로그인 후 현재 사용자를 가져올 수 있어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      const loginUser = await authService.login('testuser');
      const currentUser = authService.getCurrentUser();

      expect(currentUser).toBeDefined();
      expect(currentUser?.id).toBe(loginUser.id);
      expect(currentUser?.username).toBe('testuser');
    });

    it('로그인 시 세션이 localStorage에 저장되어야 함', async () => {
      const { AuthService, STORAGE_KEYS } = await import('../../src/auth/authService');
      const authService = new AuthService();

      await authService.login('testuser');

      expect(localStorageMock.setItem).toHaveBeenCalled();

      // 세션이 저장되었는지 확인
      const sessionData = localStorageMock.getItem(STORAGE_KEYS.SESSION);
      expect(sessionData).toBeTruthy();
    });

    it('사용자명 앞뒤 공백은 제거되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      const user = await authService.login('  spaceduser  ');

      expect(user.username).toBe('spaceduser');
    });
  });

  describe('getCurrentUser', () => {
    it('로그인하지 않은 상태에서는 null을 반환해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      expect(authService.getCurrentUser()).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    it('로그인하지 않은 상태에서는 false를 반환해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      expect(authService.isAuthenticated()).toBe(false);
    });
  });

  describe('logout', () => {
    it('로그아웃 시 세션이 삭제되어야 함', async () => {
      const { AuthService, STORAGE_KEYS } = await import('../../src/auth/authService');
      const authService = new AuthService();

      // 먼저 로그인
      await authService.login('testuser');
      expect(authService.isAuthenticated()).toBe(true);

      // 로그아웃
      await authService.logout();

      expect(authService.isAuthenticated()).toBe(false);
      expect(authService.getCurrentUser()).toBeNull();
    });

    it('로그아웃 시 localStorage에서 세션이 제거되어야 함', async () => {
      const { AuthService, STORAGE_KEYS } = await import('../../src/auth/authService');
      const authService = new AuthService();

      await authService.login('testuser');

      // 세션이 저장되었는지 확인
      expect(localStorageMock.getItem(STORAGE_KEYS.SESSION)).toBeTruthy();
      expect(localStorageMock.getItem(STORAGE_KEYS.USER)).toBeTruthy();

      await authService.logout();

      // 세션이 제거되었는지 확인
      expect(localStorageMock.getItem(STORAGE_KEYS.SESSION)).toBeNull();
      expect(localStorageMock.getItem(STORAGE_KEYS.USER)).toBeNull();
    });

    it('로그인하지 않은 상태에서 로그아웃해도 에러가 발생하지 않아야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      expect(authService.isAuthenticated()).toBe(false);

      // 로그인하지 않은 상태에서 로그아웃 - 에러 없이 처리
      await expect(authService.logout()).resolves.toBeUndefined();
    });

    it('로그아웃 후 다시 로그인할 수 있어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      await authService.login('testuser');
      await authService.logout();

      // 다시 로그인
      const user = await authService.login('testuser');

      expect(authService.isAuthenticated()).toBe(true);
      expect(user.username).toBe('testuser');
    });
  });

  describe('세션 관리', () => {
    it('getCurrentSession으로 현재 세션을 가져올 수 있어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      // 로그인 전에는 null
      expect(authService.getCurrentSession()).toBeNull();

      await authService.login('testuser');

      const session = authService.getCurrentSession();
      expect(session).toBeDefined();
      expect(session?.userId).toBeTruthy();
      expect(session?.createdAt).toBeInstanceOf(Date);
      expect(session?.expiresAt).toBeInstanceOf(Date);
    });

    it('validateSession으로 세션 유효성을 검사할 수 있어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      // 로그인 전에는 false
      expect(authService.validateSession()).toBe(false);

      await authService.login('testuser');

      // 로그인 후에는 true
      expect(authService.validateSession()).toBe(true);
    });

    it('refreshSession으로 세션을 갱신할 수 있어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      await authService.login('testuser');
      const originalSession = authService.getCurrentSession();
      const originalExpiry = originalSession?.expiresAt.getTime();

      // 약간의 시간 경과
      await new Promise(resolve => setTimeout(resolve, 10));

      // 세션 갱신
      const refreshed = authService.refreshSession();

      expect(refreshed).toBe(true);
      const newSession = authService.getCurrentSession();
      expect(newSession?.expiresAt.getTime()).toBeGreaterThan(originalExpiry!);
    });

    it('로그인하지 않은 상태에서 refreshSession은 false를 반환해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      expect(authService.refreshSession()).toBe(false);
    });

    it('getSessionRemainingTime으로 남은 세션 시간을 확인할 수 있어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const authService = new AuthService();

      // 로그인 전에는 0
      expect(authService.getSessionRemainingTime()).toBe(0);

      await authService.login('testuser');

      // 로그인 후에는 양수 (약 24시간 - 약간의 처리 시간)
      const remaining = authService.getSessionRemainingTime();
      expect(remaining).toBeGreaterThan(0);
      expect(remaining).toBeLessThanOrEqual(24 * 60 * 60 * 1000); // 24시간 이하
    });
  });

  describe('세션 복원', () => {
    it('유효한 세션이 있으면 AuthService 생성 시 자동으로 복원해야 함', async () => {
      const { AuthService, STORAGE_KEYS } = await import('../../src/auth/authService');

      // 유효한 세션 데이터 설정
      const now = new Date();
      const user = {
        id: 'user-123',
        username: 'saveduser',
        createdAt: now.toISOString(),
        lastLoginAt: now.toISOString(),
      };
      const session = {
        userId: 'user-123',
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      };
      const users = [user];

      localStorageMock.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      localStorageMock.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
      localStorageMock.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

      // 새 AuthService 인스턴스 생성 - 세션 복원 확인
      const authService = new AuthService();

      expect(authService.isAuthenticated()).toBe(true);
      const currentUser = authService.getCurrentUser();
      expect(currentUser?.username).toBe('saveduser');
    });

    it('만료된 세션은 복원되지 않아야 함', async () => {
      const { AuthService, STORAGE_KEYS } = await import('../../src/auth/authService');

      // 만료된 세션 데이터 설정
      const now = new Date();
      const user = {
        id: 'user-123',
        username: 'expireduser',
        createdAt: now.toISOString(),
        lastLoginAt: now.toISOString(),
      };
      const session = {
        userId: 'user-123',
        createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), // 만료됨
      };

      localStorageMock.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      localStorageMock.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));

      const authService = new AuthService();

      expect(authService.isAuthenticated()).toBe(false);
      expect(authService.getCurrentUser()).toBeNull();
    });
  });
});
