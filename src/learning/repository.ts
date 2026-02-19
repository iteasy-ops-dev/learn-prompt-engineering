/**
 * 학습 기록 Repository
 * @spec specs/03-crud.md
 */

import {
  LearningRecord,
  QueryOptions,
  CreateLearningRecordInput,
  UpdateLearningRecordInput,
  createLearningRecordId,
  isValidRating,
} from './types';

/**
 * 학습 기록 저장소 인터페이스
 * CRUD 작업을 위한 추상화 계층
 */
export interface LearningRecordRepository {
  /**
   * 새 학습 기록 생성
   * @param input 생성할 기록 데이터 (id, createdAt, updatedAt 자동 생성)
   * @returns 생성된 학습 기록
   * @throws Error 유효성 검사 실패 시
   */
  create(input: CreateLearningRecordInput): Promise<LearningRecord>;

  /**
   * ID로 학습 기록 조회
   * @param id 조회할 기록 ID
   * @returns 학습 기록 또는 null
   */
  findById(id: string): Promise<LearningRecord | null>;

  /**
   * 사용자별 학습 기록 목록 조회
   * @param userId 사용자 ID
   * @param options 쿼리 옵션 (필터링, 정렬, 페이지네이션)
   * @returns 학습 기록 배열
   */
  findByUserId(
    userId: string,
    options?: QueryOptions
  ): Promise<LearningRecord[]>;

  /**
   * 프롬프트 내용 기반 검색
   * @param userId 사용자 ID
   * @param query 검색어
   * @returns 매칭되는 학습 기록 배열
   */
  search(userId: string, query: string): Promise<LearningRecord[]>;

  /**
   * 사용자의 학습 기록 수 조회
   * @param userId 사용자 ID
   * @returns 기록 수
   */
  count(userId: string): Promise<number>;

  /**
   * 학습 기록 수정
   * @param id 수정할 기록 ID
   * @param updates 수정할 필드
   * @returns 수정된 학습 기록
   * @throws Error 기록을 찾을 수 없을 때
   */
  update(id: string, updates: UpdateLearningRecordInput): Promise<LearningRecord>;

  /**
   * 학습 기록 삭제
   * @param id 삭제할 기록 ID
   * @throws Error 기록을 찾을 수 없을 때
   */
  delete(id: string): Promise<void>;

  /**
   * 여러 학습 기록 일괄 삭제
   * @param ids 삭제할 기록 ID 배열
   */
  deleteMany(ids: string[]): Promise<void>;
}

/**
 * 입력 데이터 유효성 검사
 * @param input 검사할 데이터
 * @throws Error 유효성 검사 실패 시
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
 * 인메모리 학습 기록 저장소 생성
 * 테스트 및 개발 환경용
 * @returns LearningRecordRepository 인스턴스
 */
export function createInMemoryRepository(): LearningRecordRepository {
  // 내부 저장소 (Map 사용)
  const store = new Map<string, LearningRecord>();

  return {
    async create(input: CreateLearningRecordInput): Promise<LearningRecord> {
      // 유효성 검사
      validateCreateInput(input);

      const now = new Date();
      const record: LearningRecord = {
        id: createLearningRecordId(),
        userId: input.userId,
        prompt: input.prompt,
        response: input.response,
        model: input.model,
        category: input.category,
        tags: [...input.tags], // 배열 복사
        lessonId: input.lessonId,
        rating: input.rating,
        notes: input.notes,
        createdAt: now,
        updatedAt: now,
      };

      store.set(record.id, record);
      return { ...record }; // 복사본 반환
    },

    async findById(id: string): Promise<LearningRecord | null> {
      const record = store.get(id);
      return record ? { ...record } : null;
    },

    async findByUserId(
      userId: string,
      options?: QueryOptions
    ): Promise<LearningRecord[]> {
      // 사용자별 필터링
      let records = Array.from(store.values()).filter(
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

      return records.slice(offset, offset + limit).map((r) => ({ ...r }));
    },

    async search(userId: string, query: string): Promise<LearningRecord[]> {
      const lowerQuery = query.toLowerCase();

      return Array.from(store.values())
        .filter(
          (r) =>
            r.userId === userId &&
            (r.prompt.toLowerCase().includes(lowerQuery) ||
              r.response.toLowerCase().includes(lowerQuery) ||
              r.notes?.toLowerCase().includes(lowerQuery))
        )
        .map((r) => ({ ...r }));
    },

    async count(userId: string): Promise<number> {
      return Array.from(store.values()).filter((r) => r.userId === userId)
        .length;
    },

    async update(
      id: string,
      updates: UpdateLearningRecordInput
    ): Promise<LearningRecord> {
      const existing = store.get(id);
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
        id: existing.id, // ID 변경 불가
        userId: existing.userId, // userId 변경 불가
        createdAt: existing.createdAt, // createdAt 변경 불가
        updatedAt: new Date(), // updatedAt 자동 갱신
      };

      store.set(id, updated);
      return { ...updated };
    },

    async delete(id: string): Promise<void> {
      if (!store.has(id)) {
        throw new Error(`Record not found: ${id}`);
      }
      store.delete(id);
    },

    async deleteMany(ids: string[]): Promise<void> {
      for (const id of ids) {
        store.delete(id); // 존재하지 않는 ID는 무시
      }
    },
  };
}
