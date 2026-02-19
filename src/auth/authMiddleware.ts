/**
 * 인증 미들웨어
 * 인증이 필요한 기능에 대한 접근을 제어하는 미들웨어 함수들
 * @spec specs/01-auth.md
 */

import type { User, Session } from './types';
import type { AuthService } from './authService';

/**
 * 인증 결과 인터페이스
 */
export interface AuthResult {
  /** 인증 성공 여부 */
  authenticated: boolean;
  /** 인증된 사용자 (없으면 null) */
  user: User | null;
  /** 에러 메시지 (인증 실패 시) */
  error?: string;
}

/**
 * 보호된 핸들러 결과 인터페이스
 */
export interface ProtectedResult<T> {
  /** 실행 성공 여부 */
  success: boolean;
  /** 핸들러 반환 데이터 */
  data?: T;
  /** 에러 메시지 */
  error?: string;
}

/**
 * 인증 상태 변경 콜백
 */
export interface AuthStateChangeCallback {
  (state: { authenticated: boolean; user: User | null }): void;
}

/**
 * 인증 컨텍스트 인터페이스
 * 현재 인증 상태에 대한 모든 정보 제공
 */
export interface AuthContext {
  /** 인증 여부 */
  isAuthenticated: boolean;
  /** 현재 사용자 */
  user: User | null;
  /** 현재 세션 */
  session: Session | null;
  /** 세션 남은 시간 (밀리초) */
  sessionRemainingMs: number;
}

/**
 * 인증 상태 옵저버 인터페이스
 */
export interface AuthObserver {
  /** 상태 변경 구독 */
  subscribe(callback: AuthStateChangeCallback): () => void;
  /** 구독자들에게 상태 변경 알림 */
  notify(): void;
}

/**
 * 인증 필요 미들웨어
 * 현재 사용자의 인증 상태를 확인하고 결과를 반환
 *
 * @param authService 인증 서비스 인스턴스
 * @returns 인증 결과
 *
 * @example
 * ```typescript
 * const result = requireAuth(authService);
 * if (result.authenticated) {
 *   console.log(`환영합니다, ${result.user.username}!`);
 * } else {
 *   console.log(result.error);
 * }
 * ```
 */
export function requireAuth(authService: AuthService): AuthResult {
  // 인증 상태 확인 (< 50ms 요구사항)
  if (!authService.isAuthenticated()) {
    return {
      authenticated: false,
      user: null,
      error: '로그인이 필요합니다',
    };
  }

  // 세션 유효성 검사
  if (!authService.validateSession()) {
    return {
      authenticated: false,
      user: null,
      error: '로그인이 필요합니다',
    };
  }

  const user = authService.getCurrentUser();

  return {
    authenticated: true,
    user,
  };
}

/**
 * 인증 래퍼 함수 (동기)
 * 핸들러를 인증으로 보호하는 고차 함수
 *
 * @param authService 인증 서비스 인스턴스
 * @param handler 보호할 핸들러 함수
 * @returns 보호된 핸들러 함수
 *
 * @example
 * ```typescript
 * const protectedGetProfile = withAuth(authService, (user) => {
 *   return { name: user.username };
 * });
 *
 * const result = protectedGetProfile();
 * if (result.success) {
 *   console.log(result.data);
 * }
 * ```
 */
export function withAuth<T>(
  authService: AuthService,
  handler: (user: User) => T
): () => ProtectedResult<T> {
  return (): ProtectedResult<T> => {
    const authResult = requireAuth(authService);

    if (!authResult.authenticated || !authResult.user) {
      return {
        success: false,
        error: authResult.error,
      };
    }

    try {
      const data = handler(authResult.user);
      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다',
      };
    }
  };
}

/**
 * 인증 래퍼 함수 (비동기)
 * 비동기 핸들러를 인증으로 보호하는 고차 함수
 *
 * @param authService 인증 서비스 인스턴스
 * @param handler 보호할 비동기 핸들러 함수
 * @returns 보호된 비동기 핸들러 함수
 *
 * @example
 * ```typescript
 * const protectedFetchData = withAuthAsync(authService, async (user) => {
 *   const data = await fetchUserData(user.id);
 *   return data;
 * });
 *
 * const result = await protectedFetchData();
 * if (result.success) {
 *   console.log(result.data);
 * }
 * ```
 */
export function withAuthAsync<T>(
  authService: AuthService,
  handler: (user: User) => Promise<T>
): () => Promise<ProtectedResult<T>> {
  return async (): Promise<ProtectedResult<T>> => {
    const authResult = requireAuth(authService);

    if (!authResult.authenticated || !authResult.user) {
      return {
        success: false,
        error: authResult.error,
      };
    }

    try {
      const data = await handler(authResult.user);
      return {
        success: true,
        data,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다',
      };
    }
  };
}

/**
 * 인증 상태 옵저버 생성
 * 인증 상태 변경을 구독하고 알림을 받을 수 있는 옵저버 패턴 구현
 *
 * @param authService 인증 서비스 인스턴스
 * @returns 인증 상태 옵저버
 *
 * @example
 * ```typescript
 * const observer = createAuthObserver(authService);
 *
 * const unsubscribe = observer.subscribe((state) => {
 *   if (state.authenticated) {
 *     console.log(`${state.user.username}님이 로그인했습니다`);
 *   } else {
 *     console.log('로그아웃되었습니다');
 *   }
 * });
 *
 * // 로그인/로그아웃 후 알림
 * observer.notify();
 *
 * // 구독 해제
 * unsubscribe();
 * ```
 */
export function createAuthObserver(authService: AuthService): AuthObserver {
  const subscribers: Set<AuthStateChangeCallback> = new Set();

  return {
    subscribe(callback: AuthStateChangeCallback): () => void {
      subscribers.add(callback);
      return () => {
        subscribers.delete(callback);
      };
    },

    notify(): void {
      const state = {
        authenticated: authService.isAuthenticated(),
        user: authService.getCurrentUser(),
      };

      subscribers.forEach((callback) => {
        callback(state);
      });
    },
  };
}

/**
 * 현재 인증 컨텍스트 조회
 * 인증 상태에 대한 모든 정보를 한 번에 조회
 *
 * @param authService 인증 서비스 인스턴스
 * @returns 인증 컨텍스트
 *
 * @example
 * ```typescript
 * const context = getAuthContext(authService);
 *
 * if (context.isAuthenticated) {
 *   console.log(`안녕하세요, ${context.user.username}님`);
 *   console.log(`세션 남은 시간: ${Math.floor(context.sessionRemainingMs / 1000 / 60)}분`);
 * }
 * ```
 */
export function getAuthContext(authService: AuthService): AuthContext {
  return {
    isAuthenticated: authService.isAuthenticated(),
    user: authService.getCurrentUser(),
    session: authService.getCurrentSession(),
    sessionRemainingMs: authService.getSessionRemainingTime(),
  };
}
