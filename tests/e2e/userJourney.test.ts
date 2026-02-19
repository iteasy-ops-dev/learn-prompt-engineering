/**
 * E2E 테스트 - 사용자 여정 (User Journey)
 * @spec specs/01-auth.md, specs/02-ollama-api.md, specs/03-crud.md, specs/04-learning-module.md, specs/05-ui-ux.md
 *
 * 이 테스트는 실제 사용자가 애플리케이션을 사용하는 전체 여정을 시뮬레이션합니다:
 * 1. 신규 사용자 가입 및 로그인
 * 2. 학습 모듈 탐색 및 시작
 * 3. 프롬프트 작성 및 AI 응답 받기
 * 4. 학습 기록 저장 및 평가
 * 5. 세션 관리 및 데이터 지속성
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Auth 모듈
import { AuthService, STORAGE_KEYS } from '../../src/auth/authService';
import {
  requireAuth,
  createAuthObserver,
  withAuth,
} from '../../src/auth/authMiddleware';

// Learning 모듈
import {
  createLocalStorageRepository,
  LearningCategory,
} from '../../src/learning';
import type { CreateLearningRecordInput } from '../../src/learning';

// Module 모듈
import {
  createProgressService,
  createEvaluationService,
  createHintService,
  ExerciseType,
  ProgressStatus,
} from '../../src/module';
import type { LearningModule, Exercise } from '../../src/module';

// Ollama 모듈
import { OllamaErrorCode } from '../../src/ollama';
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
  removeToast,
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
 * 샘플 학습 커리큘럼 생성
 */
function createSampleCurriculum(): LearningModule[] {
  return [
    {
      id: 'module-basics',
      level: 1,
      order: 1,
      title: '프롬프트란 무엇인가?',
      description: 'LLM과 대화하는 기본 방법을 배웁니다',
      content: {
        explanation: '# 프롬프트 기초\n\n프롬프트는 AI에게 보내는 지시문입니다.',
        examples: [
          {
            title: '간단한 질문',
            goodPrompt: '한국의 수도는 어디인가요?',
            explanation: '명확하고 직접적인 질문',
          },
        ],
        tips: ['명확하게 작성하세요', '구체적으로 요청하세요'],
        commonMistakes: ['너무 모호하게 작성', '맥락 없이 질문'],
      },
      exercises: [
        {
          id: 'ex-basics-1',
          type: ExerciseType.FREE_FORM,
          instruction: '간단한 질문 프롬프트를 작성해보세요',
          hints: ['무엇을 알고 싶은지 생각해보세요', '한 문장으로 작성해보세요'],
          evaluationCriteria: ['명확성', '구체성'],
        },
      ],
      estimatedMinutes: 10,
    },
    {
      id: 'module-instructions',
      level: 1,
      order: 2,
      title: '지시형 프롬프트',
      description: '효과적인 지시를 내리는 방법을 배웁니다',
      content: {
        explanation: '# 지시형 프롬프트\n\nAI에게 특정 작업을 요청하는 프롬프트입니다.',
        examples: [
          {
            title: '요약 요청',
            badPrompt: '요약해줘',
            goodPrompt: '다음 글을 3문장으로 요약해줘: [글 내용]',
            explanation: '구체적인 출력 형식 지정',
          },
        ],
        tips: ['출력 형식을 명시하세요', '길이 제한을 지정하세요'],
        commonMistakes: ['형식 지정 누락', '애매한 지시'],
      },
      exercises: [
        {
          id: 'ex-instructions-1',
          type: ExerciseType.IMPROVE,
          instruction: '"요약해줘"를 더 효과적인 프롬프트로 개선해보세요',
          hints: ['길이 제한 추가', '출력 형식 지정', '대상 청중 명시'],
          templatePrompt: '{{text}}를 요약해줘',
          evaluationCriteria: ['구체성', '개선도'],
        },
        {
          id: 'ex-instructions-2',
          type: ExerciseType.FILL_BLANK,
          instruction: '빈칸을 채워 완성된 지시형 프롬프트를 만드세요',
          hints: ['출력 형식 고려'],
          templatePrompt: '다음 글을 {{length}}로 요약해줘: {{text}}',
          evaluationCriteria: ['완성도'],
        },
      ],
      estimatedMinutes: 15,
    },
    {
      id: 'module-roleplay',
      level: 2,
      order: 3,
      title: '역할 부여하기',
      description: 'AI에게 역할을 부여하여 더 나은 응답을 얻는 방법',
      content: {
        explanation: '# 역할 부여\n\n"너는 ~이다"로 시작하여 AI에게 특정 전문가 역할을 부여합니다.',
        examples: [
          {
            title: '전문가 역할',
            goodPrompt: '너는 10년 경력의 웹 개발자야. 초보자에게 React를 설명해줘.',
            explanation: '역할과 대상 청중 모두 명시',
          },
        ],
        tips: ['구체적인 역할 설정', '맥락 제공'],
        commonMistakes: ['역할만 부여하고 요청 누락'],
      },
      exercises: [
        {
          id: 'ex-roleplay-1',
          type: ExerciseType.FREE_FORM,
          instruction: 'AI에게 특정 전문가 역할을 부여하고 질문하는 프롬프트를 작성하세요',
          hints: ['어떤 전문가가 필요한지 생각', '경력이나 특성 추가', '구체적인 질문 포함'],
          evaluationCriteria: ['역할 구체성', '요청 명확성', '맥락 제공'],
        },
      ],
      estimatedMinutes: 15,
    },
  ];
}

/**
 * Ollama 응답 시뮬레이션
 */
function simulateOllamaResponse(prompt: string): string {
  if (prompt.includes('수도')) {
    return '한국의 수도는 서울입니다.';
  }
  if (prompt.includes('요약')) {
    return '요약된 내용입니다...';
  }
  if (prompt.includes('React')) {
    return 'React는 사용자 인터페이스를 구축하기 위한 JavaScript 라이브러리입니다...';
  }
  return 'AI 응답입니다. 프롬프트에 대한 답변을 생성했습니다.';
}

describe('E2E: User Journey Tests', () => {
  let mockStorage: Storage;

  beforeEach(() => {
    mockStorage = createMockStorage();
    Object.defineProperty(global, 'localStorage', {
      value: mockStorage,
      writable: true,
    });
    mockStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('시나리오 1: 신규 사용자의 첫 학습 여정', () => {
    it('신규 사용자가 가입하고 첫 번째 학습 모듈을 완료한다', async () => {
      // === 1단계: 사용자 가입 및 로그인 ===
      const authService = new AuthService();

      // 사용자명 입력 및 로그인 (신규 사용자 자동 생성)
      const user = await authService.login('newbie');

      expect(user.username).toBe('newbie');
      expect(authService.isAuthenticated()).toBe(true);

      // 환영 토스트 메시지 표시
      let toastManager = createToastManager();
      toastManager = addToast(toastManager, {
        type: 'success',
        message: '환영합니다! 프롬프트 엔지니어링 학습을 시작해보세요.',
        duration: 5000,
      });
      expect(toastManager.toasts).toHaveLength(1);
      expect(toastManager.toasts[0].type).toBe('success');

      // === 2단계: 학습 모듈 탐색 ===
      const curriculum = createSampleCurriculum();
      const progressService = createProgressService(mockStorage);
      const hintService = createHintService(mockStorage);

      // 첫 번째 모듈 선택 (프롬프트 기초)
      const firstModule = curriculum[0];
      expect(firstModule.title).toBe('프롬프트란 무엇인가?');

      // 모듈 시작
      const progress = await progressService.startModule(user.id, firstModule);
      expect(progress.status).toBe(ProgressStatus.IN_PROGRESS);

      // === 3단계: 학습 콘텐츠 학습 ===
      // 힌트 시스템 등록
      await hintService.registerModule(firstModule);

      // 학습 콘텐츠 확인
      expect(firstModule.content.explanation).toContain('프롬프트 기초');
      expect(firstModule.content.examples).toHaveLength(1);
      expect(firstModule.content.tips).toHaveLength(2);

      // === 4단계: 연습 수행 ===
      const exercise = firstModule.exercises[0];

      // UI 상태 - 프롬프트 입력
      const promptConfig = createPromptInputConfig({
        placeholder: exercise.instruction,
        maxLength: 500,
        showCharacterCount: true,
      });

      let promptState = createPromptInputState({
        initialValue: '',
        isDisabled: false,
        isLoading: false,
      });

      // 힌트 요청
      const hint = await hintService.requestHint(user.id, firstModule.id, exercise.id, 0);
      expect(hint.hint).toBe('무엇을 알고 싶은지 생각해보세요');
      expect(hint.hasMore).toBe(true);

      // 프롬프트 작성
      const userPrompt = '한국의 수도는 어디인가요?';
      promptState = updatePromptInputState(promptState, { value: userPrompt });

      // 유효성 검증
      const validation = validatePromptInput(promptState.value, promptConfig);
      expect(validation.isValid).toBe(true);

      // 제출 상태로 변경
      promptState = updatePromptInputState(promptState, {
        isLoading: true,
        isDisabled: true,
      });

      // === 5단계: AI 응답 받기 ===
      const responseConfig = createResponseDisplayConfig({
        enableCopy: true,
        showMetadata: true,
      });

      let responseState = createResponseDisplayState({
        initialContent: '',
        isStreaming: false,
      });

      // 스트리밍 시작 (시뮬레이션)
      responseState = updateResponseDisplayState(responseState, {
        isStreaming: true,
      });

      // 응답 생성
      const aiResponse = simulateOllamaResponse(userPrompt);

      // 스트리밍 완료
      responseState = updateResponseDisplayState(responseState, {
        isStreaming: false,
        content: aiResponse,
        model: 'llama2',
        duration: 1200,
      });

      expect(responseState.content).toContain('서울');

      // 프롬프트 입력 상태 복원
      promptState = updatePromptInputState(promptState, {
        isLoading: false,
        isDisabled: false,
      });

      // === 6단계: 학습 기록 저장 ===
      const repository = createLocalStorageRepository(mockStorage);

      const recordInput: CreateLearningRecordInput = {
        userId: user.id,
        prompt: userPrompt,
        response: aiResponse,
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['기초', '첫 질문'],
        lessonId: firstModule.id,
      };

      const record = await repository.create(recordInput);
      expect(record.id).toBeDefined();
      expect(record.prompt).toBe(userPrompt);

      // 시도 기록
      await progressService.recordAttempt(user.id, firstModule.id, exercise.id, {
        prompt: userPrompt,
        response: aiResponse,
        selfScore: 4,
      });

      // === 7단계: 자기 평가 ===
      const evaluationService = createEvaluationService();

      const selfEval = evaluationService.createSelfEvaluation({
        score: 4,
        notes: '첫 번째 프롬프트 완성!',
      });

      expect(selfEval.score).toBe(4);

      // 학습 기록에 평가 추가
      await repository.update(record.id, {
        rating: selfEval.score,
        notes: selfEval.notes,
      });

      // 연습 완료
      await progressService.completeExercise(user.id, firstModule.id, exercise.id);

      // === 8단계: 모듈 완료 ===
      const completedProgress = await progressService.completeModule(user.id, firstModule.id);
      expect(completedProgress.status).toBe(ProgressStatus.COMPLETED);
      expect(completedProgress.completedAt).toBeDefined();

      // 진행률 표시
      const progressConfig = createProgressConfig({
        showPercentage: true,
        animated: true,
      });

      const progressState = createProgressState({
        current: 1,
        total: curriculum.length,
      });

      const percentage = calculatePercentage(progressState.current, progressState.total);
      expect(percentage).toBeCloseTo(33.33, 1);

      // 완료 토스트
      toastManager = addToast(toastManager, {
        type: 'success',
        message: '첫 번째 모듈을 완료했습니다! 🎉',
        duration: 5000,
      });

      // 통계 확인
      const stats = await progressService.getStatistics(user.id);
      expect(stats.totalModulesStarted).toBe(1);
      expect(stats.totalModulesCompleted).toBe(1);
      expect(stats.totalAttempts).toBe(1);
    });
  });

  describe('시나리오 2: 기존 사용자의 연속 학습', () => {
    it('기존 사용자가 이전 세션에서 이어서 학습한다', async () => {
      // === 1단계: 첫 번째 세션 - 사용자 생성 및 학습 시작 ===
      const authService1 = new AuthService();
      const user = await authService1.login('returning_user');

      const curriculum = createSampleCurriculum();
      const progressService1 = createProgressService(mockStorage);
      const repository1 = createLocalStorageRepository(mockStorage);

      // 첫 번째 모듈 시작
      await progressService1.startModule(user.id, curriculum[0]);

      // 학습 기록 저장
      const record1 = await repository1.create({
        userId: user.id,
        prompt: '테스트 프롬프트',
        response: '테스트 응답',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['테스트'],
        lessonId: curriculum[0].id,
        rating: 5,
      });

      // 연습 완료 및 모듈 완료
      await progressService1.completeExercise(user.id, curriculum[0].id, curriculum[0].exercises[0].id);
      await progressService1.completeModule(user.id, curriculum[0].id);

      // === 2단계: 두 번째 세션 - 세션 복원 및 연속 학습 ===
      // 새 AuthService 인스턴스 (세션 자동 복원)
      const authService2 = new AuthService();

      // 세션이 복원되었는지 확인
      expect(authService2.isAuthenticated()).toBe(true);
      const restoredUser = authService2.getCurrentUser();
      expect(restoredUser?.username).toBe('returning_user');

      // 진행 상태 복원
      const progressService2 = createProgressService(mockStorage);
      const firstModuleProgress = await progressService2.getProgress(user.id, curriculum[0].id);
      expect(firstModuleProgress?.status).toBe(ProgressStatus.COMPLETED);

      // 이전 학습 기록 확인
      const repository2 = createLocalStorageRepository(mockStorage);
      const previousRecords = await repository2.findByUserId(user.id);
      expect(previousRecords).toHaveLength(1);
      expect(previousRecords[0].id).toBe(record1.id);

      // 다음 모듈 시작 (지시형 프롬프트)
      const secondModule = curriculum[1];
      const secondProgress = await progressService2.startModule(user.id, secondModule);
      expect(secondProgress.status).toBe(ProgressStatus.IN_PROGRESS);

      // 두 번째 모듈 연습 수행
      await progressService2.recordAttempt(user.id, secondModule.id, secondModule.exercises[0].id, {
        prompt: '다음 글을 3문장으로 요약해줘: [글 내용]',
        response: '요약된 내용입니다...',
        selfScore: 5,
      });

      // 새 학습 기록 저장
      await repository2.create({
        userId: user.id,
        prompt: '다음 글을 3문장으로 요약해줘: [글 내용]',
        response: '요약된 내용입니다...',
        model: 'llama2',
        category: LearningCategory.INSTRUCTION,
        tags: ['지시형', '요약'],
        lessonId: secondModule.id,
        rating: 5,
      });

      // 전체 학습 기록 확인
      const allRecords = await repository2.findByUserId(user.id);
      expect(allRecords).toHaveLength(2);

      // 전체 통계 확인
      const stats = await progressService2.getStatistics(user.id);
      expect(stats.totalModulesStarted).toBe(2);
      expect(stats.totalModulesCompleted).toBe(1);
      // 두 번째 세션에서 1번의 시도만 기록됨 (첫 번째 세션의 기록은 progressService1에서)
      expect(stats.totalAttempts).toBeGreaterThanOrEqual(1);
    });
  });

  describe('시나리오 3: 에러 상황 처리', () => {
    it('네트워크 에러 발생 시 사용자 친화적 에러 메시지를 표시한다', async () => {
      // 사용자 로그인
      const authService = new AuthService();
      await authService.login('error_test_user');

      // 네트워크 에러 시뮬레이션
      const networkError = new Error('fetch failed: ECONNREFUSED');
      const ollamaError = toOllamaError(networkError);

      expect(ollamaError.code).toBe(OllamaErrorCode.CONNECTION_FAILED);

      // 사용자 친화적 메시지 생성
      const userMessage = formatErrorMessage(ollamaError);
      expect(userMessage).toContain('연결');

      // 에러 토스트 표시
      let toastManager = createToastManager();
      toastManager = addToast(toastManager, {
        type: 'error',
        message: userMessage,
        action: {
          label: '재시도',
          onClick: () => {},
        },
      });

      expect(toastManager.toasts[0].type).toBe('error');
      expect(toastManager.toasts[0].action?.label).toBe('재시도');

      // 에러 토스트 제거
      const toastId = toastManager.toasts[0].id;
      toastManager = removeToast(toastManager, toastId);
      expect(toastManager.toasts).toHaveLength(0);
    });

    it('유효하지 않은 프롬프트 입력을 방지한다', () => {
      const promptConfig = createPromptInputConfig({
        maxLength: 100,
        minLength: 5,
      });

      // 너무 짧은 프롬프트
      const shortValidation = validatePromptInput('abc', promptConfig);
      expect(shortValidation.isValid).toBe(false);
      expect(shortValidation.isTooShort).toBe(true);
      expect(shortValidation.errorMessage).toContain('최소');

      // 너무 긴 프롬프트
      const longPrompt = 'a'.repeat(150);
      const longValidation = validatePromptInput(longPrompt, promptConfig);
      expect(longValidation.isValid).toBe(false);
      expect(longValidation.isTooLong).toBe(true);
      expect(longValidation.errorMessage).toContain('이내');

      // 빈 프롬프트
      const emptyValidation = validatePromptInput('', promptConfig);
      expect(emptyValidation.isValid).toBe(false);
      expect(emptyValidation.isEmpty).toBe(true);

      // 유효한 프롬프트
      const validPrompt = '이것은 유효한 프롬프트입니다';
      const validValidation = validatePromptInput(validPrompt, promptConfig);
      expect(validValidation.isValid).toBe(true);
    });

    it('인증되지 않은 상태에서 보호된 작업 시도 시 에러를 표시한다', () => {
      const authService = new AuthService();

      // 인증 전 상태 확인
      const authResult = requireAuth(authService);
      expect(authResult.authenticated).toBe(false);

      // 보호된 작업 시도
      const protectedAction = withAuth(authService, () => 'protected data');
      const result = protectedAction();

      expect(result.success).toBe(false);
      expect(result.error).toBe('로그인이 필요합니다');

      // 로그인 필요 토스트 표시
      let toastManager = createToastManager();
      toastManager = addToast(toastManager, {
        type: 'warning',
        message: '로그인이 필요합니다',
        action: {
          label: '로그인',
          onClick: () => {},
        },
      });

      expect(toastManager.toasts[0].type).toBe('warning');
    });
  });

  describe('시나리오 4: 복합 학습 흐름', () => {
    it('여러 모듈을 순차적으로 학습하고 종합 평가를 받는다', async () => {
      // === 사용자 로그인 ===
      const authService = new AuthService();
      const user = await authService.login('advanced_learner');

      // === 서비스 초기화 ===
      const curriculum = createSampleCurriculum();
      const progressService = createProgressService(mockStorage);
      const evaluationService = createEvaluationService();
      const hintService = createHintService(mockStorage);
      const repository = createLocalStorageRepository(mockStorage);

      // 모든 모듈 힌트 등록
      for (const module of curriculum) {
        await hintService.registerModule(module);
      }

      // === 모듈 1: 프롬프트 기초 ===
      const module1 = curriculum[0];
      await progressService.startModule(user.id, module1);

      await progressService.recordAttempt(user.id, module1.id, module1.exercises[0].id, {
        prompt: '한국의 인구는 몇 명인가요?',
        response: '한국의 인구는 약 5,100만 명입니다.',
        selfScore: 5,
      });

      await repository.create({
        userId: user.id,
        prompt: '한국의 인구는 몇 명인가요?',
        response: '한국의 인구는 약 5,100만 명입니다.',
        model: 'llama2',
        category: LearningCategory.BASIC,
        tags: ['기초'],
        lessonId: module1.id,
        rating: 5,
      });

      await progressService.completeExercise(user.id, module1.id, module1.exercises[0].id);
      await progressService.completeModule(user.id, module1.id);

      // === 모듈 2: 지시형 프롬프트 ===
      const module2 = curriculum[1];
      await progressService.startModule(user.id, module2);

      // 연습 1
      await progressService.recordAttempt(user.id, module2.id, module2.exercises[0].id, {
        prompt: '다음 글을 3문장으로 요약해줘. 중요한 키워드를 포함해서 작성해줘.',
        response: '요약된 내용...',
        selfScore: 4,
      });
      await progressService.completeExercise(user.id, module2.id, module2.exercises[0].id);

      // 연습 2
      await progressService.recordAttempt(user.id, module2.id, module2.exercises[1].id, {
        prompt: '다음 글을 2-3문장으로 요약해줘: [텍스트]',
        response: '요약된 내용...',
        selfScore: 5,
      });
      await progressService.completeExercise(user.id, module2.id, module2.exercises[1].id);
      await progressService.completeModule(user.id, module2.id);

      // === 모듈 3: 역할 부여 ===
      const module3 = curriculum[2];
      await progressService.startModule(user.id, module3);

      await progressService.recordAttempt(user.id, module3.id, module3.exercises[0].id, {
        prompt: '너는 15년 경력의 영어 선생님이야. 초보자에게 영어 문법의 기초를 친절하게 설명해줘.',
        response: '영어 문법의 기초...',
        selfScore: 5,
      });
      await progressService.completeExercise(user.id, module3.id, module3.exercises[0].id);
      await progressService.completeModule(user.id, module3.id);

      // === 종합 평가 ===
      const stats = await progressService.getStatistics(user.id);

      expect(stats.totalModulesStarted).toBe(3);
      expect(stats.totalModulesCompleted).toBe(3);
      expect(stats.totalAttempts).toBe(4);
      expect(stats.averageScore).toBeGreaterThanOrEqual(4);

      // 종합 평가 생성
      const selfEvaluation = evaluationService.createSelfEvaluation({
        score: 5,
        notes: '전체 커리큘럼 완료',
      });

      const criteria = evaluationService.getDefaultCriteria();
      const checklistEvaluation = evaluationService.createChecklistEvaluation({
        criteria,
        checkedItems: ['clarity', 'specificity', 'formatting'],
      });

      const combinedEval = evaluationService.combineEvaluations({
        selfEvaluation,
        checklistEvaluation,
        weights: { self: 0.6, checklist: 0.4 },
      });

      expect(combinedEval.finalScore).toBeGreaterThan(0);

      const grade = evaluationService.scoreToGrade(selfEvaluation.score);
      expect(grade).toBe('excellent');

      // 진행률 100%
      const totalProgress = calculatePercentage(3, curriculum.length);
      expect(totalProgress).toBe(100);

      // 완료 토스트
      let toastManager = createToastManager();
      toastManager = addToast(toastManager, {
        type: 'success',
        message: '🎓 축하합니다! 모든 학습 모듈을 완료했습니다!',
        duration: 10000,
      });
      toastManager = addToast(toastManager, {
        type: 'info',
        message: `최종 점수: ${combinedEval.finalScore.toFixed(1)}점`,
      });

      expect(toastManager.toasts).toHaveLength(2);
    });
  });

  describe('시나리오 5: 인증 상태 변경 감지', () => {
    it('로그인/로그아웃 시 UI가 적절히 반응한다', async () => {
      const authService = new AuthService();
      const observer = createAuthObserver(authService);

      const authStates: boolean[] = [];

      // 인증 상태 변경 구독
      const unsubscribe = observer.subscribe((state) => {
        authStates.push(state.authenticated);
      });

      // 초기 상태 확인
      expect(authService.isAuthenticated()).toBe(false);

      // 로그인
      await authService.login('observer_user');
      observer.notify();
      expect(authStates[authStates.length - 1]).toBe(true);

      // UI 상태 변경 시뮬레이션
      let promptState = createPromptInputState({
        initialValue: '',
        isDisabled: !authService.isAuthenticated(),
        isLoading: false,
      });
      expect(promptState.isDisabled).toBe(false);

      // 로그아웃
      await authService.logout();
      observer.notify();
      expect(authStates[authStates.length - 1]).toBe(false);

      // UI 상태 변경
      promptState = updatePromptInputState(promptState, {
        isDisabled: !authService.isAuthenticated(),
        value: '',
      });
      expect(promptState.isDisabled).toBe(true);

      // 구독 해제
      unsubscribe();
      expect(authStates.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('시나리오 6: 학습 기록 검색 및 필터링', () => {
    it('사용자가 과거 학습 기록을 검색하고 필터링한다', async () => {
      // 사용자 로그인 및 샘플 데이터 생성
      const authService = new AuthService();
      const user = await authService.login('search_user');
      const repository = createLocalStorageRepository(mockStorage);

      // 다양한 학습 기록 생성
      const records = [
        {
          prompt: 'React란 무엇인가요?',
          response: 'React는 UI 라이브러리입니다.',
          category: LearningCategory.BASIC,
          tags: ['React', '프론트엔드'],
        },
        {
          prompt: '다음 코드를 설명해줘: function add(a, b) { return a + b; }',
          response: '이 함수는 두 숫자를 더하는 함수입니다.',
          category: LearningCategory.INSTRUCTION,
          tags: ['JavaScript', '코드설명'],
        },
        {
          prompt: '너는 시니어 백엔드 개발자야. API 설계 원칙을 알려줘.',
          response: 'API 설계의 기본 원칙...',
          category: LearningCategory.ROLEPLAY,
          tags: ['백엔드', 'API'],
        },
        {
          prompt: 'Python과 JavaScript의 차이점을 설명해줘',
          response: 'Python과 JavaScript의 주요 차이점...',
          category: LearningCategory.BASIC,
          tags: ['Python', 'JavaScript', '비교'],
        },
      ];

      for (const record of records) {
        await repository.create({
          userId: user.id,
          prompt: record.prompt,
          response: record.response,
          model: 'llama2',
          category: record.category,
          tags: record.tags,
        });
      }

      // 전체 기록 조회
      const allRecords = await repository.findByUserId(user.id);
      expect(allRecords).toHaveLength(4);

      // 키워드 검색
      const reactSearchResults = await repository.search(user.id, 'React');
      expect(reactSearchResults).toHaveLength(1);
      expect(reactSearchResults[0].prompt).toContain('React');

      const jsSearchResults = await repository.search(user.id, 'JavaScript');
      // JavaScript는 프롬프트 내용에 포함된 것만 검색됨
      expect(jsSearchResults.length).toBeGreaterThanOrEqual(1);

      // 카테고리 필터링
      const basicRecords = await repository.findByUserId(user.id, {
        category: LearningCategory.BASIC,
      });
      expect(basicRecords).toHaveLength(2);

      const roleplayRecords = await repository.findByUserId(user.id, {
        category: LearningCategory.ROLEPLAY,
      });
      expect(roleplayRecords).toHaveLength(1);

      // 태그 필터링
      const frontendRecords = await repository.findByUserId(user.id, {
        tags: ['프론트엔드'],
      });
      expect(frontendRecords).toHaveLength(1);

      // 정렬
      const sortedByDate = await repository.findByUserId(user.id, {
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      expect(sortedByDate[0].createdAt.getTime()).toBeGreaterThanOrEqual(
        sortedByDate[sortedByDate.length - 1].createdAt.getTime()
      );

      // 페이지네이션
      const page1 = await repository.findByUserId(user.id, {
        limit: 2,
        offset: 0,
      });
      expect(page1).toHaveLength(2);

      const page2 = await repository.findByUserId(user.id, {
        limit: 2,
        offset: 2,
      });
      expect(page2).toHaveLength(2);
    });
  });
});
