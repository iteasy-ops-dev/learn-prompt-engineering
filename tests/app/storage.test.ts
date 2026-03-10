/**
 * storage.ts 테스트
 * 안전한 스토리지 추상화 및 폴백 검증
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSafeStorage, getSharedStorage, type StorageInterface } from '../../src/app/storage';

describe('createSafeStorage', () => {
  describe('localStorage 사용 가능 시', () => {
    let storage: StorageInterface;

    beforeEach(() => {
      // Mock localStorage
      const store: Record<string, string> = {};
      const mockStorage = {
        getItem: vi.fn((key: string) => store[key] ?? null),
        setItem: vi.fn((key: string, value: string) => { store[key] = value; }),
        removeItem: vi.fn((key: string) => { delete store[key]; }),
        clear: vi.fn(() => { Object.keys(store).forEach(k => delete store[k]); }),
        length: 0,
        key: vi.fn(),
      };
      Object.defineProperty(globalThis, 'localStorage', {
        value: mockStorage,
        writable: true,
        configurable: true,
      });
      storage = createSafeStorage();
    });

    it('아이템을 저장하고 가져올 수 있어야 함', () => {
      storage.setItem('key1', 'value1');
      expect(storage.getItem('key1')).toBe('value1');
    });

    it('존재하지 않는 키는 null을 반환해야 함', () => {
      expect(storage.getItem('nonexistent')).toBeNull();
    });

    it('아이템을 삭제할 수 있어야 함', () => {
      storage.setItem('key1', 'value1');
      storage.removeItem('key1');
      expect(storage.getItem('key1')).toBeNull();
    });

    it('모든 아이템을 삭제할 수 있어야 함', () => {
      storage.setItem('key1', 'value1');
      storage.setItem('key2', 'value2');
      storage.clear();
      expect(storage.getItem('key1')).toBeNull();
      expect(storage.getItem('key2')).toBeNull();
    });
  });

  describe('localStorage 사용 불가 시 (인메모리 폴백)', () => {
    let storage: StorageInterface;

    beforeEach(() => {
      // localStorage를 throw하도록 설정
      const throwingStorage = {
        getItem: () => { throw new Error('not available'); },
        setItem: () => { throw new Error('not available'); },
        removeItem: () => { throw new Error('not available'); },
        clear: () => { throw new Error('not available'); },
        length: 0,
        key: () => null,
      };
      Object.defineProperty(globalThis, 'localStorage', {
        value: throwingStorage,
        writable: true,
        configurable: true,
      });
      storage = createSafeStorage();
    });

    it('인메모리로 아이템을 저장하고 가져올 수 있어야 함', () => {
      storage.setItem('key1', 'value1');
      expect(storage.getItem('key1')).toBe('value1');
    });

    it('존재하지 않는 키는 null을 반환해야 함', () => {
      expect(storage.getItem('nonexistent')).toBeNull();
    });

    it('아이템을 삭제할 수 있어야 함', () => {
      storage.setItem('key1', 'value1');
      storage.removeItem('key1');
      expect(storage.getItem('key1')).toBeNull();
    });

    it('모든 아이템을 삭제할 수 있어야 함', () => {
      storage.setItem('key1', 'value1');
      storage.setItem('key2', 'value2');
      storage.clear();
      expect(storage.getItem('key1')).toBeNull();
      expect(storage.getItem('key2')).toBeNull();
    });
  });
});

describe('getSharedStorage', () => {
  it('싱글톤 인스턴스를 반환해야 함', () => {
    const storage1 = getSharedStorage();
    const storage2 = getSharedStorage();
    expect(storage1).toBe(storage2);
  });

  it('StorageInterface를 구현해야 함', () => {
    const storage = getSharedStorage();
    expect(typeof storage.getItem).toBe('function');
    expect(typeof storage.setItem).toBe('function');
    expect(typeof storage.removeItem).toBe('function');
    expect(typeof storage.clear).toBe('function');
  });
});
