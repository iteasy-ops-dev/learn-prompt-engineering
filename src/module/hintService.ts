/**
 * 힌트/가이드 시스템
 * @spec specs/04-learning-module.md
 *
 * 학습자에게 단계별 힌트와 가이드를 제공하는 서비스
 * - 단계별 힌트 제공
 * - 힌트 사용 횟수 추적
 * - 힌트 본 후에도 완료 가능
 */

import { LearningModule, Exercise } from './types';
import { StorageInterface } from './progressService';

/**
 * 가이드 유형 열거형
 */
export enum GuideType {
  /** 팁 */
  TIPS = 'tips',
  /** 흔한 실수 */
  COMMON_MISTAKES = 'common_mistakes',
  /** 평가 기준 */
  EVALUATION_CRITERIA = 'evaluation_criteria',
}

/**
 * 힌트 결과 인터페이스
 */
export interface HintResult {
  /** 힌트 내용 */
  hint: string;
  /** 현재 힌트 인덱스 (0부터 시작) */
  currentIndex: number;
  /** 총 힌트 개수 */
  totalHints: number;
  /** 더 많은 힌트가 있는지 여부 */
  hasMore: boolean;
}

/**
 * 힌트 사용 정보 인터페이스
 */
export interface HintUsage {
  /** 연습 ID */
  exerciseId: string;
  /** 사용한 힌트 개수 */
  usedCount: number;
  /** 사용한 힌트 인덱스 목록 */
  usedIndices: number[];
  /** 총 힌트 개수 */
  totalHints: number;
  /** 완료 가능 여부 (힌트를 사용해도 항상 true) */
  canComplete: boolean;
}

/**
 * 가이드 콘텐츠 인터페이스
 */
export interface GuideContent {
  /** 가이드 유형 */
  type: GuideType;
  /** 가이드 내용 목록 */
  contents: string[];
}

/**
 * 힌트 서비스 에러 클래스
 */
export class HintServiceError extends Error {
  constructor(
    message: string,
    public code: HintErrorCode
  ) {
    super(message);
    this.name = 'HintServiceError';
  }
}

/**
 * 힌트 에러 코드
 */
export enum HintErrorCode {
  MODULE_NOT_FOUND = 'MODULE_NOT_FOUND',
  EXERCISE_NOT_FOUND = 'EXERCISE_NOT_FOUND',
  INVALID_HINT_INDEX = 'INVALID_HINT_INDEX',
  NO_MORE_HINTS = 'NO_MORE_HINTS',
}

/**
 * 힌트 서비스 인터페이스
 */
export interface HintService {
  /**
   * 학습 모듈 등록
   * @param module 학습 모듈
   */
  registerModule(module: LearningModule): Promise<void>;

  /**
   * 특정 인덱스의 힌트 요청
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @param hintIndex 힌트 인덱스 (0부터 시작)
   * @returns 힌트 결과
   */
  requestHint(
    userId: string,
    moduleId: string,
    exerciseId: string,
    hintIndex: number
  ): Promise<HintResult>;

  /**
   * 다음 힌트 요청 (자동으로 다음 인덱스)
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @returns 힌트 결과
   */
  requestNextHint(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): Promise<HintResult>;

  /**
   * 힌트 사용 정보 조회
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @returns 힌트 사용 정보
   */
  getHintUsage(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): Promise<HintUsage>;

  /**
   * 모듈의 모든 연습에 대한 힌트 사용 현황 조회
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @returns 힌트 사용 정보 배열
   */
  getAllHintsUsage(userId: string, moduleId: string): Promise<HintUsage[]>;

  /**
   * 특정 연습의 힌트 사용 기록 초기화
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   */
  resetHintUsage(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): Promise<void>;

  /**
   * 모듈의 모든 연습의 힌트 사용 기록 초기화
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   */
  resetAllHintsUsage(userId: string, moduleId: string): Promise<void>;

  /**
   * 가이드 조회 (팁, 흔한 실수 등)
   * @param moduleId 모듈 ID
   * @param type 가이드 유형
   * @returns 가이드 콘텐츠
   */
  getGuide(moduleId: string, type: GuideType): Promise<GuideContent>;

  /**
   * 연습별 가이드 조회 (평가 기준 등)
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @param type 가이드 유형
   * @returns 가이드 콘텐츠
   */
  getExerciseGuide(
    moduleId: string,
    exerciseId: string,
    type: GuideType
  ): Promise<GuideContent>;

  /**
   * 사용 가능한 힌트 개수 조회
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @returns 남은 힌트 개수
   */
  getAvailableHintCount(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): Promise<number>;

  /**
   * 미사용 힌트가 있는지 확인
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @returns 미사용 힌트 존재 여부
   */
  hasUnusedHints(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): Promise<boolean>;
}

/**
 * 저장 키
 */
const HINTS_REGISTRY_KEY = 'hints_registry';
const HINTS_USAGE_KEY = 'hints_usage';

/**
 * 저장된 모듈 힌트 정보
 */
interface StoredModuleHints {
  moduleId: string;
  exercises: {
    exerciseId: string;
    hints: string[];
    evaluationCriteria: string[];
  }[];
  tips: string[];
  commonMistakes: string[];
}

/**
 * 저장된 힌트 사용 정보
 */
interface StoredHintUsage {
  [userModuleKey: string]: {
    [exerciseId: string]: number[];
  };
}

/**
 * 힌트 서비스 생성
 * @param storage 스토리지 인터페이스 (기본값: localStorage)
 * @returns HintService 인스턴스
 */
export function createHintService(
  storage: StorageInterface = typeof window !== 'undefined'
    ? window.localStorage
    : ({
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {},
      } as StorageInterface)
): HintService {
  // 메모리 캐시
  let registryCache: Map<string, StoredModuleHints> = new Map();
  let usageCache: StoredHintUsage = {};
  let isInitialized = false;

  /**
   * 스토리지에서 데이터 로드
   */
  function loadFromStorage(): void {
    if (isInitialized) return;

    try {
      // 힌트 레지스트리 로드
      const registryData = storage.getItem(HINTS_REGISTRY_KEY);
      if (registryData) {
        const parsed = JSON.parse(registryData) as Record<
          string,
          StoredModuleHints
        >;
        registryCache = new Map(Object.entries(parsed));
      }

      // 사용 정보 로드
      const usageData = storage.getItem(HINTS_USAGE_KEY);
      if (usageData) {
        usageCache = JSON.parse(usageData) as StoredHintUsage;
      }
    } catch {
      registryCache = new Map();
      usageCache = {};
    }

    isInitialized = true;
  }

  /**
   * 데이터를 스토리지에 저장
   */
  function saveToStorage(): void {
    const registryData: Record<string, StoredModuleHints> = {};
    registryCache.forEach((hints, moduleId) => {
      registryData[moduleId] = hints;
    });
    storage.setItem(HINTS_REGISTRY_KEY, JSON.stringify(registryData));
    storage.setItem(HINTS_USAGE_KEY, JSON.stringify(usageCache));
  }

  /**
   * 사용자-모듈 키 생성
   */
  function createUserModuleKey(userId: string, moduleId: string): string {
    return `${userId}:${moduleId}`;
  }

  /**
   * 연습 정보 조회
   */
  function getExerciseHints(
    moduleId: string,
    exerciseId: string
  ): { hints: string[]; evaluationCriteria: string[] } | null {
    const moduleHints = registryCache.get(moduleId);
    if (!moduleHints) return null;

    const exercise = moduleHints.exercises.find(
      (e) => e.exerciseId === exerciseId
    );
    return exercise || null;
  }

  /**
   * 사용한 힌트 인덱스 조회
   */
  function getUsedIndices(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): number[] {
    const key = createUserModuleKey(userId, moduleId);
    return usageCache[key]?.[exerciseId] || [];
  }

  /**
   * 힌트 사용 기록
   */
  function recordHintUsage(
    userId: string,
    moduleId: string,
    exerciseId: string,
    hintIndex: number
  ): void {
    const key = createUserModuleKey(userId, moduleId);

    if (!usageCache[key]) {
      usageCache[key] = {};
    }

    if (!usageCache[key][exerciseId]) {
      usageCache[key][exerciseId] = [];
    }

    // 중복 기록 방지
    if (!usageCache[key][exerciseId].includes(hintIndex)) {
      usageCache[key][exerciseId].push(hintIndex);
      saveToStorage();
    }
  }

  return {
    async registerModule(module: LearningModule): Promise<void> {
      loadFromStorage();

      // 이미 등록된 경우 힌트 정보만 업데이트 (사용 기록은 유지)
      const storedHints: StoredModuleHints = {
        moduleId: module.id,
        exercises: module.exercises.map((ex) => ({
          exerciseId: ex.id,
          hints: ex.hints,
          evaluationCriteria: ex.evaluationCriteria,
        })),
        tips: module.content.tips,
        commonMistakes: module.content.commonMistakes,
      };

      registryCache.set(module.id, storedHints);
      saveToStorage();
    },

    async requestHint(
      userId: string,
      moduleId: string,
      exerciseId: string,
      hintIndex: number
    ): Promise<HintResult> {
      loadFromStorage();

      const exerciseData = getExerciseHints(moduleId, exerciseId);

      if (!registryCache.has(moduleId)) {
        throw new HintServiceError(
          `모듈을 찾을 수 없습니다: ${moduleId}`,
          HintErrorCode.MODULE_NOT_FOUND
        );
      }

      if (!exerciseData) {
        throw new HintServiceError(
          `연습을 찾을 수 없습니다: ${exerciseId}`,
          HintErrorCode.EXERCISE_NOT_FOUND
        );
      }

      const { hints } = exerciseData;

      if (hintIndex < 0 || hintIndex >= hints.length) {
        throw new HintServiceError(
          `잘못된 힌트 인덱스입니다: ${hintIndex} (유효 범위: 0-${hints.length - 1})`,
          HintErrorCode.INVALID_HINT_INDEX
        );
      }

      // 힌트 사용 기록
      recordHintUsage(userId, moduleId, exerciseId, hintIndex);

      return {
        hint: hints[hintIndex],
        currentIndex: hintIndex,
        totalHints: hints.length,
        hasMore: hintIndex < hints.length - 1,
      };
    },

    async requestNextHint(
      userId: string,
      moduleId: string,
      exerciseId: string
    ): Promise<HintResult> {
      loadFromStorage();

      const exerciseData = getExerciseHints(moduleId, exerciseId);

      if (!registryCache.has(moduleId)) {
        throw new HintServiceError(
          `모듈을 찾을 수 없습니다: ${moduleId}`,
          HintErrorCode.MODULE_NOT_FOUND
        );
      }

      if (!exerciseData) {
        throw new HintServiceError(
          `연습을 찾을 수 없습니다: ${exerciseId}`,
          HintErrorCode.EXERCISE_NOT_FOUND
        );
      }

      const usedIndices = getUsedIndices(userId, moduleId, exerciseId);
      const nextIndex = usedIndices.length;
      const { hints } = exerciseData;

      if (nextIndex >= hints.length) {
        throw new HintServiceError(
          '더 이상 힌트가 없습니다.',
          HintErrorCode.NO_MORE_HINTS
        );
      }

      return this.requestHint(userId, moduleId, exerciseId, nextIndex);
    },

    async getHintUsage(
      userId: string,
      moduleId: string,
      exerciseId: string
    ): Promise<HintUsage> {
      loadFromStorage();

      const exerciseData = getExerciseHints(moduleId, exerciseId);
      const usedIndices = getUsedIndices(userId, moduleId, exerciseId);

      const totalHints = exerciseData?.hints.length || 0;

      return {
        exerciseId,
        usedCount: usedIndices.length,
        usedIndices: [...usedIndices],
        totalHints,
        canComplete: true, // 힌트를 사용해도 항상 완료 가능
      };
    },

    async getAllHintsUsage(
      userId: string,
      moduleId: string
    ): Promise<HintUsage[]> {
      loadFromStorage();

      const moduleHints = registryCache.get(moduleId);
      if (!moduleHints) {
        return [];
      }

      const usages: HintUsage[] = [];
      for (const exercise of moduleHints.exercises) {
        const usage = await this.getHintUsage(
          userId,
          moduleId,
          exercise.exerciseId
        );
        usages.push(usage);
      }

      return usages;
    },

    async resetHintUsage(
      userId: string,
      moduleId: string,
      exerciseId: string
    ): Promise<void> {
      loadFromStorage();

      const key = createUserModuleKey(userId, moduleId);
      if (usageCache[key]) {
        delete usageCache[key][exerciseId];
        saveToStorage();
      }
    },

    async resetAllHintsUsage(userId: string, moduleId: string): Promise<void> {
      loadFromStorage();

      const key = createUserModuleKey(userId, moduleId);
      delete usageCache[key];
      saveToStorage();
    },

    async getGuide(moduleId: string, type: GuideType): Promise<GuideContent> {
      loadFromStorage();

      const moduleHints = registryCache.get(moduleId);
      if (!moduleHints) {
        throw new HintServiceError(
          `모듈을 찾을 수 없습니다: ${moduleId}`,
          HintErrorCode.MODULE_NOT_FOUND
        );
      }

      let contents: string[];
      switch (type) {
        case GuideType.TIPS:
          contents = moduleHints.tips;
          break;
        case GuideType.COMMON_MISTAKES:
          contents = moduleHints.commonMistakes;
          break;
        default:
          contents = [];
      }

      return { type, contents };
    },

    async getExerciseGuide(
      moduleId: string,
      exerciseId: string,
      type: GuideType
    ): Promise<GuideContent> {
      loadFromStorage();

      const exerciseData = getExerciseHints(moduleId, exerciseId);

      if (!registryCache.has(moduleId)) {
        throw new HintServiceError(
          `모듈을 찾을 수 없습니다: ${moduleId}`,
          HintErrorCode.MODULE_NOT_FOUND
        );
      }

      if (!exerciseData) {
        throw new HintServiceError(
          `연습을 찾을 수 없습니다: ${exerciseId}`,
          HintErrorCode.EXERCISE_NOT_FOUND
        );
      }

      let contents: string[];
      switch (type) {
        case GuideType.EVALUATION_CRITERIA:
          contents = exerciseData.evaluationCriteria;
          break;
        default:
          contents = [];
      }

      return { type, contents };
    },

    async getAvailableHintCount(
      userId: string,
      moduleId: string,
      exerciseId: string
    ): Promise<number> {
      loadFromStorage();

      const exerciseData = getExerciseHints(moduleId, exerciseId);
      const usedIndices = getUsedIndices(userId, moduleId, exerciseId);

      const totalHints = exerciseData?.hints.length || 0;
      return totalHints - usedIndices.length;
    },

    async hasUnusedHints(
      userId: string,
      moduleId: string,
      exerciseId: string
    ): Promise<boolean> {
      const availableCount = await this.getAvailableHintCount(
        userId,
        moduleId,
        exerciseId
      );
      return availableCount > 0;
    },
  };
}
