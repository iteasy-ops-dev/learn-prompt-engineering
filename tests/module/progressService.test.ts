/**
 * 학습 진행 상태 서비스 테스트
 * @spec specs/04-learning-module.md
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createProgressService,
  ProgressService,
  StorageInterface,
} from '../../src/module/progressService';
import {
  ProgressStatus,
  UserProgress,
  ExerciseProgress,
  LearningModule,
  ExerciseType,
} from '../../src/module/types';

// 모의 스토리지 생성
function createMockStorage(): StorageInterface {
  const data: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => data[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      data[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete data[key];
    }),
    clear: vi.fn(() => {
      Object.keys(data).forEach((key) => delete data[key]);
    }),
  };
}

// 샘플 학습 모듈 생성
function createSampleModule(id: string = 'mod-1'): LearningModule {
  return {
    id,
    level: 1,
    order: 1,
    title: '프롬프트 기초',
    description: '프롬프트 엔지니어링의 기초를 배웁니다',
    content: {
      explanation: '# 프롬프트란?\n\nLLM과 대화하는 방법입니다.',
      examples: [],
      tips: ['명확하게 작성하세요'],
      commonMistakes: ['모호한 지시'],
    },
    exercises: [
      {
        id: 'ex-1',
        type: ExerciseType.FREE_FORM,
        instruction: '간단한 프롬프트를 작성해보세요',
        hints: ['구체적으로 작성하세요', '목표를 명확히 하세요'],
        evaluationCriteria: ['명확성', '구체성'],
      },
      {
        id: 'ex-2',
        type: ExerciseType.IMPROVE,
        instruction: '주어진 프롬프트를 개선해보세요',
        hints: ['불필요한 부분을 제거하세요'],
        evaluationCriteria: ['개선 정도'],
      },
    ],
    estimatedMinutes: 15,
  };
}

describe('ProgressService', () => {
  let storage: StorageInterface;
  let service: ProgressService;

  beforeEach(() => {
    storage = createMockStorage();
    service = createProgressService(storage);
  });

  describe('startModule', () => {
    it('should create a new progress when starting a module', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      const progress = await service.startModule(userId, module);

      expect(progress.userId).toBe(userId);
      expect(progress.moduleId).toBe(module.id);
      expect(progress.status).toBe(ProgressStatus.IN_PROGRESS);
      expect(progress.startedAt).toBeInstanceOf(Date);
      expect(progress.completedAt).toBeUndefined();
      expect(progress.attempts).toBe(0);
      expect(progress.exerciseProgress).toHaveLength(module.exercises.length);
    });

    it('should initialize exercise progress for all exercises', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      const progress = await service.startModule(userId, module);

      expect(progress.exerciseProgress[0].exerciseId).toBe('ex-1');
      expect(progress.exerciseProgress[0].completed).toBe(false);
      expect(progress.exerciseProgress[0].attempts).toHaveLength(0);

      expect(progress.exerciseProgress[1].exerciseId).toBe('ex-2');
      expect(progress.exerciseProgress[1].completed).toBe(false);
    });

    it('should return existing progress if already started', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      const first = await service.startModule(userId, module);
      const second = await service.startModule(userId, module);

      expect(first.moduleId).toBe(second.moduleId);
      expect(first.startedAt.getTime()).toBe(second.startedAt.getTime());
    });
  });

  describe('getProgress', () => {
    it('should return null for non-existent progress', async () => {
      const progress = await service.getProgress('user-1', 'mod-999');
      expect(progress).toBeNull();
    });

    it('should return existing progress', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const progress = await service.getProgress(userId, module.id);

      expect(progress).not.toBeNull();
      expect(progress?.moduleId).toBe(module.id);
    });
  });

  describe('getAllProgress', () => {
    it('should return empty array for user with no progress', async () => {
      const result = await service.getAllProgress('user-1');
      expect(result).toHaveLength(0);
    });

    it('should return all progress for a user', async () => {
      const userId = 'user-1';
      const module1 = createSampleModule('mod-1');
      const module2 = createSampleModule('mod-2');

      await service.startModule(userId, module1);
      await service.startModule(userId, module2);

      const result = await service.getAllProgress(userId);

      expect(result).toHaveLength(2);
    });

    it('should only return progress for specified user', async () => {
      const module = createSampleModule();

      await service.startModule('user-1', module);
      await service.startModule('user-2', module);

      const result = await service.getAllProgress('user-1');

      expect(result).toHaveLength(1);
      expect(result[0].userId).toBe('user-1');
    });
  });

  describe('recordAttempt', () => {
    it('should record an attempt for an exercise', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const progress = await service.recordAttempt(userId, module.id, 'ex-1', {
        prompt: '안녕하세요',
        response: '안녕하세요! 무엇을 도와드릴까요?',
      });

      const exerciseProgress = progress.exerciseProgress.find(
        (ep) => ep.exerciseId === 'ex-1'
      );
      expect(exerciseProgress?.attempts).toHaveLength(1);
      expect(exerciseProgress?.attempts[0].prompt).toBe('안녕하세요');
      expect(progress.attempts).toBe(1);
    });

    it('should throw error if progress does not exist', async () => {
      await expect(
        service.recordAttempt('user-1', 'mod-999', 'ex-1', {
          prompt: 'test',
          response: 'test',
        })
      ).rejects.toThrow('Progress not found');
    });

    it('should throw error if exercise does not exist', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);

      await expect(
        service.recordAttempt(userId, module.id, 'ex-999', {
          prompt: 'test',
          response: 'test',
        })
      ).rejects.toThrow('Exercise not found');
    });

    it('should record self score in attempt', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const progress = await service.recordAttempt(userId, module.id, 'ex-1', {
        prompt: '테스트',
        response: '응답',
        selfScore: 4,
      });

      const exerciseProgress = progress.exerciseProgress.find(
        (ep) => ep.exerciseId === 'ex-1'
      );
      expect(exerciseProgress?.attempts[0].selfScore).toBe(4);
    });

    it('should update best score when recording higher score', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);

      await service.recordAttempt(userId, module.id, 'ex-1', {
        prompt: '테스트1',
        response: '응답1',
        selfScore: 3,
      });

      let progress = await service.recordAttempt(userId, module.id, 'ex-1', {
        prompt: '테스트2',
        response: '응답2',
        selfScore: 5,
      });

      expect(progress.bestScore).toBe(5);

      progress = await service.recordAttempt(userId, module.id, 'ex-1', {
        prompt: '테스트3',
        response: '응답3',
        selfScore: 2,
      });

      expect(progress.bestScore).toBe(5);
    });
  });

  describe('completeExercise', () => {
    it('should mark exercise as completed', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const progress = await service.completeExercise(
        userId,
        module.id,
        'ex-1'
      );

      const exerciseProgress = progress.exerciseProgress.find(
        (ep) => ep.exerciseId === 'ex-1'
      );
      expect(exerciseProgress?.completed).toBe(true);
    });

    it('should throw error if progress does not exist', async () => {
      await expect(
        service.completeExercise('user-1', 'mod-999', 'ex-1')
      ).rejects.toThrow('Progress not found');
    });
  });

  describe('completeModule', () => {
    it('should mark module as completed', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const progress = await service.completeModule(userId, module.id);

      expect(progress.status).toBe(ProgressStatus.COMPLETED);
      expect(progress.completedAt).toBeInstanceOf(Date);
    });

    it('should throw error if progress does not exist', async () => {
      await expect(
        service.completeModule('user-1', 'mod-999')
      ).rejects.toThrow('Progress not found');
    });
  });

  describe('resetProgress', () => {
    it('should reset progress for a module', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      await service.recordAttempt(userId, module.id, 'ex-1', {
        prompt: 'test',
        response: 'test',
      });

      const newProgress = await service.resetProgress(userId, module);

      expect(newProgress.attempts).toBe(0);
      expect(newProgress.exerciseProgress[0].attempts).toHaveLength(0);
      expect(newProgress.status).toBe(ProgressStatus.IN_PROGRESS);
    });
  });

  describe('deleteProgress', () => {
    it('should delete progress for a module', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      await service.deleteProgress(userId, module.id);

      const progress = await service.getProgress(userId, module.id);
      expect(progress).toBeNull();
    });

    it('should not throw if progress does not exist', async () => {
      await expect(
        service.deleteProgress('user-1', 'mod-999')
      ).resolves.not.toThrow();
    });
  });

  describe('getModuleProgress', () => {
    it('should calculate module progress percentage', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);

      // 0% progress
      let percentage = await service.getModuleProgress(userId, module.id);
      expect(percentage).toBe(0);

      // 50% progress (1/2 exercises completed)
      await service.completeExercise(userId, module.id, 'ex-1');
      percentage = await service.getModuleProgress(userId, module.id);
      expect(percentage).toBe(50);

      // 100% progress (2/2 exercises completed)
      await service.completeExercise(userId, module.id, 'ex-2');
      percentage = await service.getModuleProgress(userId, module.id);
      expect(percentage).toBe(100);
    });

    it('should return 0 for non-existent progress', async () => {
      const percentage = await service.getModuleProgress('user-1', 'mod-999');
      expect(percentage).toBe(0);
    });
  });

  describe('isModuleLocked', () => {
    it('should return false for first module (no prerequisites)', async () => {
      const isLocked = await service.isModuleLocked('user-1', 'mod-1', []);
      expect(isLocked).toBe(false);
    });

    it('should return true if prerequisite is not completed', async () => {
      const module1 = createSampleModule('mod-1');
      await service.startModule('user-1', module1);

      const isLocked = await service.isModuleLocked('user-1', 'mod-2', [
        'mod-1',
      ]);
      expect(isLocked).toBe(true);
    });

    it('should return false if prerequisite is completed', async () => {
      const module1 = createSampleModule('mod-1');
      await service.startModule('user-1', module1);
      await service.completeModule('user-1', 'mod-1');

      const isLocked = await service.isModuleLocked('user-1', 'mod-2', [
        'mod-1',
      ]);
      expect(isLocked).toBe(false);
    });

    it('should check multiple prerequisites', async () => {
      const module1 = createSampleModule('mod-1');
      const module2 = createSampleModule('mod-2');

      await service.startModule('user-1', module1);
      await service.startModule('user-1', module2);
      await service.completeModule('user-1', 'mod-1');

      // mod-2 not completed yet
      let isLocked = await service.isModuleLocked('user-1', 'mod-3', [
        'mod-1',
        'mod-2',
      ]);
      expect(isLocked).toBe(true);

      // complete mod-2
      await service.completeModule('user-1', 'mod-2');
      isLocked = await service.isModuleLocked('user-1', 'mod-3', [
        'mod-1',
        'mod-2',
      ]);
      expect(isLocked).toBe(false);
    });
  });

  describe('persistence', () => {
    it('should persist progress across service instances', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      // 첫 번째 서비스 인스턴스
      const service1 = createProgressService(storage);
      await service1.startModule(userId, module);
      await service1.recordAttempt(userId, module.id, 'ex-1', {
        prompt: 'test',
        response: 'response',
      });

      // 두 번째 서비스 인스턴스 (새로운 세션 시뮬레이션)
      const service2 = createProgressService(storage);
      const progress = await service2.getProgress(userId, module.id);

      expect(progress).not.toBeNull();
      expect(progress?.attempts).toBe(1);
      expect(progress?.exerciseProgress[0].attempts).toHaveLength(1);
    });
  });

  describe('getHint', () => {
    it('should return first hint for exercise', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const hint = await service.getHint(userId, module.id, 'ex-1', 0);

      expect(hint).toBe('구체적으로 작성하세요');
    });

    it('should return null if hint index is out of bounds', async () => {
      const userId = 'user-1';
      const module = createSampleModule();

      await service.startModule(userId, module);
      const hint = await service.getHint(userId, module.id, 'ex-1', 999);

      expect(hint).toBeNull();
    });

    it('should throw error if progress does not exist', async () => {
      await expect(
        service.getHint('user-1', 'mod-999', 'ex-1', 0)
      ).rejects.toThrow('Progress not found');
    });
  });

  describe('getStatistics', () => {
    it('should return user statistics', async () => {
      const userId = 'user-1';
      const module1 = createSampleModule('mod-1');
      const module2 = createSampleModule('mod-2');

      // Start and complete module1
      await service.startModule(userId, module1);
      await service.completeModule(userId, 'mod-1');

      // Start module2 (not completed)
      await service.startModule(userId, module2);
      await service.recordAttempt(userId, 'mod-2', 'ex-1', {
        prompt: 'test',
        response: 'response',
        selfScore: 4,
      });

      const stats = await service.getStatistics(userId);

      expect(stats.totalModulesStarted).toBe(2);
      expect(stats.totalModulesCompleted).toBe(1);
      expect(stats.totalAttempts).toBe(1);
      expect(stats.averageScore).toBe(4);
    });

    it('should return zero statistics for new user', async () => {
      const stats = await service.getStatistics('new-user');

      expect(stats.totalModulesStarted).toBe(0);
      expect(stats.totalModulesCompleted).toBe(0);
      expect(stats.totalAttempts).toBe(0);
      expect(stats.averageScore).toBe(0);
    });
  });
});
