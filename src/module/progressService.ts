/**
 * 학습 진행 상태 관리 서비스
 * @spec specs/04-learning-module.md
 *
 * 사용자의 학습 모듈 진행 상태를 관리하는 서비스
 * localStorage 기반 영구 저장 지원
 */

import {
  UserProgress,
  ExerciseProgress,
  UserAttempt,
  ProgressStatus,
  LearningModule,
  createProgressId,
} from './types';

/**
 * 스토리지 인터페이스 (테스트용 모킹 지원)
 */
export interface StorageInterface {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

/**
 * 시도 입력 타입
 */
export interface AttemptInput {
  prompt: string;
  response: string;
  selfScore?: number;
}

/**
 * 사용자 통계
 */
export interface UserStatistics {
  totalModulesStarted: number;
  totalModulesCompleted: number;
  totalAttempts: number;
  averageScore: number;
}

/**
 * 진행 상태 서비스 인터페이스
 */
export interface ProgressService {
  /**
   * 모듈 학습 시작
   * @param userId 사용자 ID
   * @param module 학습 모듈
   * @returns 생성된 진행 상태
   */
  startModule(userId: string, module: LearningModule): Promise<UserProgress>;

  /**
   * 진행 상태 조회
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @returns 진행 상태 또는 null
   */
  getProgress(userId: string, moduleId: string): Promise<UserProgress | null>;

  /**
   * 사용자의 모든 진행 상태 조회
   * @param userId 사용자 ID
   * @returns 진행 상태 배열
   */
  getAllProgress(userId: string): Promise<UserProgress[]>;

  /**
   * 연습 시도 기록
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @param attempt 시도 입력
   * @returns 업데이트된 진행 상태
   */
  recordAttempt(
    userId: string,
    moduleId: string,
    exerciseId: string,
    attempt: AttemptInput
  ): Promise<UserProgress>;

  /**
   * 연습 완료 처리
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @returns 업데이트된 진행 상태
   */
  completeExercise(
    userId: string,
    moduleId: string,
    exerciseId: string
  ): Promise<UserProgress>;

  /**
   * 모듈 완료 처리
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @returns 업데이트된 진행 상태
   */
  completeModule(userId: string, moduleId: string): Promise<UserProgress>;

  /**
   * 진행 상태 초기화
   * @param userId 사용자 ID
   * @param module 학습 모듈
   * @returns 초기화된 진행 상태
   */
  resetProgress(userId: string, module: LearningModule): Promise<UserProgress>;

  /**
   * 진행 상태 삭제
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   */
  deleteProgress(userId: string, moduleId: string): Promise<void>;

  /**
   * 모듈 진행률 계산 (0-100)
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @returns 완료 퍼센트
   */
  getModuleProgress(userId: string, moduleId: string): Promise<number>;

  /**
   * 모듈 잠금 상태 확인
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param prerequisites 선행 모듈 ID 목록
   * @returns 잠금 여부
   */
  isModuleLocked(
    userId: string,
    moduleId: string,
    prerequisites: string[]
  ): Promise<boolean>;

  /**
   * 힌트 가져오기
   * @param userId 사용자 ID
   * @param moduleId 모듈 ID
   * @param exerciseId 연습 ID
   * @param hintIndex 힌트 인덱스
   * @returns 힌트 또는 null
   */
  getHint(
    userId: string,
    moduleId: string,
    exerciseId: string,
    hintIndex: number
  ): Promise<string | null>;

  /**
   * 사용자 통계 조회
   * @param userId 사용자 ID
   * @returns 사용자 통계
   */
  getStatistics(userId: string): Promise<UserStatistics>;
}

/**
 * localStorage 저장 키
 */
const STORAGE_KEY = 'user_progress';
const HINTS_STORAGE_KEY = 'exercise_hints';

/**
 * 저장된 진행 상태 형식 (Date는 ISO 문자열로 저장)
 */
interface StoredProgress {
  userId: string;
  moduleId: string;
  status: string;
  startedAt: string;
  completedAt?: string;
  exerciseProgress: StoredExerciseProgress[];
  attempts: number;
  bestScore?: number;
}

/**
 * 저장된 연습 진행 상태
 */
interface StoredExerciseProgress {
  exerciseId: string;
  attempts: StoredAttempt[];
  completed: boolean;
}

/**
 * 저장된 시도
 */
interface StoredAttempt {
  prompt: string;
  response: string;
  timestamp: string;
  selfScore?: number;
}

/**
 * 저장된 힌트 정보
 */
interface StoredHints {
  [moduleId: string]: {
    [exerciseId: string]: string[];
  };
}

/**
 * 진행 상태 고유 키 생성
 */
function createProgressKey(userId: string, moduleId: string): string {
  return `${userId}:${moduleId}`;
}

/**
 * 저장된 진행 상태를 UserProgress로 변환
 */
function deserializeProgress(stored: StoredProgress): UserProgress {
  return {
    userId: stored.userId,
    moduleId: stored.moduleId,
    status: stored.status as ProgressStatus,
    startedAt: new Date(stored.startedAt),
    completedAt: stored.completedAt ? new Date(stored.completedAt) : undefined,
    exerciseProgress: stored.exerciseProgress.map((ep) => ({
      exerciseId: ep.exerciseId,
      attempts: ep.attempts.map((a) => ({
        prompt: a.prompt,
        response: a.response,
        timestamp: new Date(a.timestamp),
        selfScore: a.selfScore,
      })),
      completed: ep.completed,
    })),
    attempts: stored.attempts,
    bestScore: stored.bestScore,
  };
}

/**
 * UserProgress를 저장 형식으로 변환
 */
function serializeProgress(progress: UserProgress): StoredProgress {
  return {
    userId: progress.userId,
    moduleId: progress.moduleId,
    status: progress.status,
    startedAt: progress.startedAt.toISOString(),
    completedAt: progress.completedAt?.toISOString(),
    exerciseProgress: progress.exerciseProgress.map((ep) => ({
      exerciseId: ep.exerciseId,
      attempts: ep.attempts.map((a) => ({
        prompt: a.prompt,
        response: a.response,
        timestamp: a.timestamp.toISOString(),
        selfScore: a.selfScore,
      })),
      completed: ep.completed,
    })),
    attempts: progress.attempts,
    bestScore: progress.bestScore,
  };
}

/**
 * 진행 상태 서비스 생성
 * @param storage 스토리지 인터페이스 (기본값: localStorage)
 * @returns ProgressService 인스턴스
 */
export function createProgressService(
  storage: StorageInterface = typeof window !== 'undefined'
    ? window.localStorage
    : ({
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {},
      } as StorageInterface)
): ProgressService {
  // 메모리 캐시
  let progressCache: Map<string, UserProgress> = new Map();
  let hintsCache: StoredHints = {};
  let isInitialized = false;

  /**
   * 스토리지에서 데이터 로드
   */
  function loadFromStorage(): void {
    if (isInitialized) return;

    try {
      // 진행 상태 로드
      const progressData = storage.getItem(STORAGE_KEY);
      if (progressData) {
        const parsed = JSON.parse(progressData) as Record<
          string,
          StoredProgress
        >;
        progressCache = new Map(
          Object.entries(parsed).map(([key, stored]) => [
            key,
            deserializeProgress(stored),
          ])
        );
      }

      // 힌트 정보 로드
      const hintsData = storage.getItem(HINTS_STORAGE_KEY);
      if (hintsData) {
        hintsCache = JSON.parse(hintsData) as StoredHints;
      }
    } catch {
      progressCache = new Map();
      hintsCache = {};
    }

    isInitialized = true;
  }

  /**
   * 데이터를 스토리지에 저장
   */
  function saveToStorage(): void {
    const data: Record<string, StoredProgress> = {};
    progressCache.forEach((progress, key) => {
      data[key] = serializeProgress(progress);
    });
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    storage.setItem(HINTS_STORAGE_KEY, JSON.stringify(hintsCache));
  }

  /**
   * 진행 상태 저장
   */
  function saveProgress(progress: UserProgress): void {
    const key = createProgressKey(progress.userId, progress.moduleId);
    progressCache.set(key, progress);
    saveToStorage();
  }

  return {
    async startModule(
      userId: string,
      module: LearningModule
    ): Promise<UserProgress> {
      loadFromStorage();

      const key = createProgressKey(userId, module.id);
      const existing = progressCache.get(key);

      // 이미 시작한 경우 기존 진행 상태 반환
      if (existing) {
        return { ...existing };
      }

      // 새 진행 상태 생성
      const progress: UserProgress = {
        userId,
        moduleId: module.id,
        status: ProgressStatus.IN_PROGRESS,
        startedAt: new Date(),
        exerciseProgress: module.exercises.map((ex) => ({
          exerciseId: ex.id,
          attempts: [],
          completed: false,
        })),
        attempts: 0,
      };

      // 힌트 정보 저장
      hintsCache[module.id] = {};
      for (const ex of module.exercises) {
        hintsCache[module.id][ex.id] = ex.hints;
      }

      saveProgress(progress);
      return { ...progress };
    },

    async getProgress(
      userId: string,
      moduleId: string
    ): Promise<UserProgress | null> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      const progress = progressCache.get(key);

      return progress ? { ...progress } : null;
    },

    async getAllProgress(userId: string): Promise<UserProgress[]> {
      loadFromStorage();

      const result: UserProgress[] = [];
      progressCache.forEach((progress) => {
        if (progress.userId === userId) {
          result.push({ ...progress });
        }
      });

      return result;
    },

    async recordAttempt(
      userId: string,
      moduleId: string,
      exerciseId: string,
      attempt: AttemptInput
    ): Promise<UserProgress> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      const progress = progressCache.get(key);

      if (!progress) {
        throw new Error('Progress not found');
      }

      const exerciseProgress = progress.exerciseProgress.find(
        (ep) => ep.exerciseId === exerciseId
      );

      if (!exerciseProgress) {
        throw new Error('Exercise not found');
      }

      // 시도 추가
      const newAttempt: UserAttempt = {
        prompt: attempt.prompt,
        response: attempt.response,
        timestamp: new Date(),
        selfScore: attempt.selfScore,
      };

      exerciseProgress.attempts.push(newAttempt);
      progress.attempts += 1;

      // 최고 점수 업데이트
      if (attempt.selfScore !== undefined) {
        if (
          progress.bestScore === undefined ||
          attempt.selfScore > progress.bestScore
        ) {
          progress.bestScore = attempt.selfScore;
        }
      }

      saveProgress(progress);
      return { ...progress };
    },

    async completeExercise(
      userId: string,
      moduleId: string,
      exerciseId: string
    ): Promise<UserProgress> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      const progress = progressCache.get(key);

      if (!progress) {
        throw new Error('Progress not found');
      }

      const exerciseProgress = progress.exerciseProgress.find(
        (ep) => ep.exerciseId === exerciseId
      );

      if (!exerciseProgress) {
        throw new Error('Exercise not found');
      }

      exerciseProgress.completed = true;
      saveProgress(progress);

      return { ...progress };
    },

    async completeModule(
      userId: string,
      moduleId: string
    ): Promise<UserProgress> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      const progress = progressCache.get(key);

      if (!progress) {
        throw new Error('Progress not found');
      }

      progress.status = ProgressStatus.COMPLETED;
      progress.completedAt = new Date();
      saveProgress(progress);

      return { ...progress };
    },

    async resetProgress(
      userId: string,
      module: LearningModule
    ): Promise<UserProgress> {
      loadFromStorage();

      const key = createProgressKey(userId, module.id);

      // 기존 진행 상태 삭제
      progressCache.delete(key);

      // 새 진행 상태 생성
      const progress: UserProgress = {
        userId,
        moduleId: module.id,
        status: ProgressStatus.IN_PROGRESS,
        startedAt: new Date(),
        exerciseProgress: module.exercises.map((ex) => ({
          exerciseId: ex.id,
          attempts: [],
          completed: false,
        })),
        attempts: 0,
      };

      saveProgress(progress);
      return { ...progress };
    },

    async deleteProgress(userId: string, moduleId: string): Promise<void> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      progressCache.delete(key);
      saveToStorage();
    },

    async getModuleProgress(userId: string, moduleId: string): Promise<number> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      const progress = progressCache.get(key);

      if (!progress || progress.exerciseProgress.length === 0) {
        return 0;
      }

      const completedCount = progress.exerciseProgress.filter(
        (ep) => ep.completed
      ).length;
      const totalCount = progress.exerciseProgress.length;

      return Math.round((completedCount / totalCount) * 100);
    },

    async isModuleLocked(
      userId: string,
      moduleId: string,
      prerequisites: string[]
    ): Promise<boolean> {
      loadFromStorage();

      // 선행 조건이 없으면 잠금 해제
      if (prerequisites.length === 0) {
        return false;
      }

      // 모든 선행 모듈이 완료되었는지 확인
      for (const prereqId of prerequisites) {
        const key = createProgressKey(userId, prereqId);
        const progress = progressCache.get(key);

        if (!progress || progress.status !== ProgressStatus.COMPLETED) {
          return true;
        }
      }

      return false;
    },

    async getHint(
      userId: string,
      moduleId: string,
      exerciseId: string,
      hintIndex: number
    ): Promise<string | null> {
      loadFromStorage();

      const key = createProgressKey(userId, moduleId);
      const progress = progressCache.get(key);

      if (!progress) {
        throw new Error('Progress not found');
      }

      const hints = hintsCache[moduleId]?.[exerciseId];
      if (!hints || hintIndex < 0 || hintIndex >= hints.length) {
        return null;
      }

      return hints[hintIndex];
    },

    async getStatistics(userId: string): Promise<UserStatistics> {
      loadFromStorage();

      let totalModulesStarted = 0;
      let totalModulesCompleted = 0;
      let totalAttempts = 0;
      let totalScore = 0;
      let scoreCount = 0;

      progressCache.forEach((progress) => {
        if (progress.userId !== userId) return;

        totalModulesStarted++;

        if (progress.status === ProgressStatus.COMPLETED) {
          totalModulesCompleted++;
        }

        totalAttempts += progress.attempts;

        // 모든 시도에서 점수 수집
        for (const ep of progress.exerciseProgress) {
          for (const attempt of ep.attempts) {
            if (attempt.selfScore !== undefined) {
              totalScore += attempt.selfScore;
              scoreCount++;
            }
          }
        }
      });

      return {
        totalModulesStarted,
        totalModulesCompleted,
        totalAttempts,
        averageScore: scoreCount > 0 ? totalScore / scoreCount : 0,
      };
    },
  };
}
