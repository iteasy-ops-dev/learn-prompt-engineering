/**
 * 안전한 스토리지 추상화 모듈
 * localStorage 사용 불가 시 인메모리 폴백 제공
 */

/**
 * 스토리지 인터페이스
 * progressService의 StorageInterface와 동일한 계약
 */
export interface StorageInterface {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

/**
 * 인메모리 스토리지 구현
 * private/incognito 모드에서 localStorage 대체용
 */
function createInMemoryStorage(): StorageInterface {
  const store = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    clear(): void {
      store.clear();
    },
  };
}

/**
 * localStorage 래퍼 생성
 */
function createLocalStorageWrapper(): StorageInterface {
  return {
    getItem(key: string): string | null {
      return localStorage.getItem(key);
    },
    setItem(key: string, value: string): void {
      localStorage.setItem(key, value);
    },
    removeItem(key: string): void {
      localStorage.removeItem(key);
    },
    clear(): void {
      localStorage.clear();
    },
  };
}

/**
 * localStorage 사용 가능 여부 확인
 */
function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__storage_test__';
    localStorage.setItem(testKey, 'test');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * 안전한 스토리지 인스턴스 생성
 * localStorage 사용 가능 시 localStorage, 불가 시 인메모리 폴백
 */
export function createSafeStorage(): StorageInterface {
  if (typeof localStorage !== 'undefined' && isLocalStorageAvailable()) {
    return createLocalStorageWrapper();
  }
  console.warn('[Storage] localStorage unavailable, using in-memory fallback');
  return createInMemoryStorage();
}

/**
 * 공유 스토리지 싱글톤
 */
let _sharedStorage: StorageInterface | null = null;

export function getSharedStorage(): StorageInterface {
  if (!_sharedStorage) {
    _sharedStorage = createSafeStorage();
  }
  return _sharedStorage;
}
