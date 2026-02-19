/**
 * LearningRecord 타입 테스트
 * @spec specs/03-crud.md
 */

import { describe, it, expect } from 'vitest';
import type { LearningRecord, QueryOptions } from '../../src/learning/types';
import {
  LearningCategory,
  isLearningRecord,
  isValidRating,
  createLearningRecordId,
} from '../../src/learning/types';

describe('LearningCategory enum', () => {
  it('should have all required category values', () => {
    expect(LearningCategory.BASIC).toBe('basic');
    expect(LearningCategory.INSTRUCTION).toBe('instruction');
    expect(LearningCategory.FEW_SHOT).toBe('few_shot');
    expect(LearningCategory.COT).toBe('cot');
    expect(LearningCategory.ROLEPLAY).toBe('roleplay');
    expect(LearningCategory.CUSTOM).toBe('custom');
  });

  it('should have exactly 6 categories', () => {
    const categoryValues = Object.values(LearningCategory);
    expect(categoryValues.length).toBe(6);
  });
});

describe('LearningRecord interface', () => {
  it('should have all required properties', () => {
    const record: LearningRecord = {
      id: 'record-123',
      userId: 'user-456',
      prompt: 'What is the capital of France?',
      response: 'The capital of France is Paris.',
      model: 'llama2',
      category: LearningCategory.BASIC,
      tags: ['geography', 'basics'],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(record.id).toBe('record-123');
    expect(record.userId).toBe('user-456');
    expect(record.prompt).toBe('What is the capital of France?');
    expect(record.response).toBe('The capital of France is Paris.');
    expect(record.model).toBe('llama2');
    expect(record.category).toBe(LearningCategory.BASIC);
    expect(record.tags).toEqual(['geography', 'basics']);
    expect(record.createdAt).toBeInstanceOf(Date);
    expect(record.updatedAt).toBeInstanceOf(Date);
  });

  it('should allow optional properties', () => {
    const record: LearningRecord = {
      id: 'record-789',
      userId: 'user-123',
      prompt: 'Explain Chain of Thought',
      response: 'Chain of Thought is...',
      model: 'mistral',
      lessonId: 'lesson-cot-01',
      category: LearningCategory.COT,
      tags: ['advanced', 'cot'],
      rating: 4,
      notes: '좋은 예시였다!',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(record.lessonId).toBe('lesson-cot-01');
    expect(record.rating).toBe(4);
    expect(record.notes).toBe('좋은 예시였다!');
  });

  it('should allow empty tags array', () => {
    const record: LearningRecord = {
      id: 'record-empty-tags',
      userId: 'user-123',
      prompt: 'Test prompt',
      response: 'Test response',
      model: 'llama2',
      category: LearningCategory.CUSTOM,
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(record.tags).toEqual([]);
    expect(record.tags.length).toBe(0);
  });
});

describe('isLearningRecord type guard', () => {
  it('should return true for valid LearningRecord', () => {
    const validRecord = {
      id: 'record-123',
      userId: 'user-456',
      prompt: 'Test prompt',
      response: 'Test response',
      model: 'llama2',
      category: LearningCategory.BASIC,
      tags: ['test'],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(isLearningRecord(validRecord)).toBe(true);
  });

  it('should return false for invalid objects', () => {
    expect(isLearningRecord(null)).toBe(false);
    expect(isLearningRecord(undefined)).toBe(false);
    expect(isLearningRecord({})).toBe(false);
    expect(isLearningRecord({ id: 123 })).toBe(false);
  });

  it('should return false when required fields are missing', () => {
    const missingPrompt = {
      id: 'record-123',
      userId: 'user-456',
      response: 'Test response',
      model: 'llama2',
      category: LearningCategory.BASIC,
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(isLearningRecord(missingPrompt)).toBe(false);
  });

  it('should return false when category is invalid', () => {
    const invalidCategory = {
      id: 'record-123',
      userId: 'user-456',
      prompt: 'Test prompt',
      response: 'Test response',
      model: 'llama2',
      category: 'invalid_category',
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(isLearningRecord(invalidCategory)).toBe(false);
  });

  it('should return false when tags is not an array', () => {
    const invalidTags = {
      id: 'record-123',
      userId: 'user-456',
      prompt: 'Test prompt',
      response: 'Test response',
      model: 'llama2',
      category: LearningCategory.BASIC,
      tags: 'not-an-array',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    expect(isLearningRecord(invalidTags)).toBe(false);
  });
});

describe('isValidRating', () => {
  it('should return true for valid ratings (1-5)', () => {
    expect(isValidRating(1)).toBe(true);
    expect(isValidRating(2)).toBe(true);
    expect(isValidRating(3)).toBe(true);
    expect(isValidRating(4)).toBe(true);
    expect(isValidRating(5)).toBe(true);
  });

  it('should return false for invalid ratings', () => {
    expect(isValidRating(0)).toBe(false);
    expect(isValidRating(6)).toBe(false);
    expect(isValidRating(-1)).toBe(false);
    expect(isValidRating(3.5)).toBe(false);
  });

  it('should return true for undefined (rating is optional)', () => {
    expect(isValidRating(undefined)).toBe(true);
  });
});

describe('createLearningRecordId', () => {
  it('should generate unique IDs', () => {
    const id1 = createLearningRecordId();
    const id2 = createLearningRecordId();
    const id3 = createLearningRecordId();

    expect(id1).not.toBe(id2);
    expect(id2).not.toBe(id3);
    expect(id1).not.toBe(id3);
  });

  it('should generate string IDs', () => {
    const id = createLearningRecordId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  it('should have lr- prefix', () => {
    const id = createLearningRecordId();
    expect(id.startsWith('lr-')).toBe(true);
  });
});

describe('QueryOptions interface', () => {
  it('should allow all optional properties', () => {
    const options: QueryOptions = {};
    expect(options.category).toBeUndefined();
    expect(options.tags).toBeUndefined();
    expect(options.startDate).toBeUndefined();
    expect(options.endDate).toBeUndefined();
    expect(options.limit).toBeUndefined();
    expect(options.offset).toBeUndefined();
    expect(options.sortBy).toBeUndefined();
    expect(options.sortOrder).toBeUndefined();
  });

  it('should accept category filter', () => {
    const options: QueryOptions = {
      category: LearningCategory.COT,
    };
    expect(options.category).toBe(LearningCategory.COT);
  });

  it('should accept tags filter', () => {
    const options: QueryOptions = {
      tags: ['advanced', 'cot'],
    };
    expect(options.tags).toEqual(['advanced', 'cot']);
  });

  it('should accept date range filter', () => {
    const startDate = new Date('2026-01-01');
    const endDate = new Date('2026-02-19');
    const options: QueryOptions = {
      startDate,
      endDate,
    };
    expect(options.startDate).toEqual(startDate);
    expect(options.endDate).toEqual(endDate);
  });

  it('should accept pagination options', () => {
    const options: QueryOptions = {
      limit: 10,
      offset: 20,
    };
    expect(options.limit).toBe(10);
    expect(options.offset).toBe(20);
  });

  it('should accept sort options', () => {
    const options: QueryOptions = {
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
    expect(options.sortBy).toBe('createdAt');
    expect(options.sortOrder).toBe('desc');
  });

  it('should accept combined options', () => {
    const options: QueryOptions = {
      category: LearningCategory.FEW_SHOT,
      tags: ['examples'],
      limit: 5,
      offset: 0,
      sortBy: 'rating',
      sortOrder: 'asc',
    };

    expect(options.category).toBe(LearningCategory.FEW_SHOT);
    expect(options.tags).toEqual(['examples']);
    expect(options.limit).toBe(5);
    expect(options.sortBy).toBe('rating');
  });
});
