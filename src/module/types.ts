/**
 * 학습 모듈 타입 정의
 * @spec specs/04-learning-module.md
 */

/**
 * 연습 문제 유형 열거형
 */
export enum ExerciseType {
  /** 자유 작성 */
  FREE_FORM = 'free_form',
  /** 빈칸 채우기 */
  FILL_BLANK = 'fill_blank',
  /** 개선하기 */
  IMPROVE = 'improve',
  /** 비교하기 */
  COMPARE = 'compare',
  /** 프롬프트 체이닝 - 여러 단계 프롬프트 연결 */
  CHAIN = 'chain',
  /** 디버깅 - 잘못된 프롬프트 수정 */
  DEBUG = 'debug',
  /** 프로젝트 - 실전 프로젝트 */
  PROJECT = 'project',
}

/**
 * 진행 상태 열거형
 */
export enum ProgressStatus {
  /** 시작 전 */
  NOT_STARTED = 'not_started',
  /** 진행 중 */
  IN_PROGRESS = 'in_progress',
  /** 완료 */
  COMPLETED = 'completed',
}

/**
 * 유효한 ExerciseType 값 집합
 */
const VALID_EXERCISE_TYPES = new Set(Object.values(ExerciseType));

/**
 * 유효한 ProgressStatus 값 집합
 */
const VALID_PROGRESS_STATUS = new Set(Object.values(ProgressStatus));

/**
 * ExerciseType 유효성 검증
 * @param type 검증할 타입
 * @returns 유효 여부
 */
export function isValidExerciseType(type: string): type is ExerciseType {
  return VALID_EXERCISE_TYPES.has(type as ExerciseType);
}

/**
 * ProgressStatus 유효성 검증
 * @param status 검증할 상태
 * @returns 유효 여부
 */
export function isValidProgressStatus(status: string): status is ProgressStatus {
  return VALID_PROGRESS_STATUS.has(status as ProgressStatus);
}

/**
 * 예시 인터페이스
 * 좋은 프롬프트와 나쁜 프롬프트의 비교 예시
 */
export interface Example {
  /** 예시 제목 */
  title: string;
  /** 안 좋은 프롬프트 예시 (선택적) */
  badPrompt?: string;
  /** 좋은 프롬프트 예시 */
  goodPrompt: string;
  /** 설명 */
  explanation: string;
  /** 기대 출력 (선택적) */
  expectedOutput?: string;
}

/**
 * 연습 문제 인터페이스
 */
export interface Exercise {
  /** 고유 식별자 */
  id: string;
  /** 연습 유형 */
  type: ExerciseType;
  /** 연습 지시 사항 */
  instruction: string;
  /** 단계별 힌트 */
  hints: string[];
  /** 템플릿 프롬프트 (빈칸 채우기용, 선택적) */
  templatePrompt?: string;
  /** 평가 기준 */
  evaluationCriteria: string[];
}

/**
 * 퀴즈 문제 인터페이스
 */
export interface QuizQuestion {
  /** 고유 식별자 */
  id: string;
  /** 문제 */
  question: string;
  /** 선택지 */
  options: string[];
  /** 정답 인덱스 */
  correctIndex: number;
  /** 해설 */
  explanation: string;
}

/**
 * 키 포인트 (핵심 개념)
 */
export type KeyPoint = string;

/**
 * 실제 사용 사례
 */
export interface RealWorldUseCase {
  /** 사례 제목 */
  title: string;
  /** 사례 설명 */
  description: string;
  /** 관련 산업/분야 */
  industry?: string;
}

/**
 * 모듈 콘텐츠 인터페이스
 * 학습 모듈의 내용 구성
 */
export interface ModuleContent {
  /** 개념 설명 (마크다운) */
  explanation: string;
  /** 예시 목록 */
  examples: Example[];
  /** 팁 목록 */
  tips: string[];
  /** 흔한 실수 목록 */
  commonMistakes: string[];
  /** 핵심 포인트 (선택적) */
  keyPoints?: KeyPoint[];
  /** 관련 기법 링크 (선택적) */
  relatedTechniques?: string[];
  /** 실제 사용 사례 (선택적) */
  realWorldUseCases?: RealWorldUseCase[];
}

/**
 * 학습 모듈 인터페이스
 * 단계별 프롬프트 엔지니어링 학습을 제공하는 교육 모듈
 */
export interface LearningModule {
  /** 고유 식별자 */
  id: string;
  /** 레벨 (1-4) */
  level: number;
  /** 레벨 내 순서 */
  order: number;
  /** 모듈 제목 */
  title: string;
  /** 모듈 설명 */
  description: string;
  /** 학습 내용 */
  content: ModuleContent;
  /** 연습 문제 목록 */
  exercises: Exercise[];
  /** 예상 소요 시간 (분) */
  estimatedMinutes: number;
  /** 퀴즈 문제 목록 (선택적) */
  quiz?: QuizQuestion[];
}

/**
 * 사용자 시도 인터페이스
 * 연습 문제에 대한 사용자의 시도 기록
 */
export interface UserAttempt {
  /** 사용자가 작성한 프롬프트 */
  prompt: string;
  /** LLM 응답 */
  response: string;
  /** 시도 시간 */
  timestamp: Date;
  /** 자기 평가 점수 (1-5, 선택적) */
  selfScore?: number;
}

/**
 * 연습 진행 상태 인터페이스
 */
export interface ExerciseProgress {
  /** 연습 문제 ID */
  exerciseId: string;
  /** 시도 목록 */
  attempts: UserAttempt[];
  /** 완료 여부 */
  completed: boolean;
}

/**
 * 사용자 진행 상태 인터페이스
 * 학습 모듈에 대한 사용자의 진행 상태
 */
export interface UserProgress {
  /** 사용자 ID */
  userId: string;
  /** 모듈 ID */
  moduleId: string;
  /** 진행 상태 */
  status: ProgressStatus;
  /** 시작 시간 */
  startedAt: Date;
  /** 완료 시간 (선택적) */
  completedAt?: Date;
  /** 연습 진행 상태 목록 */
  exerciseProgress: ExerciseProgress[];
  /** 총 시도 횟수 */
  attempts: number;
  /** 최고 점수 (선택적) */
  bestScore?: number;
}

/**
 * LearningModule 생성 시 필요한 입력 타입
 * id는 자동 생성됨
 */
export type CreateLearningModuleInput = Omit<LearningModule, 'id'>;

/**
 * UserProgress 생성 시 필요한 입력 타입
 */
export type CreateUserProgressInput = Omit<
  UserProgress,
  'startedAt' | 'completedAt' | 'exerciseProgress' | 'attempts' | 'bestScore'
>;

/**
 * UserProgress 수정 시 사용하는 타입
 */
export type UpdateUserProgressInput = Partial<
  Omit<UserProgress, 'userId' | 'moduleId'>
>;

/**
 * 객체가 LearningModule 타입인지 검증하는 타입 가드
 * @param obj 검증할 객체
 * @returns LearningModule 타입 여부
 */
export function isLearningModule(obj: unknown): obj is LearningModule {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  // 필수 문자열 필드 검증
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.title !== 'string' ||
    typeof candidate.description !== 'string'
  ) {
    return false;
  }

  // 필수 숫자 필드 검증
  if (
    typeof candidate.level !== 'number' ||
    typeof candidate.order !== 'number' ||
    typeof candidate.estimatedMinutes !== 'number'
  ) {
    return false;
  }

  // content 객체 검증
  if (
    typeof candidate.content !== 'object' ||
    candidate.content === null
  ) {
    return false;
  }

  // exercises 배열 검증
  if (!Array.isArray(candidate.exercises)) {
    return false;
  }

  return true;
}

/**
 * 객체가 UserProgress 타입인지 검증하는 타입 가드
 * @param obj 검증할 객체
 * @returns UserProgress 타입 여부
 */
export function isUserProgress(obj: unknown): obj is UserProgress {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  // 필수 문자열 필드 검증
  if (
    typeof candidate.userId !== 'string' ||
    typeof candidate.moduleId !== 'string'
  ) {
    return false;
  }

  // status 검증
  if (
    typeof candidate.status !== 'string' ||
    !isValidProgressStatus(candidate.status)
  ) {
    return false;
  }

  // startedAt 검증
  if (!(candidate.startedAt instanceof Date)) {
    return false;
  }

  // exerciseProgress 배열 검증
  if (!Array.isArray(candidate.exerciseProgress)) {
    return false;
  }

  // attempts 검증
  if (typeof candidate.attempts !== 'number') {
    return false;
  }

  return true;
}

/**
 * 새로운 모듈 ID 생성
 * @returns mod- 접두사가 붙은 고유 ID
 */
export function createModuleId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `mod-${timestamp}-${randomPart}`;
}

/**
 * 새로운 연습 문제 ID 생성
 * @returns ex- 접두사가 붙은 고유 ID
 */
export function createExerciseId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `ex-${timestamp}-${randomPart}`;
}

/**
 * 새로운 진행 상태 ID 생성
 * @returns prog- 접두사가 붙은 고유 ID
 */
export function createProgressId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `prog-${timestamp}-${randomPart}`;
}
