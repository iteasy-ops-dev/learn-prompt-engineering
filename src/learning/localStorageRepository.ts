/**
 * localStorage 기반 학습 기록 Repository
 * @spec specs/03-crud.md
 *
 * localStorage를 사용한 영구 저장소 구현
 * 브라우저 환경에서 최대 ~5MB 저장 가능
 */

import {
  LearningRecord,
  QueryOptions,
  CreateLearningRecordInput,
  UpdateLearningRecordInput,
  LearningCategory,
  createLearningRecordId,
  isValidRating,
} from './types';
import { LearningRecordRepository } from './repository';

/**
 * localStorage 인터페이스 (테스트용 모킹 지원)
 */
export interface StorageInterface {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

/**
 * localStorage 저장 키
 */
const STORAGE_KEY = 'learning_records';

/**
 * 저장된 레코드 형식 (Date는 ISO 문자열로 저장)
 */
interface StoredRecord {
  id: string;
  userId: string;
  prompt: string;
  response: string;
  model: string;
  category: string;
  tags: string[];
  lessonId?: string;
  rating?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 저장된 레코드를 LearningRecord로 변환
 */
function deserializeRecord(stored: StoredRecord): LearningRecord {
  return {
    id: stored.id,
    userId: stored.userId,
    prompt: stored.prompt,
    response: stored.response,
    model: stored.model,
    category: stored.category as LearningCategory,
    tags: [...stored.tags],
    lessonId: stored.lessonId,
    rating: stored.rating,
    notes: stored.notes,
    createdAt: new Date(stored.createdAt),
    updatedAt: new Date(stored.updatedAt),
  };
}

/**
 * LearningRecord를 저장 형식으로 변환
 */
function serializeRecord(record: LearningRecord): StoredRecord {
  return {
    id: record.id,
    userId: record.userId,
    prompt: record.prompt,
    response: record.response,
    model: record.model,
    category: record.category,
    tags: [...record.tags],
    lessonId: record.lessonId,
    rating: record.rating,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

/**
 * 입력 데이터 유효성 검사
 */
function validateCreateInput(input: CreateLearningRecordInput): void {
  if (!input.userId || input.userId.trim() === '') {
    throw new Error('User ID cannot be empty');
  }

  if (!input.prompt || input.prompt.trim() === '') {
    throw new Error('Prompt cannot be empty');
  }

  if (input.rating !== undefined && !isValidRating(input.rating)) {
    throw new Error('Rating must be between 1 and 5');
  }
}

/**
 * localStorage 기반 학습 기록 저장소 생성
 * @param storage localStorage 인터페이스 (기본값: window.localStorage)
 * @returns LearningRecordRepository 인스턴스
 */
export function createLocalStorageRepository(
  storage: StorageInterface = typeof window !== 'undefined'
    ? window.localStorage
    : ({
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {},
      } as StorageInterface)
): LearningRecordRepository {
  // 내부 메모리 캐시 (성능 최적화)
  let cache: Map<string, LearningRecord> = new Map();
  let isInitialized = false;

  /**
   * 저장소에서 데이터 로드
   */
  function loadFromStorage(): void {
    if (isInitialized) return;

    try {
      const data = storage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data) as Record<string, StoredRecord>;
        cache = new Map(
          Object.entries(parsed).map(([id, stored]) => [
            id,
            deserializeRecord(stored),
          ])
        );
      }
    } catch {
      // JSON 파싱 실패 시 빈 캐시로 시작
      cache = new Map();
    }
    isInitialized = true;
  }

  /**
   * 데이터를 저장소에 저장
   */
  function saveToStorage(): void {
    const data: Record<string, StoredRecord> = {};
    cache.forEach((record, id) => {
      data[id] = serializeRecord(record);
    });
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  return {
    async create(input: CreateLearningRecordInput): Promise<LearningRecord> {
      loadFromStorage();
      validateCreateInput(input);

      const now = new Date();
      const record: LearningRecord = {
        id: createLearningRecordId(),
        userId: input.userId,
        prompt: input.prompt,
        response: input.response,
        model: input.model,
        category: input.category,
        tags: [...input.tags],
        lessonId: input.lessonId,
        rating: input.rating,
        notes: input.notes,
        createdAt: now,
        updatedAt: now,
      };

      cache.set(record.id, record);
      saveToStorage();

      return { ...record };
    },

    async findById(id: string): Promise<LearningRecord | null> {
      loadFromStorage();
      const record = cache.get(id);
      return record ? { ...record, tags: [...record.tags] } : null;
    },

    async findByUserId(
      userId: string,
      options?: QueryOptions
    ): Promise<LearningRecord[]> {
      loadFromStorage();

      // 사용자별 필터링
      let records = Array.from(cache.values()).filter(
        (r) => r.userId === userId
      );

      // 카테고리 필터
      if (options?.category) {
        records = records.filter((r) => r.category === options.category);
      }

      // 태그 필터 (모든 태그 포함)
      if (options?.tags && options.tags.length > 0) {
        records = records.filter((r) =>
          options.tags!.every((tag) => r.tags.includes(tag))
        );
      }

      // 날짜 범위 필터
      if (options?.startDate) {
        records = records.filter((r) => r.createdAt >= options.startDate!);
      }
      if (options?.endDate) {
        records = records.filter((r) => r.createdAt <= options.endDate!);
      }

      // 정렬
      const sortBy = options?.sortBy ?? 'createdAt';
      const sortOrder = options?.sortOrder ?? 'desc';

      records.sort((a, b) => {
        let aVal: number;
        let bVal: number;

        if (sortBy === 'rating') {
          aVal = a.rating ?? 0;
          bVal = b.rating ?? 0;
        } else {
          aVal = a[sortBy].getTime();
          bVal = b[sortBy].getTime();
        }

        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      });

      // 페이지네이션
      const offset = options?.offset ?? 0;
      const limit = options?.limit ?? records.length;

      return records
        .slice(offset, offset + limit)
        .map((r) => ({ ...r, tags: [...r.tags] }));
    },

    async search(userId: string, query: string): Promise<LearningRecord[]> {
      loadFromStorage();
      const lowerQuery = query.toLowerCase();

      return Array.from(cache.values())
        .filter(
          (r) =>
            r.userId === userId &&
            (r.prompt.toLowerCase().includes(lowerQuery) ||
              r.response.toLowerCase().includes(lowerQuery) ||
              r.notes?.toLowerCase().includes(lowerQuery))
        )
        .map((r) => ({ ...r, tags: [...r.tags] }));
    },

    async count(userId: string): Promise<number> {
      loadFromStorage();
      return Array.from(cache.values()).filter((r) => r.userId === userId)
        .length;
    },

    async update(
      id: string,
      updates: UpdateLearningRecordInput
    ): Promise<LearningRecord> {
      loadFromStorage();
      const existing = cache.get(id);
      if (!existing) {
        throw new Error(`Record not found: ${id}`);
      }

      // rating 유효성 검사
      if (updates.rating !== undefined && !isValidRating(updates.rating)) {
        throw new Error('Rating must be between 1 and 5');
      }

      const updated: LearningRecord = {
        ...existing,
        ...updates,
        id: existing.id,
        userId: existing.userId,
        createdAt: existing.createdAt,
        updatedAt: new Date(),
        tags: updates.tags ? [...updates.tags] : [...existing.tags],
      };

      cache.set(id, updated);
      saveToStorage();

      return { ...updated, tags: [...updated.tags] };
    },

    async delete(id: string): Promise<void> {
      loadFromStorage();
      if (!cache.has(id)) {
        throw new Error(`Record not found: ${id}`);
      }
      cache.delete(id);
      saveToStorage();
    },

    async deleteMany(ids: string[]): Promise<void> {
      loadFromStorage();
      for (const id of ids) {
        cache.delete(id);
      }
      saveToStorage();
    },
  };
}

// Re-export for convenience
export type { LearningRecordRepository };
