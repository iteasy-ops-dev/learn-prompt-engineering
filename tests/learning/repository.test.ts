/**
 * 학습 기록 Repository 테스트
 * @spec specs/03-crud.md
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  LearningRecordRepository,
  createInMemoryRepository,
} from '../../src/learning/repository';
import {
  LearningCategory,
  CreateLearningRecordInput,
} from '../../src/learning/types';

describe('LearningRecordRepository', () => {
  let repository: LearningRecordRepository;

  beforeEach(() => {
    // 각 테스트 전에 새로운 인메모리 저장소 생성
    repository = createInMemoryRepository();
  });

  describe('create', () => {
    it('새 학습 기록을 생성하고 ID와 타임스탬프가 자동 생성된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '안녕하세요, 오늘 날씨가 어떤가요?',
        response: '오늘 서울 날씨는 맑고 기온은 15도입니다.',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['날씨', '질문'],
      };

      // When
      const result = await repository.create(input);

      // Then
      expect(result.id).toBeDefined();
      expect(result.id).toMatch(/^lr-/); // lr- 접두사 확인
      expect(result.userId).toBe(input.userId);
      expect(result.prompt).toBe(input.prompt);
      expect(result.response).toBe(input.response);
      expect(result.model).toBe(input.model);
      expect(result.category).toBe(input.category);
      expect(result.tags).toEqual(input.tags);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });

    it('선택적 필드(rating, notes, lessonId)가 포함된 기록을 생성할 수 있다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: 'Chain of Thought 예시',
        response: '단계별로 생각해보면...',
        model: 'mistral',
        category: LearningCategory.COT,
        tags: ['COT'],
        rating: 4,
        notes: '좋은 응답이었음',
        lessonId: 'lesson-7',
      };

      // When
      const result = await repository.create(input);

      // Then
      expect(result.rating).toBe(4);
      expect(result.notes).toBe('좋은 응답이었음');
      expect(result.lessonId).toBe('lesson-7');
    });

    it('생성된 기록의 createdAt과 updatedAt이 동일한 시간이다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트 프롬프트',
        response: '테스트 응답',
        model: 'llama2',
        category: LearningCategory.CUSTOM,
        tags: [],
      };

      // When
      const result = await repository.create(input);

      // Then
      expect(result.createdAt.getTime()).toBe(result.updatedAt.getTime());
    });

    it('여러 기록을 생성하면 각각 고유한 ID를 가진다', async () => {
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
      const record1 = await repository.create(input);
      const record2 = await repository.create(input);
      const record3 = await repository.create(input);

      // Then
      expect(record1.id).not.toBe(record2.id);
      expect(record2.id).not.toBe(record3.id);
      expect(record1.id).not.toBe(record3.id);
    });

    it('빈 태그 배열로 기록을 생성할 수 있다', async () => {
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
      const result = await repository.create(input);

      // Then
      expect(result.tags).toEqual([]);
    });

    it('잘못된 rating(범위 벗어남)으로 생성 시 에러가 발생한다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        rating: 6, // 1-5 범위 초과
      };

      // When & Then
      await expect(repository.create(input)).rejects.toThrow(
        'Rating must be between 1 and 5'
      );
    });

    it('rating이 0인 경우 에러가 발생한다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        rating: 0,
      };

      // When & Then
      await expect(repository.create(input)).rejects.toThrow(
        'Rating must be between 1 and 5'
      );
    });

    it('빈 prompt로 생성 시 에러가 발생한다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '', // 빈 문자열
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };

      // When & Then
      await expect(repository.create(input)).rejects.toThrow(
        'Prompt cannot be empty'
      );
    });

    it('빈 userId로 생성 시 에러가 발생한다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: '', // 빈 문자열
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };

      // When & Then
      await expect(repository.create(input)).rejects.toThrow(
        'User ID cannot be empty'
      );
    });
  });
});
