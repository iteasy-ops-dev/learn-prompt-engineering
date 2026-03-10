/**
 * 학습 모듈 타입 테스트
 * @spec specs/04-learning-module.md
 */

import { describe, it, expect } from 'vitest';
import {
  ExerciseType,
  ProgressStatus,
  type LearningModule,
  type ModuleContent,
  type Example,
  type Exercise,
  type UserProgress,
  type ExerciseProgress,
  type UserAttempt,
  isLearningModule,
  isUserProgress,
  isValidExerciseType,
  isValidProgressStatus,
  createModuleId,
  createExerciseId,
  createProgressId,
} from '../../src/module/types';

describe('학습 모듈 타입', () => {
  describe('ExerciseType 열거형', () => {
    it('모든 연습 유형 값을 포함해야 한다', () => {
      expect(ExerciseType.FREE_FORM).toBe('free_form');
      expect(ExerciseType.FILL_BLANK).toBe('fill_blank');
      expect(ExerciseType.IMPROVE).toBe('improve');
      expect(ExerciseType.COMPARE).toBe('compare');
    });

    it('isValidExerciseType이 유효한 타입을 검증해야 한다', () => {
      expect(isValidExerciseType('free_form')).toBe(true);
      expect(isValidExerciseType('fill_blank')).toBe(true);
      expect(isValidExerciseType('improve')).toBe(true);
      expect(isValidExerciseType('compare')).toBe(true);
      expect(isValidExerciseType('invalid')).toBe(false);
      expect(isValidExerciseType('')).toBe(false);
    });
  });

  describe('ProgressStatus 열거형', () => {
    it('모든 진행 상태 값을 포함해야 한다', () => {
      expect(ProgressStatus.NOT_STARTED).toBe('not_started');
      expect(ProgressStatus.IN_PROGRESS).toBe('in_progress');
      expect(ProgressStatus.COMPLETED).toBe('completed');
    });

    it('isValidProgressStatus가 유효한 상태를 검증해야 한다', () => {
      expect(isValidProgressStatus('not_started')).toBe(true);
      expect(isValidProgressStatus('in_progress')).toBe(true);
      expect(isValidProgressStatus('completed')).toBe(true);
      expect(isValidProgressStatus('invalid')).toBe(false);
      expect(isValidProgressStatus('')).toBe(false);
    });
  });

  describe('Example 인터페이스', () => {
    it('좋은 예시 객체를 생성할 수 있어야 한다', () => {
      const example: Example = {
        title: '명확한 지시',
        goodPrompt: '3줄 이내로 요약해줘',
        explanation: '길이를 명시하면 원하는 결과를 얻기 쉽습니다',
      };

      expect(example.title).toBe('명확한 지시');
      expect(example.goodPrompt).toBeTruthy();
      expect(example.explanation).toBeTruthy();
    });

    it('안 좋은 예시를 포함한 객체를 생성할 수 있어야 한다', () => {
      const example: Example = {
        title: '구체적 vs 모호한 요청',
        badPrompt: '요약해줘',
        goodPrompt: '3줄 이내로 핵심 포인트만 요약해줘',
        explanation: '모호한 요청은 원하지 않는 결과를 낼 수 있습니다',
        expectedOutput: '1. 첫 번째 포인트\n2. 두 번째 포인트\n3. 세 번째 포인트',
      };

      expect(example.badPrompt).toBeTruthy();
      expect(example.expectedOutput).toBeTruthy();
    });
  });

  describe('Exercise 인터페이스', () => {
    it('연습 문제 객체를 생성할 수 있어야 한다', () => {
      const exercise: Exercise = {
        id: 'ex-001',
        type: ExerciseType.FREE_FORM,
        instruction: '아래 텍스트를 3줄로 요약하는 프롬프트를 작성하세요',
        hints: [
          '길이를 명시해보세요',
          '핵심 포인트만 추출하도록 요청해보세요',
        ],
        evaluationCriteria: [
          '길이 제한이 명시되어 있는가?',
          '명확한 지시인가?',
        ],
      };

      expect(exercise.id).toBe('ex-001');
      expect(exercise.type).toBe(ExerciseType.FREE_FORM);
      expect(exercise.hints.length).toBe(2);
      expect(exercise.evaluationCriteria.length).toBe(2);
    });

    it('빈칸 채우기 연습을 생성할 수 있어야 한다', () => {
      const exercise: Exercise = {
        id: 'ex-002',
        type: ExerciseType.FILL_BLANK,
        instruction: '빈칸을 채워 프롬프트를 완성하세요',
        hints: ['숫자를 넣어보세요'],
        templatePrompt: '___줄 이내로 요약해줘',
        evaluationCriteria: ['숫자가 입력되었는가?'],
      };

      expect(exercise.templatePrompt).toBe('___줄 이내로 요약해줘');
    });
  });

  describe('ModuleContent 인터페이스', () => {
    it('모듈 콘텐츠 객체를 생성할 수 있어야 한다', () => {
      const content: ModuleContent = {
        explanation: '# 프롬프트란?\n프롬프트는 AI에게 보내는 요청입니다.',
        examples: [
          {
            title: '기본 예시',
            goodPrompt: '안녕하세요',
            explanation: '기본적인 인사',
          },
        ],
        tips: ['명확하게 작성하세요', '구체적으로 요청하세요'],
        commonMistakes: ['너무 모호한 요청', '문맥 없는 질문'],
      };

      expect(content.explanation).toContain('프롬프트');
      expect(content.examples.length).toBe(1);
      expect(content.tips.length).toBe(2);
      expect(content.commonMistakes.length).toBe(2);
    });
  });

  describe('LearningModule 인터페이스', () => {
    const createValidModule = (): LearningModule => ({
      id: 'mod-001',
      level: 1,
      order: 1,
      title: '프롬프트란?',
      description: 'LLM과 대화하는 방법을 배웁니다',
      content: {
        explanation: '# 프롬프트 기초\n프롬프트는...',
        examples: [],
        tips: ['팁1'],
        commonMistakes: ['실수1'],
      },
      exercises: [],
      estimatedMinutes: 10,
    });

    it('학습 모듈 객체를 생성할 수 있어야 한다', () => {
      const module = createValidModule();

      expect(module.id).toBe('mod-001');
      expect(module.level).toBe(1);
      expect(module.title).toBe('프롬프트란?');
      expect(module.estimatedMinutes).toBe(10);
    });

    it('isLearningModule이 유효한 모듈을 검증해야 한다', () => {
      const validModule = createValidModule();
      expect(isLearningModule(validModule)).toBe(true);
    });

    it('isLearningModule이 유효하지 않은 객체를 거부해야 한다', () => {
      expect(isLearningModule(null)).toBe(false);
      expect(isLearningModule(undefined)).toBe(false);
      expect(isLearningModule({})).toBe(false);
      expect(isLearningModule({ id: 'test' })).toBe(false);

      // 필수 필드 누락
      const missingTitle = createValidModule();
      delete (missingTitle as unknown as Record<string, unknown>).title;
      expect(isLearningModule(missingTitle)).toBe(false);

      // 잘못된 타입
      const invalidLevel = createValidModule();
      (invalidLevel as unknown as Record<string, unknown>).level = 'one';
      expect(isLearningModule(invalidLevel)).toBe(false);
    });
  });

  describe('UserAttempt 인터페이스', () => {
    it('사용자 시도 객체를 생성할 수 있어야 한다', () => {
      const attempt: UserAttempt = {
        prompt: '3줄로 요약해줘',
        response: '요약 결과입니다',
        timestamp: new Date(),
      };

      expect(attempt.prompt).toBeTruthy();
      expect(attempt.response).toBeTruthy();
      expect(attempt.timestamp).toBeInstanceOf(Date);
    });

    it('자기 평가 점수를 포함할 수 있어야 한다', () => {
      const attempt: UserAttempt = {
        prompt: '3줄로 요약해줘',
        response: '요약 결과입니다',
        timestamp: new Date(),
        selfScore: 4,
      };

      expect(attempt.selfScore).toBe(4);
    });
  });

  describe('ExerciseProgress 인터페이스', () => {
    it('연습 진행 상태 객체를 생성할 수 있어야 한다', () => {
      const progress: ExerciseProgress = {
        exerciseId: 'ex-001',
        attempts: [],
        completed: false,
      };

      expect(progress.exerciseId).toBe('ex-001');
      expect(progress.completed).toBe(false);
    });

    it('시도 기록을 포함할 수 있어야 한다', () => {
      const progress: ExerciseProgress = {
        exerciseId: 'ex-001',
        attempts: [
          {
            prompt: '첫 시도',
            response: '결과',
            timestamp: new Date(),
          },
        ],
        completed: true,
      };

      expect(progress.attempts.length).toBe(1);
      expect(progress.completed).toBe(true);
    });
  });

  describe('UserProgress 인터페이스', () => {
    const createValidProgress = (): UserProgress => ({
      userId: 'user-001',
      moduleId: 'mod-001',
      status: ProgressStatus.IN_PROGRESS,
      startedAt: new Date(),
      exerciseProgress: [],
      attempts: 1,
    });

    it('사용자 진행 상태 객체를 생성할 수 있어야 한다', () => {
      const progress = createValidProgress();

      expect(progress.userId).toBe('user-001');
      expect(progress.moduleId).toBe('mod-001');
      expect(progress.status).toBe(ProgressStatus.IN_PROGRESS);
      expect(progress.attempts).toBe(1);
    });

    it('완료 시간을 포함할 수 있어야 한다', () => {
      const progress = createValidProgress();
      progress.status = ProgressStatus.COMPLETED;
      progress.completedAt = new Date();
      progress.bestScore = 5;

      expect(progress.completedAt).toBeInstanceOf(Date);
      expect(progress.bestScore).toBe(5);
    });

    it('isUserProgress가 유효한 진행 상태를 검증해야 한다', () => {
      const validProgress = createValidProgress();
      expect(isUserProgress(validProgress)).toBe(true);
    });

    it('isUserProgress가 유효하지 않은 객체를 거부해야 한다', () => {
      expect(isUserProgress(null)).toBe(false);
      expect(isUserProgress(undefined)).toBe(false);
      expect(isUserProgress({})).toBe(false);

      // 필수 필드 누락
      const missingUserId = createValidProgress();
      delete (missingUserId as unknown as Record<string, unknown>).userId;
      expect(isUserProgress(missingUserId)).toBe(false);

      // 잘못된 상태
      const invalidStatus = createValidProgress();
      (invalidStatus as unknown as Record<string, unknown>).status = 'invalid';
      expect(isUserProgress(invalidStatus)).toBe(false);
    });
  });

  describe('ID 생성 함수', () => {
    it('createModuleId가 고유한 모듈 ID를 생성해야 한다', () => {
      const id1 = createModuleId();
      const id2 = createModuleId();

      expect(id1).toMatch(/^mod-/);
      expect(id2).toMatch(/^mod-/);
      expect(id1).not.toBe(id2);
    });

    it('createExerciseId가 고유한 연습 ID를 생성해야 한다', () => {
      const id1 = createExerciseId();
      const id2 = createExerciseId();

      expect(id1).toMatch(/^ex-/);
      expect(id2).toMatch(/^ex-/);
      expect(id1).not.toBe(id2);
    });

    it('createProgressId가 고유한 진행 상태 ID를 생성해야 한다', () => {
      const id1 = createProgressId();
      const id2 = createProgressId();

      expect(id1).toMatch(/^prog-/);
      expect(id2).toMatch(/^prog-/);
      expect(id1).not.toBe(id2);
    });
  });
});
