/**
 * User 및 Session 타입 테스트
 * @spec specs/01-auth.md
 */

import { describe, it, expect } from 'vitest';
import type { User, Session } from '../../src/auth/types';

describe('User interface', () => {
  it('should have required properties', () => {
    const user: User = {
      id: 'user-123',
      username: 'testuser',
      createdAt: new Date(),
      lastLoginAt: new Date(),
    };

    expect(user.id).toBe('user-123');
    expect(user.username).toBe('testuser');
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });

  it('should allow different id formats', () => {
    const user: User = {
      id: 'uuid-format-id-12345678',
      username: 'another_user',
      createdAt: new Date('2026-01-01'),
      lastLoginAt: new Date('2026-02-19'),
    };

    expect(user.id).toBeTruthy();
    expect(typeof user.id).toBe('string');
  });
});

describe('Session interface', () => {
  it('should have required properties', () => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24시간 후

    const session: Session = {
      userId: 'user-123',
      createdAt: now,
      expiresAt: expiresAt,
    };

    expect(session.userId).toBe('user-123');
    expect(session.createdAt).toBeInstanceOf(Date);
    expect(session.expiresAt).toBeInstanceOf(Date);
  });

  it('should have expiresAt after createdAt', () => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const session: Session = {
      userId: 'user-456',
      createdAt: now,
      expiresAt: expiresAt,
    };

    expect(session.expiresAt.getTime()).toBeGreaterThan(session.createdAt.getTime());
  });
});

describe('Type validation helpers', () => {
  it('isUser should validate User objects', async () => {
    const { isUser } = await import('../../src/auth/types');

    const validUser = {
      id: 'user-123',
      username: 'testuser',
      createdAt: new Date(),
      lastLoginAt: new Date(),
    };

    const invalidUser = {
      id: 123, // should be string
      username: 'testuser',
    };

    expect(isUser(validUser)).toBe(true);
    expect(isUser(invalidUser)).toBe(false);
    expect(isUser(null)).toBe(false);
    expect(isUser(undefined)).toBe(false);
  });

  it('isSession should validate Session objects', async () => {
    const { isSession } = await import('../../src/auth/types');

    const validSession = {
      userId: 'user-123',
      createdAt: new Date(),
      expiresAt: new Date(),
    };

    const invalidSession = {
      userId: 123, // should be string
    };

    expect(isSession(validSession)).toBe(true);
    expect(isSession(invalidSession)).toBe(false);
    expect(isSession(null)).toBe(false);
  });

  it('isSessionExpired should check session expiration', async () => {
    const { isSessionExpired } = await import('../../src/auth/types');

    const now = new Date();
    const expiredSession: Session = {
      userId: 'user-123',
      createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000), // 48시간 전
      expiresAt: new Date(now.getTime() - 24 * 60 * 60 * 1000), // 24시간 전 만료
    };

    const validSession: Session = {
      userId: 'user-456',
      createdAt: now,
      expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000), // 24시간 후 만료
    };

    expect(isSessionExpired(expiredSession)).toBe(true);
    expect(isSessionExpired(validSession)).toBe(false);
  });
});

describe('Constants', () => {
  it('SESSION_DURATION_MS should be 24 hours', async () => {
    const { SESSION_DURATION_MS } = await import('../../src/auth/types');

    const expectedMs = 24 * 60 * 60 * 1000; // 24시간 in milliseconds
    expect(SESSION_DURATION_MS).toBe(expectedMs);
  });
});
