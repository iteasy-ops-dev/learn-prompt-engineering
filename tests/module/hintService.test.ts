/**
 * 힌트/가이드 시스템 테스트
 * @spec specs/04-learning-module.md
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createHintService,
  HintService,
  HintUsage,
  HintResult,
  GuideContent,
  GuideType,
  HintServiceError,
} from '../../src/module/hintService';
import { LearningModule, ExerciseType, Exercise } from '../../src/module/types';

// Mock storage
function createMockStorage() {
  const store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      Object.keys(store).forEach((key) => delete store[key]);
    }),
  };
}

// 테스트용 학습 모듈 생성
function createTestModule(): LearningModule {
  return {
    id: 'mod-test-001',
    level: 1,
    order: 1,
    title: '테스트 모듈',
    description: '테스트용 학습 모듈입니다.',
    content: {
      explanation: '테스트 설명입니다.',
      examples: [],
      tips: ['팁 1', '팁 2', '팁 3'],
      commonMistakes: ['실수 1', '실수 2'],
    },
    exercises: [
      {
        id: 'ex-001',
        type: ExerciseType.FREE_FORM,
        instruction: '자유롭게 프롬프트를 작성하세요.',
        hints: [
          '첫 번째 힌트: 명확하게 작성하세요.',
          '두 번째 힌트: 구체적인 요청을 포함하세요.',
          '세 번째 힌트: 출력 형식을 지정하세요.',
        ],
        evaluationCriteria: ['명확성', '구체성', '완성도'],
      },
      {
        id: 'ex-002',
        type: ExerciseType.FILL_BLANK,
        instruction: '빈칸을 채우세요.',
        hints: ['힌트 1', '힌트 2'],
        templatePrompt: '{{role}}로서 {{task}}를 수행하세요.',
        evaluationCriteria: ['정확성'],
      },
    ],
    estimatedMinutes: 10,
  };
}

describe('HintService', () => {
  let hintService: HintService;
  let mockStorage: ReturnType<typeof createMockStorage>;
  let testModule: LearningModule;
  const testUserId = 'user-test-001';

  beforeEach(() => {
    mockStorage = createMockStorage();
    hintService = createHintService(mockStorage);
    testModule = createTestModule();
  });

  describe('registerModule', () => {
    it('학습 모듈의 힌트 정보를 등록해야 한다', async () => {
      await hintService.registerModule(testModule);

      // 저장소에 저장되었는지 확인
      expect(mockStorage.setItem).toHaveBeenCalled();
    });

    it('중복 등록 시 기존 데이터를 유지해야 한다', async () => {
      // 첫 번째 등록
      await hintService.registerModule(testModule);

      // 힌트 사용
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);

      // 중복 등록
      await hintService.registerModule(testModule);

      // 사용 기록이 유지되는지 확인
      const usage = await hintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(usage.usedIndices).toContain(0);
    });
  });

  describe('requestHint', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('단계별로 힌트를 제공해야 한다', async () => {
      const hint0 = await hintService.requestHint(
        testUserId,
        testModule.id,
        'ex-001',
        0
      );
      expect(hint0.hint).toBe('첫 번째 힌트: 명확하게 작성하세요.');
      expect(hint0.currentIndex).toBe(0);
      expect(hint0.totalHints).toBe(3);
      expect(hint0.hasMore).toBe(true);

      const hint1 = await hintService.requestHint(
        testUserId,
        testModule.id,
        'ex-001',
        1
      );
      expect(hint1.hint).toBe('두 번째 힌트: 구체적인 요청을 포함하세요.');
      expect(hint1.currentIndex).toBe(1);
      expect(hint1.hasMore).toBe(true);

      const hint2 = await hintService.requestHint(
        testUserId,
        testModule.id,
        'ex-001',
        2
      );
      expect(hint2.hint).toBe('세 번째 힌트: 출력 형식을 지정하세요.');
      expect(hint2.currentIndex).toBe(2);
      expect(hint2.hasMore).toBe(false);
    });

    it('다음 힌트를 자동으로 가져올 수 있어야 한다', async () => {
      const hint0 = await hintService.requestNextHint(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(hint0.hint).toBe('첫 번째 힌트: 명확하게 작성하세요.');
      expect(hint0.currentIndex).toBe(0);

      const hint1 = await hintService.requestNextHint(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(hint1.hint).toBe('두 번째 힌트: 구체적인 요청을 포함하세요.');
      expect(hint1.currentIndex).toBe(1);
    });

    it('잘못된 힌트 인덱스에 대해 에러를 발생시켜야 한다', async () => {
      await expect(
        hintService.requestHint(testUserId, testModule.id, 'ex-001', -1)
      ).rejects.toThrow(HintServiceError);

      await expect(
        hintService.requestHint(testUserId, testModule.id, 'ex-001', 10)
      ).rejects.toThrow(HintServiceError);
    });

    it('등록되지 않은 모듈에 대해 에러를 발생시켜야 한다', async () => {
      await expect(
        hintService.requestHint(testUserId, 'invalid-module', 'ex-001', 0)
      ).rejects.toThrow(HintServiceError);
    });

    it('등록되지 않은 연습에 대해 에러를 발생시켜야 한다', async () => {
      await expect(
        hintService.requestHint(testUserId, testModule.id, 'invalid-exercise', 0)
      ).rejects.toThrow(HintServiceError);
    });
  });

  describe('getHintUsage', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('힌트 사용 횟수를 추적해야 한다', async () => {
      // 힌트 사용 전
      const usageBefore = await hintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(usageBefore.usedCount).toBe(0);
      expect(usageBefore.usedIndices).toHaveLength(0);

      // 힌트 사용
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 1);

      // 힌트 사용 후
      const usageAfter = await hintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(usageAfter.usedCount).toBe(2);
      expect(usageAfter.usedIndices).toContain(0);
      expect(usageAfter.usedIndices).toContain(1);
      expect(usageAfter.totalHints).toBe(3);
    });

    it('같은 힌트를 중복 요청해도 사용 횟수가 증가하지 않아야 한다', async () => {
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);

      const usage = await hintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(usage.usedCount).toBe(1);
    });

    it('힌트를 본 후에도 연습 완료가 가능해야 한다', async () => {
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 1);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 2);

      const usage = await hintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      // 모든 힌트를 사용해도 완료 가능 (canComplete는 항상 true)
      expect(usage.canComplete).toBe(true);
    });
  });

  describe('getAllHintsUsage', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('모듈의 모든 연습에 대한 힌트 사용 현황을 조회해야 한다', async () => {
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-002', 0);

      const allUsage = await hintService.getAllHintsUsage(
        testUserId,
        testModule.id
      );

      expect(allUsage).toHaveLength(2);
      expect(allUsage[0].exerciseId).toBe('ex-001');
      expect(allUsage[0].usedCount).toBe(1);
      expect(allUsage[1].exerciseId).toBe('ex-002');
      expect(allUsage[1].usedCount).toBe(1);
    });
  });

  describe('resetHintUsage', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('특정 연습의 힌트 사용 기록을 초기화해야 한다', async () => {
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 1);

      await hintService.resetHintUsage(testUserId, testModule.id, 'ex-001');

      const usage = await hintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(usage.usedCount).toBe(0);
      expect(usage.usedIndices).toHaveLength(0);
    });

    it('모듈의 모든 연습의 힌트 사용 기록을 초기화해야 한다', async () => {
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-002', 0);

      await hintService.resetAllHintsUsage(testUserId, testModule.id);

      const allUsage = await hintService.getAllHintsUsage(
        testUserId,
        testModule.id
      );
      expect(allUsage.every((u) => u.usedCount === 0)).toBe(true);
    });
  });

  describe('getGuide', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('팁 가이드를 조회해야 한다', async () => {
      const tips = await hintService.getGuide(testModule.id, GuideType.TIPS);

      expect(tips.type).toBe(GuideType.TIPS);
      expect(tips.contents).toEqual(['팁 1', '팁 2', '팁 3']);
    });

    it('흔한 실수 가이드를 조회해야 한다', async () => {
      const mistakes = await hintService.getGuide(
        testModule.id,
        GuideType.COMMON_MISTAKES
      );

      expect(mistakes.type).toBe(GuideType.COMMON_MISTAKES);
      expect(mistakes.contents).toEqual(['실수 1', '실수 2']);
    });

    it('연습별 평가 기준 가이드를 조회해야 한다', async () => {
      const criteria = await hintService.getExerciseGuide(
        testModule.id,
        'ex-001',
        GuideType.EVALUATION_CRITERIA
      );

      expect(criteria.type).toBe(GuideType.EVALUATION_CRITERIA);
      expect(criteria.contents).toEqual(['명확성', '구체성', '완성도']);
    });

    it('등록되지 않은 모듈에 대해 에러를 발생시켜야 한다', async () => {
      await expect(
        hintService.getGuide('invalid-module', GuideType.TIPS)
      ).rejects.toThrow(HintServiceError);
    });
  });

  describe('getAvailableHintCount', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('남은 힌트 개수를 반환해야 한다', async () => {
      const countBefore = await hintService.getAvailableHintCount(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(countBefore).toBe(3);

      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 1);

      const countAfter = await hintService.getAvailableHintCount(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(countAfter).toBe(1);
    });
  });

  describe('hasUnusedHints', () => {
    beforeEach(async () => {
      await hintService.registerModule(testModule);
    });

    it('미사용 힌트가 있는지 확인해야 한다', async () => {
      expect(
        await hintService.hasUnusedHints(testUserId, testModule.id, 'ex-001')
      ).toBe(true);

      // 모든 힌트 사용
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 1);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 2);

      expect(
        await hintService.hasUnusedHints(testUserId, testModule.id, 'ex-001')
      ).toBe(false);
    });
  });

  describe('데이터 영속성', () => {
    it('힌트 사용 기록이 스토리지에 저장되어야 한다', async () => {
      await hintService.registerModule(testModule);
      await hintService.requestHint(testUserId, testModule.id, 'ex-001', 0);

      // 새로운 서비스 인스턴스 생성
      const newHintService = createHintService(mockStorage);

      const usage = await newHintService.getHintUsage(
        testUserId,
        testModule.id,
        'ex-001'
      );
      expect(usage.usedCount).toBe(1);
      expect(usage.usedIndices).toContain(0);
    });
  });
});
