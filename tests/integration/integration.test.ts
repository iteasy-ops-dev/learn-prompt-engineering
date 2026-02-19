/**
 * 전체 기능 통합 테스트
 * @spec specs/01-auth.md, specs/02-ollama-api.md, specs/03-crud.md, specs/04-learning-module.md, specs/05-ui-ux.md
 *
 * 이 테스트는 모든 모듈이 함께 동작하는 시나리오를 검증합니다:
 * 1. 사용자 인증 → 학습 기록 생성
 * 2. Ollama API 연동 → 학습 기록 저장
 * 3. 학습 모듈 진행 → 평가 시스템
 * 4. UI 컴포넌트 상태 관리
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Auth 모듈
import { AuthService, STORAGE_KEYS } from '../../src/auth/authService';
import {
  requireAuth,
  createAuthObserver,
  withAuth,
  getAuthContext,
} from '../../src/auth/authMiddleware';

// Learning 모듈
import {
  createLocalStorageRepository,
  LearningCategory,
} from '../../src/learning';
import type {
  LearningRecord,
  CreateLearningRecordInput,
} from '../../src/learning';

// Module 모듈
import {
  createProgressService,
  createEvaluationService,
  createHintService,
  ExerciseType,
  ProgressStatus,
} from '../../src/module';
import type { LearningModule, Exercise, HintService } from '../../src/module';

// Ollama 모듈
import { OllamaErrorCode, OllamaError } from '../../src/ollama';
import { toOllamaError, formatErrorMessage } from '../../src/ollama/errorHandling';

// UI 모듈
import {
  createPromptInputConfig,
  createPromptInputState,
  updatePromptInputState,
  validatePromptInput,
  createResponseDisplayConfig,
  createResponseDisplayState,
  updateResponseDisplayState,
  createProgressConfig,
  createProgressState,
  calculatePercentage,
  createToastManager,
  addToast,
} from '../../src/ui';

/**
 * localStorage 모킹 헬퍼
 */
function createMockStorage(): Storage {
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
}

/**
 * 테스트용 학습 모듈 생성
 */
function createTestModule(
  id: string = 'module-1',
  exercises: Exercise[] = []
): LearningModule {
  const defaultExercises: Exercise[] =
    exercises.length > 0
      ? exercises
      : [
          {
            id: 'ex-1',
            type: ExerciseType.FREE_FORM,
            instruction: '좋은 프롬프트를 작성해보세요',
            hints: ['명확하게', '구체적으로', '예시 포함'],
            evaluationCriteria: ['명확성', '구체성'],
          },
          {
            id: 'ex-2',
            type: ExerciseType.IMPROVE,
            instruction: '이 프롬프트를 개선해보세요',
            hints: ['역할 부여', '출력 형식 지정'],
            templatePrompt: '다음 문장을 요약해줘: {{text}}',
            evaluationCriteria: ['개선도', '완성도'],
          },
        ];

  return {
    id,
    level: 1,
    order: 1,
    title: '프롬프트 기초',
    description: '프롬프트 작성의 기초를 배웁니다',
    content: {
      explanation: '# 프롬프트란?\n\n프롬프트는 AI에게 보내는 지시문입니다.',
      examples: [
        {
          title: '좋은 예시',
          goodPrompt: '3문장으로 요약해줘',
          explanation: '명확한 지시',
        },
      ],
      tips: ['명확하게 작성하세요'],
      commonMistakes: ['너무 모호하게 작성'],
    },
    exercises: defaultExercises,
    estimatedMinutes: 10,
  };
}

describe('Integration Tests', () => {
  let mockStorage: Storage;

  beforeEach(() => {
    mockStorage = createMockStorage();
    // Global localStorage 모킹
    Object.defineProperty(global, 'localStorage', {
      value: mockStorage,
      writable: true,
    });

    // 테스트마다 스토리지 클리어
    mockStorage.clear();
  });

  describe('사용자 인증 → 학습 기록 통합 시나리오', () => {
    it('로그인한 사용자가 학습 기록을 생성하고 조회할 수 있다', async () => {
      // 1. 사용자 인증
      const authService = new AuthService();
      const user = await authService.login('testuser');

      expect(user.username).toBe('testuser');
      expect(authService.isAuthenticated()).toBe(true);

      // 2. 학습 기록 저장소 생성
      const repository = createLocalStorageRepository(mockStorage);

      // 3. 학습 기록 생성
      const input: CreateLearningRecordInput = {
        userId: user.id,
        prompt: 'AI에 대해 설명해줘',
        response: 'AI는 인공지능의 약자로...',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['기초', 'AI'],
      };

      const record = await repository.create(input);

      expect(record.id).toBeDefined();
      expect(record.userId).toBe(user.id);
      expect(record.prompt).toBe(input.prompt);

      // 4. 기록 조회
      const records = await repository.findByUserId(user.id);
      expect(records).toHaveLength(1);
      expect(records[0].id).toBe(record.id);

      // 5. 기록 수정 (약간의 지연 후)
      await new Promise((resolve) => setTimeout(resolve, 10));
      const updated = await repository.update(record.id, {
        rating: 4,
        notes: '좋은 응답이었다',
      });

      expect(updated.rating).toBe(4);
      expect(updated.notes).toBe('좋은 응답이었다');
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
        record.updatedAt.getTime()
      );
    });

    it('인증 미들웨어를 통해 보호된 학습 기록 작업을 수행한다', async () => {
      const authService = new AuthService();
      const repository = createLocalStorageRepository(mockStorage);

      // 인증 전 - 인증 상태 확인
      const beforeAuth = requireAuth(authService);
      expect(beforeAuth.authenticated).toBe(false);

      // 인증 후 - 보호된 함수 실행 가능
      const user = await authService.login('protecteduser');
      const afterAuth = requireAuth(authService);

      expect(afterAuth.authenticated).toBe(true);
      expect(afterAuth.user).not.toBeNull();

      // withAuth를 사용한 보호된 작업 수행
      const protectedCreateRecord = withAuth(authService, (authUser) => {
        return {
          userId: authUser.id,
          username: authUser.username,
        };
      });

      const result = protectedCreateRecord();
      expect(result.success).toBe(true);
      expect(result.data?.userId).toBe(user.id);
    });

    it('로그아웃 후 세션이 만료되어 기록 생성이 제한된다', async () => {
      const authService = new AuthService();
      const user = await authService.login('tempuser');

      expect(authService.isAuthenticated()).toBe(true);

      // 로그아웃
      await authService.logout();

      expect(authService.isAuthenticated()).toBe(false);
      expect(authService.getCurrentUser()).toBeNull();

      // 보호된 작업 실패 - requireAuth는 인증 상태만 반환
      const authResult = requireAuth(authService);
      expect(authResult.authenticated).toBe(false);

      // withAuth를 사용한 보호된 작업도 실패
      const protectedAction = withAuth(authService, () => 'protected data');
      const result = protectedAction();
      expect(result.success).toBe(false);
    });
  });

  describe('학습 모듈 진행 → 평가 통합 시나리오', () => {
    it('학습 모듈을 시작하고 연습을 완료하면 평가를 받을 수 있다', async () => {
      // 1. 사용자 인증
      const authService = new AuthService();
      const user = await authService.login('learner');

      // 2. 서비스 생성
      const progressService = createProgressService(mockStorage);
      const evaluationService = createEvaluationService();
      const hintService = createHintService(mockStorage);

      // 3. 학습 모듈 시작
      const module = createTestModule();
      const progress = await progressService.startModule(user.id, module);

      expect(progress.status).toBe(ProgressStatus.IN_PROGRESS);
      expect(progress.exerciseProgress).toHaveLength(2);

      // 4. 힌트 시스템에 모듈 등록
      await hintService.registerModule(module);

      // 5. 힌트 요청 (비동기 API)
      const hint1 = await hintService.requestHint(
        user.id,
        module.id,
        'ex-1',
        0
      );
      expect(hint1.hint).toBe('명확하게');
      expect(hint1.hasMore).toBe(true);

      // 6. 시도 기록
      await progressService.recordAttempt(user.id, module.id, 'ex-1', {
        prompt: 'AI란 무엇인가요?',
        response: 'AI는 인공지능입니다...',
        selfScore: 4,
      });

      // 7. 연습 완료
      await progressService.completeExercise(user.id, module.id, 'ex-1');

      // 8. 진행률 확인
      const progressPercent = await progressService.getModuleProgress(
        user.id,
        module.id
      );
      expect(progressPercent).toBe(50); // 2개 중 1개 완료

      // 9. 평가 수행
      const evaluation = evaluationService.createSelfEvaluation({
        score: 5,
        notes: '첫 시도 성공',
      });

      expect(evaluation.score).toBe(5);
      const grade = evaluationService.scoreToGrade(evaluation.score);
      expect(grade).toBe('excellent');

      // 10. 두 번째 연습 완료 후 모듈 완료
      await progressService.completeExercise(user.id, module.id, 'ex-2');
      const completedProgress = await progressService.completeModule(
        user.id,
        module.id
      );

      expect(completedProgress.status).toBe(ProgressStatus.COMPLETED);
      expect(completedProgress.completedAt).toBeDefined();
    });

    it('학습 기록과 모듈 진행 상태가 연동된다', async () => {
      // 1. 서비스 초기화
      const authService = new AuthService();
      const user = await authService.login('tracker');
      const repository = createLocalStorageRepository(mockStorage);
      const progressService = createProgressService(mockStorage);

      // 2. 학습 모듈 시작
      const module = createTestModule();
      await progressService.startModule(user.id, module);

      // 3. 연습 수행 및 기록 저장
      const prompt = '효과적인 프롬프트 작성법을 알려줘';
      const response = '효과적인 프롬프트 작성을 위해서는...';

      // 시도 기록
      await progressService.recordAttempt(user.id, module.id, 'ex-1', {
        prompt,
        response,
        selfScore: 5,
      });

      // 학습 기록 저장
      const record = await repository.create({
        userId: user.id,
        prompt,
        response,
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['학습', '프롬프트'],
        lessonId: module.id,
        rating: 5,
        notes: '매우 유익한 학습',
      });

      // 4. 연동 확인
      expect(record.lessonId).toBe(module.id);

      // 5. 검색으로 확인
      const searchResults = await repository.search(user.id, '효과적인');
      expect(searchResults).toHaveLength(1);
      expect(searchResults[0].lessonId).toBe(module.id);

      // 6. 통계 확인
      const stats = await progressService.getStatistics(user.id);
      expect(stats.totalModulesStarted).toBe(1);
      expect(stats.totalAttempts).toBe(1);
      expect(stats.averageScore).toBe(5);
    });
  });

  describe('UI 컴포넌트 상태 관리 통합 시나리오', () => {
    it('프롬프트 입력 → 응답 표시 → 진행률 업데이트 플로우', () => {
      // 1. 프롬프트 입력 컴포넌트 초기화
      const promptConfig = createPromptInputConfig({
        placeholder: '프롬프트를 입력하세요...',
        maxLength: 1000,
        showCharacterCount: true,
      });

      let promptState = createPromptInputState({
        initialValue: '',
        isDisabled: false,
        isLoading: false,
      });

      // 2. 사용자 입력 시뮬레이션
      promptState = updatePromptInputState(promptState, {
        value: 'AI에 대해 설명해줘',
      });

      const validation = validatePromptInput(promptState.value, promptConfig);
      expect(validation.isValid).toBe(true);

      // 3. 제출 상태로 변경
      promptState = updatePromptInputState(promptState, {
        isLoading: true,
        isDisabled: true,
      });

      expect(promptState.isLoading).toBe(true);

      // 4. 응답 표시 컴포넌트 초기화
      const responseConfig = createResponseDisplayConfig({
        enableCopy: true,
        showMetadata: true,
      });

      let responseState = createResponseDisplayState({
        initialContent: '',
        isStreaming: false,
      });

      // 5. 응답 스트리밍 시작
      responseState = updateResponseDisplayState(responseState, {
        isStreaming: true,
        content: 'AI는 ',
      });

      expect(responseState.isStreaming).toBe(true);

      // 6. 스트리밍 완료
      responseState = updateResponseDisplayState(responseState, {
        isStreaming: false,
        content: 'AI는 인공지능(Artificial Intelligence)의 약자입니다...',
        model: 'llama2',
        duration: 1500,
      });

      expect(responseState.isStreaming).toBe(false);
      expect(responseState.content).toContain('인공지능');

      // 7. 프롬프트 입력 상태 복원
      promptState = updatePromptInputState(promptState, {
        isLoading: false,
        isDisabled: false,
        value: '',
      });

      expect(promptState.isLoading).toBe(false);

      // 8. 진행률 컴포넌트 업데이트
      const progressConfig = createProgressConfig({
        showPercentage: true,
        animated: true,
      });

      let progressState = createProgressState({
        current: 1,
        total: 5,
      });

      const percentage = calculatePercentage(
        progressState.current,
        progressState.total
      );
      expect(percentage).toBe(20);
    });

    it('Toast 알림을 통한 사용자 피드백', () => {
      // 1. Toast 매니저 생성
      let manager = createToastManager();

      // 2. 성공 알림
      manager = addToast(manager, {
        type: 'success',
        message: '학습 기록이 저장되었습니다',
        duration: 3000,
      });

      expect(manager.toasts).toHaveLength(1);
      expect(manager.toasts[0].type).toBe('success');

      // 3. 에러 알림
      manager = addToast(manager, {
        type: 'error',
        message: 'Ollama 서버에 연결할 수 없습니다',
        action: {
          label: '재시도',
          onClick: () => {},
        },
      });

      expect(manager.toasts).toHaveLength(2);
      expect(manager.toasts[1].type).toBe('error');
      expect(manager.toasts[1].action?.label).toBe('재시도');

      // 4. 정보 알림
      manager = addToast(manager, {
        type: 'info',
        message: '새로운 학습 모듈이 해제되었습니다',
      });

      expect(manager.toasts).toHaveLength(3);
    });
  });

  describe('에러 처리 통합 시나리오', () => {
    it('Ollama 연결 에러가 사용자 친화적 메시지로 변환된다', () => {
      // 1. 네트워크 에러 시뮬레이션
      const networkError = new Error('fetch failed');
      const ollamaError = toOllamaError(networkError);

      expect(ollamaError.code).toBe(OllamaErrorCode.CONNECTION_FAILED);

      // 2. 사용자 친화적 메시지 생성
      const userMessage = formatErrorMessage(ollamaError);
      expect(userMessage).toContain('연결');
    });

    it('유효하지 않은 입력에 대한 에러 처리', async () => {
      const authService = new AuthService();

      // 빈 사용자명 로그인 시도
      await expect(authService.login('')).rejects.toThrow(
        '사용자명을 입력해주세요'
      );
      await expect(authService.login('   ')).rejects.toThrow(
        '사용자명을 입력해주세요'
      );
    });

    it('존재하지 않는 기록 조회 시 null 반환', async () => {
      const repository = createLocalStorageRepository(mockStorage);

      const record = await repository.findById('non-existent-id');
      expect(record).toBeNull();
    });

    it('존재하지 않는 기록 업데이트 시 에러 발생', async () => {
      const repository = createLocalStorageRepository(mockStorage);

      await expect(
        repository.update('non-existent-id', { rating: 5 })
      ).rejects.toThrow('Record not found');
    });
  });

  describe('인증 상태 변경 감지 통합 시나리오', () => {
    it('AuthObserver를 통해 인증 상태 변경을 감지한다', async () => {
      const authService = new AuthService();
      const observer = createAuthObserver(authService);

      const stateChanges: boolean[] = [];

      // 상태 변경 구독
      const unsubscribe = observer.subscribe((state) => {
        stateChanges.push(state.authenticated);
      });

      // 로그인
      await authService.login('observeduser');
      observer.notify(); // notify를 사용하여 구독자에게 알림

      // 로그아웃
      await authService.logout();
      observer.notify();

      // 정리
      unsubscribe();

      expect(stateChanges).toContain(true);
      expect(stateChanges).toContain(false);
    });
  });

  describe('학습 데이터 지속성 통합 시나리오', () => {
    it('세션 간 학습 기록이 유지된다', async () => {
      // 첫 번째 세션
      const authService1 = new AuthService();
      const user1 = await authService1.login('persistentuser');
      const repository1 = createLocalStorageRepository(mockStorage);

      const record = await repository1.create({
        userId: user1.id,
        prompt: '세션 테스트 프롬프트',
        response: '세션 테스트 응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['테스트'],
      });

      // 두 번째 세션 시뮬레이션 (새 인스턴스)
      const authService2 = new AuthService();
      const user2 = authService2.getCurrentUser();

      // 세션 복원 확인
      expect(user2).not.toBeNull();
      expect(user2?.username).toBe('persistentuser');

      // 학습 기록 유지 확인
      const repository2 = createLocalStorageRepository(mockStorage);
      const records = await repository2.findByUserId(user1.id);

      expect(records).toHaveLength(1);
      expect(records[0].prompt).toBe('세션 테스트 프롬프트');
    });

    it('학습 진행 상태가 세션 간 유지된다', async () => {
      // 첫 번째 세션
      const authService1 = new AuthService();
      const user1 = await authService1.login('progressuser');
      const progressService1 = createProgressService(mockStorage);

      const module = createTestModule('persistent-module');
      await progressService1.startModule(user1.id, module);
      await progressService1.completeExercise(
        user1.id,
        module.id,
        'ex-1'
      );

      // 두 번째 세션 시뮬레이션
      const progressService2 = createProgressService(mockStorage);
      const savedProgress = await progressService2.getProgress(
        user1.id,
        module.id
      );

      expect(savedProgress).not.toBeNull();
      expect(savedProgress?.exerciseProgress[0].completed).toBe(true);
    });
  });

  describe('복합 워크플로우 통합 시나리오', () => {
    it('전체 학습 사이클: 인증 → 모듈 시작 → 연습 → 기록 저장 → 평가 → 완료', async () => {
      // === 1. 사용자 인증 ===
      const authService = new AuthService();
      const user = await authService.login('fullcycleuser');
      expect(authService.isAuthenticated()).toBe(true);

      // === 2. 서비스 초기화 ===
      const repository = createLocalStorageRepository(mockStorage);
      const progressService = createProgressService(mockStorage);
      const evaluationService = createEvaluationService();
      const hintService = createHintService(mockStorage);

      // === 3. 학습 모듈 시작 ===
      const module = createTestModule('full-cycle-module');
      const progress = await progressService.startModule(user.id, module);
      expect(progress.status).toBe(ProgressStatus.IN_PROGRESS);

      // === 4. 힌트 등록 ===
      await hintService.registerModule(module);

      // === 5. 첫 번째 연습 수행 ===
      // 힌트 확인
      const hint = await hintService.requestHint(
        user.id,
        module.id,
        'ex-1',
        0
      );
      expect(hint.hint).toBeDefined();

      // 시도 기록
      const prompt1 = '좋은 프롬프트의 특징을 설명해줘';
      const response1 = '좋은 프롬프트는 명확하고 구체적입니다...';

      await progressService.recordAttempt(user.id, module.id, 'ex-1', {
        prompt: prompt1,
        response: response1,
        selfScore: 4,
      });

      // 학습 기록 저장
      const record1 = await repository.create({
        userId: user.id,
        prompt: prompt1,
        response: response1,
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['기초', '프롬프트'],
        lessonId: module.id,
        rating: 4,
      });

      // 연습 완료
      await progressService.completeExercise(user.id, module.id, 'ex-1');

      // === 6. 두 번째 연습 수행 ===
      const prompt2 = '역할을 부여하여 프롬프트를 개선: 너는 전문 교사야...';
      const response2 = '개선된 프롬프트 응답...';

      await progressService.recordAttempt(user.id, module.id, 'ex-2', {
        prompt: prompt2,
        response: response2,
        selfScore: 5,
      });

      await repository.create({
        userId: user.id,
        prompt: prompt2,
        response: response2,
        model: 'llama2',
        category: LearningCategory.INSTRUCTION,
        tags: ['역할부여', '개선'],
        lessonId: module.id,
        rating: 5,
      });

      await progressService.completeExercise(user.id, module.id, 'ex-2');

      // === 7. 모듈 완료 ===
      const completedProgress = await progressService.completeModule(
        user.id,
        module.id
      );
      expect(completedProgress.status).toBe(ProgressStatus.COMPLETED);

      // === 8. 종합 평가 ===
      const selfEvaluation = evaluationService.createSelfEvaluation({
        score: 5,
        notes: '전체 모듈 완료',
      });

      const criteria = evaluationService.getDefaultCriteria();
      const checklistEvaluation = evaluationService.createChecklistEvaluation({
        criteria,
        checkedItems: ['clarity', 'specificity'],
      });

      const combinedEval = evaluationService.combineEvaluations({
        selfEvaluation,
        checklistEvaluation,
        weights: { self: 0.5, checklist: 0.5 },
      });

      expect(combinedEval.finalScore).toBeGreaterThan(0);
      const grade = evaluationService.scoreToGrade(selfEvaluation.score);
      expect(grade).toBe('excellent');

      // === 9. 최종 통계 확인 ===
      const stats = await progressService.getStatistics(user.id);
      expect(stats.totalModulesStarted).toBe(1);
      expect(stats.totalModulesCompleted).toBe(1);
      expect(stats.totalAttempts).toBe(2);
      expect(stats.averageScore).toBe(4.5); // (4 + 5) / 2

      // 학습 기록 확인
      const allRecords = await repository.findByUserId(user.id);
      expect(allRecords.length).toBe(2);

      // === 10. 로그아웃 ===
      await authService.logout();
      expect(authService.isAuthenticated()).toBe(false);
    });
  });
});
