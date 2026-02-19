/**
 * AuthMiddleware 테스트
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

describe('AuthMiddleware', () => {
  beforeEach(() => {
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('requireAuth', () => {
    it('인증된 사용자는 접근이 허용되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { requireAuth, AuthResult } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      await authService.login('testuser');

      const result = requireAuth(authService);

      expect(result.authenticated).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user?.username).toBe('testuser');
      expect(result.error).toBeUndefined();
    });

    it('인증되지 않은 사용자는 접근이 거부되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { requireAuth } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();

      const result = requireAuth(authService);

      expect(result.authenticated).toBe(false);
      expect(result.user).toBeNull();
      expect(result.error).toBe('로그인이 필요합니다');
    });

    it('세션이 만료된 사용자는 접근이 거부되어야 함', async () => {
      const { AuthService, STORAGE_KEYS } = await import('../../src/auth/authService');
      const { requireAuth } = await import('../../src/auth/authMiddleware');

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
      const result = requireAuth(authService);

      expect(result.authenticated).toBe(false);
      expect(result.user).toBeNull();
      expect(result.error).toBe('로그인이 필요합니다');
    });

    it('인증 확인은 50ms 이내에 완료되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { requireAuth } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      await authService.login('testuser');

      const start = performance.now();
      requireAuth(authService);
      const duration = performance.now() - start;

      expect(duration).toBeLessThan(50);
    });
  });

  describe('withAuth', () => {
    it('인증된 사용자의 요청은 핸들러를 실행해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { withAuth } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      await authService.login('testuser');

      const handler = vi.fn().mockReturnValue('success');
      const protectedHandler = withAuth(authService, handler);

      const result = protectedHandler();

      expect(handler).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.data).toBe('success');
    });

    it('인증되지 않은 사용자의 요청은 핸들러를 실행하지 않아야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { withAuth } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();

      const handler = vi.fn().mockReturnValue('success');
      const protectedHandler = withAuth(authService, handler);

      const result = protectedHandler();

      expect(handler).not.toHaveBeenCalled();
      expect(result.success).toBe(false);
      expect(result.error).toBe('로그인이 필요합니다');
    });

    it('핸들러에 사용자 정보가 전달되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { withAuth } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      const loggedInUser = await authService.login('testuser');

      const handler = vi.fn((user) => `Hello, ${user.username}`);
      const protectedHandler = withAuth(authService, handler);

      const result = protectedHandler();

      expect(handler).toHaveBeenCalledWith(expect.objectContaining({
        id: loggedInUser.id,
        username: 'testuser',
      }));
      expect(result.data).toBe('Hello, testuser');
    });

    it('비동기 핸들러도 지원해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { withAuthAsync } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      await authService.login('testuser');

      const asyncHandler = vi.fn().mockResolvedValue('async success');
      const protectedHandler = withAuthAsync(authService, asyncHandler);

      const result = await protectedHandler();

      expect(asyncHandler).toHaveBeenCalled();
      expect(result.success).toBe(true);
      expect(result.data).toBe('async success');
    });
  });

  describe('onAuthStateChange', () => {
    it('로그인 시 콜백이 호출되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { createAuthObserver } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      const observer = createAuthObserver(authService);
      const callback = vi.fn();

      observer.subscribe(callback);
      await authService.login('testuser');
      observer.notify();

      expect(callback).toHaveBeenCalledWith({
        authenticated: true,
        user: expect.objectContaining({ username: 'testuser' }),
      });
    });

    it('로그아웃 시 콜백이 호출되어야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { createAuthObserver } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      await authService.login('testuser');

      const observer = createAuthObserver(authService);
      const callback = vi.fn();

      observer.subscribe(callback);
      await authService.logout();
      observer.notify();

      expect(callback).toHaveBeenCalledWith({
        authenticated: false,
        user: null,
      });
    });

    it('구독 해제 시 콜백이 호출되지 않아야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { createAuthObserver } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      const observer = createAuthObserver(authService);
      const callback = vi.fn();

      const unsubscribe = observer.subscribe(callback);
      unsubscribe();

      await authService.login('testuser');
      observer.notify();

      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('getAuthContext', () => {
    it('현재 인증 컨텍스트를 반환해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { getAuthContext } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();
      await authService.login('testuser');

      const context = getAuthContext(authService);

      expect(context.isAuthenticated).toBe(true);
      expect(context.user?.username).toBe('testuser');
      expect(context.session).toBeDefined();
      expect(context.sessionRemainingMs).toBeGreaterThan(0);
    });

    it('로그인하지 않은 상태의 컨텍스트를 반환해야 함', async () => {
      const { AuthService } = await import('../../src/auth/authService');
      const { getAuthContext } = await import('../../src/auth/authMiddleware');

      const authService = new AuthService();

      const context = getAuthContext(authService);

      expect(context.isAuthenticated).toBe(false);
      expect(context.user).toBeNull();
      expect(context.session).toBeNull();
      expect(context.sessionRemainingMs).toBe(0);
    });
  });
});
