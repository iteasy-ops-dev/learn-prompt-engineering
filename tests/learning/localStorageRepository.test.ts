/**
 * localStorage 기반 학습 기록 Repository 테스트
 * @spec specs/03-crud.md
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  LearningRecordRepository,
  createLocalStorageRepository,
} from '../../src/learning/localStorageRepository';
import {
  LearningCategory,
  CreateLearningRecordInput,
} from '../../src/learning/types';

// localStorage 모킹
const createMockLocalStorage = () => {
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
};

describe('LocalStorageRepository', () => {
  let repository: LearningRecordRepository;
  let mockStorage: ReturnType<typeof createMockLocalStorage>;

  beforeEach(() => {
    mockStorage = createMockLocalStorage();
    repository = createLocalStorageRepository(mockStorage);
  });

  describe('저장소 초기화', () => {
    it('빈 저장소로 시작한다', async () => {
      // When
      const count = await repository.count('user-123');

      // Then
      expect(count).toBe(0);
    });

    it('저장소에 기존 데이터가 있으면 로드한다', async () => {
      // Given
      const existingData = {
        'lr-test-1': {
          id: 'lr-test-1',
          userId: 'user-123',
          prompt: '기존 프롬프트',
          response: '기존 응답',
          model: 'llama2',
          category: 'basic',
          tags: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      mockStorage.getItem.mockReturnValueOnce(JSON.stringify(existingData));
      const newRepository = createLocalStorageRepository(mockStorage);

      // When
      const count = await newRepository.count('user-123');

      // Then
      expect(count).toBe(1);
    });
  });

  describe('create', () => {
    it('새 학습 기록을 생성하고 localStorage에 저장한다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트 프롬프트',
        response: '테스트 응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['test'],
      };

      // When
      const result = await repository.create(input);

      // Then
      expect(result.id).toMatch(/^lr-/);
      expect(result.userId).toBe(input.userId);
      expect(result.prompt).toBe(input.prompt);
      expect(mockStorage.setItem).toHaveBeenCalled();
    });

    it('생성된 기록이 영구 저장소에 반영된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트 프롬프트',
        response: '테스트 응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };

      // When
      await repository.create(input);

      // Then
      const setItemCall = mockStorage.setItem.mock.calls[0];
      const storedData = JSON.parse(setItemCall[1]);
      expect(Object.keys(storedData).length).toBe(1);
    });

    it('여러 기록을 생성하면 모두 저장소에 저장된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };

      // When
      await repository.create(input);
      await repository.create(input);
      await repository.create(input);

      // Then
      const lastSetItemCall = mockStorage.setItem.mock.calls.at(-1);
      const storedData = JSON.parse(lastSetItemCall![1]);
      expect(Object.keys(storedData).length).toBe(3);
    });
  });

  describe('findById', () => {
    it('저장된 기록을 ID로 조회할 수 있다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트 프롬프트',
        response: '테스트 응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['test'],
      };
      const created = await repository.create(input);

      // When
      const result = await repository.findById(created.id);

      // Then
      expect(result).not.toBeNull();
      expect(result!.id).toBe(created.id);
      expect(result!.prompt).toBe(input.prompt);
    });

    it('존재하지 않는 ID로 조회하면 null을 반환한다', async () => {
      // When
      const result = await repository.findById('non-existent-id');

      // Then
      expect(result).toBeNull();
    });

    it('Date 객체가 올바르게 역직렬화된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };
      const created = await repository.create(input);

      // When
      const result = await repository.findById(created.id);

      // Then
      expect(result!.createdAt).toBeInstanceOf(Date);
      expect(result!.updatedAt).toBeInstanceOf(Date);
    });
  });

  describe('findByUserId', () => {
    it('사용자별 기록을 조회할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '프롬프트 1',
        response: '응답 1',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId,
        prompt: '프롬프트 2',
        response: '응답 2',
        model: 'llama2',
        category: LearningCategory.COT,
        tags: [],
      });
      await repository.create({
        userId: 'other-user',
        prompt: '다른 사용자',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.findByUserId(userId);

      // Then
      expect(result).toHaveLength(2);
      expect(result.every((r) => r.userId === userId)).toBe(true);
    });

    it('카테고리로 필터링할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '기본',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId,
        prompt: 'COT',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.COT,
        tags: [],
      });

      // When
      const result = await repository.findByUserId(userId, {
        category: LearningCategory.COT,
      });

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].category).toBe(LearningCategory.COT);
    });

    it('페이지네이션이 동작한다', async () => {
      // Given
      const userId = 'user-123';
      for (let i = 0; i < 10; i++) {
        await repository.create({
          userId,
          prompt: `프롬프트 ${i}`,
          response: '응답',
          model: 'llama2',
          category: LearningCategory.BASIC,
          tags: [],
        });
      }

      // When
      const result = await repository.findByUserId(userId, {
        limit: 3,
        offset: 2,
        sortBy: 'createdAt',
        sortOrder: 'asc',
      });

      // Then
      expect(result).toHaveLength(3);
    });
  });

  describe('search', () => {
    it('프롬프트 내용으로 검색할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '오늘 날씨가 어떤가요?',
        response: '맑습니다',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId,
        prompt: '코드 리뷰 부탁해요',
        response: '좋습니다',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.search(userId, '날씨');

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].prompt).toContain('날씨');
    });
  });

  describe('update', () => {
    it('기록을 수정하면 저장소에 반영된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };
      const created = await repository.create(input);
      mockStorage.setItem.mockClear();

      // When
      await repository.update(created.id, { notes: '새 메모', rating: 5 });

      // Then
      expect(mockStorage.setItem).toHaveBeenCalled();
      const result = await repository.findById(created.id);
      expect(result!.notes).toBe('새 메모');
      expect(result!.rating).toBe(5);
    });

    it('수정 시 updatedAt이 갱신된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };
      const created = await repository.create(input);
      const originalUpdatedAt = created.updatedAt;

      // 약간의 시간 지연
      await new Promise((resolve) => setTimeout(resolve, 10));

      // When
      const updated = await repository.update(created.id, { notes: '메모' });

      // Then
      expect(updated.updatedAt.getTime()).toBeGreaterThan(
        originalUpdatedAt.getTime()
      );
    });
  });

  describe('delete', () => {
    it('기록을 삭제하면 저장소에서 제거된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };
      const created = await repository.create(input);

      // When
      await repository.delete(created.id);

      // Then
      const result = await repository.findById(created.id);
      expect(result).toBeNull();
    });

    it('삭제 후 count가 감소한다', async () => {
      // Given
      const userId = 'user-123';
      const record = await repository.create({
        userId,
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      expect(await repository.count(userId)).toBe(1);

      // When
      await repository.delete(record.id);

      // Then
      expect(await repository.count(userId)).toBe(0);
    });
  });

  describe('deleteMany', () => {
    it('여러 기록을 한번에 삭제할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      const records = [];
      for (let i = 0; i < 3; i++) {
        const record = await repository.create({
          userId,
          prompt: `프롬프트 ${i}`,
          response: '응답',
          model: 'llama2',
          category: LearningCategory.BASIC,
          tags: [],
        });
        records.push(record);
      }

      // When
      await repository.deleteMany([records[0].id, records[1].id]);

      // Then
      expect(await repository.count(userId)).toBe(1);
      expect(await repository.findById(records[2].id)).not.toBeNull();
    });
  });

  describe('count', () => {
    it('사용자의 학습 기록 수를 반환한다', async () => {
      // Given
      const userId = 'user-123';
      for (let i = 0; i < 5; i++) {
        await repository.create({
          userId,
          prompt: `프롬프트 ${i}`,
          response: '응답',
          model: 'llama2',
          category: LearningCategory.BASIC,
          tags: [],
        });
      }

      // When
      const result = await repository.count(userId);

      // Then
      expect(result).toBe(5);
    });
  });

  describe('데이터 영속성', () => {
    it('저장된 데이터가 localStorage에 올바른 형식으로 저장된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['tag1', 'tag2'],
        rating: 4,
        notes: '메모',
      };

      // When
      const created = await repository.create(input);

      // Then
      const setItemCall = mockStorage.setItem.mock.calls.at(-1);
      expect(setItemCall![0]).toBe('learning_records');
      const storedData = JSON.parse(setItemCall![1]);
      const storedRecord = storedData[created.id];

      expect(storedRecord.id).toBe(created.id);
      expect(storedRecord.prompt).toBe(input.prompt);
      expect(storedRecord.tags).toEqual(input.tags);
      expect(storedRecord.rating).toBe(input.rating);
      // Date는 ISO 문자열로 저장됨
      expect(typeof storedRecord.createdAt).toBe('string');
    });

    it('잘못된 JSON 데이터가 있으면 빈 저장소로 시작한다', async () => {
      // Given
      mockStorage.getItem.mockReturnValueOnce('invalid json');
      const newRepository = createLocalStorageRepository(mockStorage);

      // When
      const count = await newRepository.count('user-123');

      // Then
      expect(count).toBe(0);
    });
  });
});
