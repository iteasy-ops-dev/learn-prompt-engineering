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

  describe('findById', () => {
    it('존재하는 ID로 조회하면 해당 기록을 반환한다', async () => {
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
      expect(result!.userId).toBe(input.userId);
    });

    it('존재하지 않는 ID로 조회하면 null을 반환한다', async () => {
      // When
      const result = await repository.findById('non-existent-id');

      // Then
      expect(result).toBeNull();
    });

    it('반환된 기록은 원본과 다른 참조이다 (복사본)', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['tag1'],
      };
      const created = await repository.create(input);

      // When
      const result1 = await repository.findById(created.id);
      const result2 = await repository.findById(created.id);

      // Then
      expect(result1).not.toBe(result2); // 다른 참조
      expect(result1).toEqual(result2); // 같은 내용
    });
  });

  describe('findByUserId', () => {
    it('사용자의 모든 학습 기록을 조회한다', async () => {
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
        model: 'mistral',
        category: LearningCategory.COT,
        tags: [],
      });
      // 다른 사용자 기록
      await repository.create({
        userId: 'user-456',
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

    it('기록이 없으면 빈 배열을 반환한다', async () => {
      // When
      const result = await repository.findByUserId('non-existent-user');

      // Then
      expect(result).toEqual([]);
    });

    it('카테고리로 필터링할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '기본 프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId,
        prompt: 'COT 프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.COT,
        tags: [],
      });

      // When
      const result = await repository.findByUserId(userId, {
        category: LearningCategory.BASIC,
      });

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].category).toBe(LearningCategory.BASIC);
    });

    it('태그로 필터링할 수 있다 (모든 태그 포함)', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '프롬프트 1',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['태그1', '태그2'],
      });
      await repository.create({
        userId,
        prompt: '프롬프트 2',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['태그1'],
      });

      // When
      const result = await repository.findByUserId(userId, {
        tags: ['태그1', '태그2'],
      });

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].prompt).toBe('프롬프트 1');
    });

    it('날짜 범위로 필터링할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      await repository.create({
        userId,
        prompt: '오늘 프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.findByUserId(userId, {
        startDate: yesterday,
        endDate: tomorrow,
      });

      // Then
      expect(result).toHaveLength(1);
    });

    it('기본 정렬은 createdAt 내림차순이다', async () => {
      // Given
      const userId = 'user-123';
      const record1 = await repository.create({
        userId,
        prompt: '첫 번째',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // 약간의 시간 지연
      await new Promise((resolve) => setTimeout(resolve, 10));

      const record2 = await repository.create({
        userId,
        prompt: '두 번째',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.findByUserId(userId);

      // Then - 최신순 정렬
      expect(result[0].id).toBe(record2.id);
      expect(result[1].id).toBe(record1.id);
    });

    it('createdAt 오름차순으로 정렬할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      const record1 = await repository.create({
        userId,
        prompt: '첫 번째',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      const record2 = await repository.create({
        userId,
        prompt: '두 번째',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.findByUserId(userId, {
        sortBy: 'createdAt',
        sortOrder: 'asc',
      });

      // Then - 오래된순 정렬
      expect(result[0].id).toBe(record1.id);
      expect(result[1].id).toBe(record2.id);
    });

    it('rating으로 정렬할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '별점 3',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        rating: 3,
      });
      await repository.create({
        userId,
        prompt: '별점 5',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        rating: 5,
      });
      await repository.create({
        userId,
        prompt: '별점 1',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        rating: 1,
      });

      // When
      const result = await repository.findByUserId(userId, {
        sortBy: 'rating',
        sortOrder: 'desc',
      });

      // Then
      expect(result[0].rating).toBe(5);
      expect(result[1].rating).toBe(3);
      expect(result[2].rating).toBe(1);
    });

    it('limit으로 반환 개수를 제한할 수 있다', async () => {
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
      const result = await repository.findByUserId(userId, { limit: 3 });

      // Then
      expect(result).toHaveLength(3);
    });

    it('offset으로 결과를 건너뛸 수 있다', async () => {
      // Given
      const userId = 'user-123';
      const records = [];
      for (let i = 0; i < 5; i++) {
        const record = await repository.create({
          userId,
          prompt: `프롬프트 ${i}`,
          response: '응답',
          model: 'llama2',
          category: LearningCategory.BASIC,
          tags: [],
        });
        records.push(record);
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      // When
      const result = await repository.findByUserId(userId, {
        offset: 2,
        sortBy: 'createdAt',
        sortOrder: 'asc',
      });

      // Then
      expect(result).toHaveLength(3);
      expect(result[0].prompt).toBe('프롬프트 2');
    });

    it('limit과 offset을 조합하여 페이지네이션할 수 있다', async () => {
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
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      // When - 두 번째 페이지 (페이지 크기 3)
      const result = await repository.findByUserId(userId, {
        limit: 3,
        offset: 3,
        sortBy: 'createdAt',
        sortOrder: 'asc',
      });

      // Then
      expect(result).toHaveLength(3);
      expect(result[0].prompt).toBe('프롬프트 3');
      expect(result[1].prompt).toBe('프롬프트 4');
      expect(result[2].prompt).toBe('프롬프트 5');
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
        response: '코드가 좋습니다',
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

    it('응답 내용으로 검색할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '질문',
        response: '파이썬은 프로그래밍 언어입니다',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId,
        prompt: '다른 질문',
        response: '자바스크립트도 좋아요',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.search(userId, '파이썬');

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].response).toContain('파이썬');
    });

    it('메모 내용으로 검색할 수 있다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: '프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        notes: '중요한 학습 포인트',
      });

      // When
      const result = await repository.search(userId, '중요한');

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].notes).toContain('중요한');
    });

    it('대소문자 구분 없이 검색한다', async () => {
      // Given
      const userId = 'user-123';
      await repository.create({
        userId,
        prompt: 'Hello World',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.search(userId, 'hello');

      // Then
      expect(result).toHaveLength(1);
    });

    it('다른 사용자의 기록은 검색되지 않는다', async () => {
      // Given
      await repository.create({
        userId: 'user-123',
        prompt: '내 프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId: 'user-456',
        prompt: '내 프롬프트와 같은 키워드',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.search('user-123', '프롬프트');

      // Then
      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe('user-123');
    });

    it('검색 결과가 없으면 빈 배열을 반환한다', async () => {
      // Given
      await repository.create({
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const result = await repository.search('user-123', '존재하지않는키워드');

      // Then
      expect(result).toEqual([]);
    });
  });

  describe('update', () => {
    it('기록을 수정하면 updatedAt이 갱신된다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트 프롬프트',
        response: '테스트 응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['tag1'],
      };
      const created = await repository.create(input);
      const originalUpdatedAt = created.updatedAt;

      // 약간의 시간 지연
      await new Promise((resolve) => setTimeout(resolve, 10));

      // When
      const updated = await repository.update(created.id, {
        notes: '새 메모',
      });

      // Then
      expect(updated.updatedAt.getTime()).toBeGreaterThan(
        originalUpdatedAt.getTime()
      );
      expect(updated.notes).toBe('새 메모');
    });

    it('rating을 수정할 수 있다', async () => {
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
      const updated = await repository.update(created.id, {
        rating: 5,
      });

      // Then
      expect(updated.rating).toBe(5);
    });

    it('notes를 수정할 수 있다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        notes: '원래 메모',
      };
      const created = await repository.create(input);

      // When
      const updated = await repository.update(created.id, {
        notes: '수정된 메모',
      });

      // Then
      expect(updated.notes).toBe('수정된 메모');
    });

    it('tags를 수정할 수 있다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['tag1'],
      };
      const created = await repository.create(input);

      // When
      const updated = await repository.update(created.id, {
        tags: ['tag1', 'tag2', 'tag3'],
      });

      // Then
      expect(updated.tags).toEqual(['tag1', 'tag2', 'tag3']);
    });

    it('여러 필드를 한번에 수정할 수 있다', async () => {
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
      const updated = await repository.update(created.id, {
        rating: 4,
        notes: '좋은 프롬프트',
        tags: ['학습', '중요'],
      });

      // Then
      expect(updated.rating).toBe(4);
      expect(updated.notes).toBe('좋은 프롬프트');
      expect(updated.tags).toEqual(['학습', '중요']);
    });

    it('존재하지 않는 ID를 수정하려 하면 에러가 발생한다', async () => {
      // When & Then
      await expect(
        repository.update('non-existent-id', { notes: '메모' })
      ).rejects.toThrow('Record not found');
    });

    it('잘못된 rating(범위 초과)으로 수정 시 에러가 발생한다', async () => {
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

      // When & Then
      await expect(
        repository.update(created.id, { rating: 6 })
      ).rejects.toThrow('Rating must be between 1 and 5');
    });

    it('rating을 0으로 수정 시 에러가 발생한다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '테스트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
        rating: 3,
      };
      const created = await repository.create(input);

      // When & Then
      await expect(
        repository.update(created.id, { rating: 0 })
      ).rejects.toThrow('Rating must be between 1 and 5');
    });

    it('수정해도 id, userId, createdAt은 변경되지 않는다', async () => {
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
      const updated = await repository.update(created.id, {
        notes: '새 메모',
      });

      // Then
      expect(updated.id).toBe(created.id);
      expect(updated.userId).toBe(created.userId);
      expect(updated.createdAt.getTime()).toBe(created.createdAt.getTime());
    });

    it('prompt를 수정할 수 있다', async () => {
      // Given
      const input: CreateLearningRecordInput = {
        userId: 'user-123',
        prompt: '원래 프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      };
      const created = await repository.create(input);

      // When
      const updated = await repository.update(created.id, {
        prompt: '수정된 프롬프트',
      });

      // Then
      expect(updated.prompt).toBe('수정된 프롬프트');
    });

    it('category를 수정할 수 있다', async () => {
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
      const updated = await repository.update(created.id, {
        category: LearningCategory.COT,
      });

      // Then
      expect(updated.category).toBe(LearningCategory.COT);
    });

    it('수정 후 findById로 조회하면 수정된 데이터를 반환한다', async () => {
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
      await repository.update(created.id, {
        rating: 5,
        notes: '수정된 메모',
      });

      const found = await repository.findById(created.id);

      // Then
      expect(found).not.toBeNull();
      expect(found!.rating).toBe(5);
      expect(found!.notes).toBe('수정된 메모');
    });
  });

  describe('delete', () => {
    it('존재하는 기록을 삭제한다', async () => {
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
      await repository.delete(created.id);

      // Then
      const found = await repository.findById(created.id);
      expect(found).toBeNull();
    });

    it('삭제 후 count가 감소한다', async () => {
      // Given
      const userId = 'user-123';
      const record1 = await repository.create({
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
        category: LearningCategory.BASIC,
        tags: [],
      });

      expect(await repository.count(userId)).toBe(2);

      // When
      await repository.delete(record1.id);

      // Then
      expect(await repository.count(userId)).toBe(1);
    });

    it('존재하지 않는 ID 삭제 시 에러가 발생한다', async () => {
      // When & Then
      await expect(repository.delete('non-existent-id')).rejects.toThrow(
        'Record not found'
      );
    });

    it('삭제된 기록은 findByUserId 결과에 포함되지 않는다', async () => {
      // Given
      const userId = 'user-123';
      const record1 = await repository.create({
        userId,
        prompt: '프롬프트 1',
        response: '응답 1',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      const record2 = await repository.create({
        userId,
        prompt: '프롬프트 2',
        response: '응답 2',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      await repository.delete(record1.id);
      const results = await repository.findByUserId(userId);

      // Then
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe(record2.id);
    });

    it('삭제된 기록은 search 결과에 포함되지 않는다', async () => {
      // Given
      const userId = 'user-123';
      const record = await repository.create({
        userId,
        prompt: '특별한 키워드가 있는 프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      await repository.delete(record.id);
      const results = await repository.search(userId, '특별한');

      // Then
      expect(results).toHaveLength(0);
    });
  });

  describe('deleteMany', () => {
    it('여러 기록을 한번에 삭제한다', async () => {
      // Given
      const userId = 'user-123';
      const record1 = await repository.create({
        userId,
        prompt: '프롬프트 1',
        response: '응답 1',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      const record2 = await repository.create({
        userId,
        prompt: '프롬프트 2',
        response: '응답 2',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      const record3 = await repository.create({
        userId,
        prompt: '프롬프트 3',
        response: '응답 3',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      await repository.deleteMany([record1.id, record2.id]);

      // Then
      expect(await repository.findById(record1.id)).toBeNull();
      expect(await repository.findById(record2.id)).toBeNull();
      expect(await repository.findById(record3.id)).not.toBeNull();
    });

    it('빈 배열로 deleteMany를 호출해도 에러가 발생하지 않는다', async () => {
      // When & Then
      await expect(repository.deleteMany([])).resolves.not.toThrow();
    });

    it('존재하지 않는 ID가 포함되어 있어도 에러 없이 진행된다', async () => {
      // Given
      const record = await repository.create({
        userId: 'user-123',
        prompt: '프롬프트',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When - 존재하는 ID와 존재하지 않는 ID를 함께 전달
      await repository.deleteMany([record.id, 'non-existent-id']);

      // Then
      expect(await repository.findById(record.id)).toBeNull();
    });

    it('deleteMany 후 count가 올바르게 감소한다', async () => {
      // Given
      const userId = 'user-123';
      const records = [];
      for (let i = 0; i < 5; i++) {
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

      expect(await repository.count(userId)).toBe(5);

      // When
      await repository.deleteMany([records[0].id, records[2].id, records[4].id]);

      // Then
      expect(await repository.count(userId)).toBe(2);
    });

    it('모든 기록을 삭제할 수 있다', async () => {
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
      await repository.deleteMany(records.map((r) => r.id));

      // Then
      expect(await repository.count(userId)).toBe(0);
      expect(await repository.findByUserId(userId)).toEqual([]);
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

    it('기록이 없으면 0을 반환한다', async () => {
      // When
      const result = await repository.count('non-existent-user');

      // Then
      expect(result).toBe(0);
    });

    it('다른 사용자의 기록은 카운트하지 않는다', async () => {
      // Given
      await repository.create({
        userId: 'user-123',
        prompt: '프롬프트 1',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });
      await repository.create({
        userId: 'user-456',
        prompt: '프롬프트 2',
        response: '응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: [],
      });

      // When
      const count123 = await repository.count('user-123');
      const count456 = await repository.count('user-456');

      // Then
      expect(count123).toBe(1);
      expect(count456).toBe(1);
    });
  });
});
