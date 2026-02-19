/**
 * 학습 기록 관련 타입 정의
 * @spec specs/03-crud.md
 */

/**
 * 학습 카테고리 열거형
 * 프롬프트 유형별 분류
 */
export enum LearningCategory {
  /** 기본 프롬프트 */
  BASIC = 'basic',
  /** 지시형 프롬프트 */
  INSTRUCTION = 'instruction',
  /** Few-shot 프롬프트 */
  FEW_SHOT = 'few_shot',
  /** Chain of Thought */
  COT = 'cot',
  /** 역할극 프롬프트 */
  ROLEPLAY = 'roleplay',
  /** 자유 연습 */
  CUSTOM = 'custom',
}

/**
 * 유효한 카테고리 값 집합
 */
const VALID_CATEGORIES = new Set(Object.values(LearningCategory));

/**
 * 학습 기록 인터페이스
 * 사용자의 프롬프트 학습 기록을 저장하는 데이터 모델
 */
export interface LearningRecord {
  /** 고유 식별자 (UUID) */
  id: string;
  /** 사용자 ID */
  userId: string;

  // 학습 내용
  /** 사용자가 입력한 프롬프트 */
  prompt: string;
  /** LLM 응답 */
  response: string;
  /** 사용한 모델 이름 */
  model: string;

  // 학습 메타데이터
  /** 연결된 학습 모듈 ID (선택적) */
  lessonId?: string;
  /** 학습 카테고리 */
  category: LearningCategory;
  /** 태그 목록 */
  tags: string[];

  // 평가
  /** 자기 평가 점수 (1-5, 선택적) */
  rating?: number;
  /** 메모 (선택적) */
  notes?: string;

  // 타임스탬프
  /** 생성 시간 */
  createdAt: Date;
  /** 수정 시간 */
  updatedAt: Date;
}

/**
 * 쿼리 옵션 인터페이스
 * 학습 기록 조회 시 필터링/정렬/페이지네이션 옵션
 */
export interface QueryOptions {
  /** 카테고리 필터 */
  category?: LearningCategory;
  /** 태그 필터 (포함된 태그) */
  tags?: string[];
  /** 시작 날짜 필터 */
  startDate?: Date;
  /** 종료 날짜 필터 */
  endDate?: Date;
  /** 반환할 최대 레코드 수 */
  limit?: number;
  /** 건너뛸 레코드 수 */
  offset?: number;
  /** 정렬 기준 필드 */
  sortBy?: 'createdAt' | 'updatedAt' | 'rating';
  /** 정렬 순서 */
  sortOrder?: 'asc' | 'desc';
}

/**
 * LearningRecord 생성 시 필요한 입력 타입
 * id, createdAt, updatedAt은 자동 생성됨
 */
export type CreateLearningRecordInput = Omit<
  LearningRecord,
  'id' | 'createdAt' | 'updatedAt'
>;

/**
 * LearningRecord 수정 시 사용하는 타입
 * 모든 필드가 선택적
 */
export type UpdateLearningRecordInput = Partial<
  Omit<LearningRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
>;

/**
 * 객체가 LearningRecord 타입인지 검증하는 타입 가드
 * @param obj 검증할 객체
 * @returns LearningRecord 타입 여부
 */
export function isLearningRecord(obj: unknown): obj is LearningRecord {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  // 필수 문자열 필드 검증
  if (
    typeof candidate.id !== 'string' ||
    typeof candidate.userId !== 'string' ||
    typeof candidate.prompt !== 'string' ||
    typeof candidate.response !== 'string' ||
    typeof candidate.model !== 'string'
  ) {
    return false;
  }

  // 카테고리 검증
  if (
    typeof candidate.category !== 'string' ||
    !VALID_CATEGORIES.has(candidate.category as LearningCategory)
  ) {
    return false;
  }

  // 태그 배열 검증
  if (!Array.isArray(candidate.tags)) {
    return false;
  }

  // 타임스탬프 검증
  if (
    !(candidate.createdAt instanceof Date) ||
    !(candidate.updatedAt instanceof Date)
  ) {
    return false;
  }

  return true;
}

/**
 * 평점이 유효한지 검증
 * @param rating 검증할 평점 (1-5 정수 또는 undefined)
 * @returns 유효 여부
 */
export function isValidRating(rating: number | undefined): boolean {
  if (rating === undefined) {
    return true;
  }

  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
}

/**
 * 새로운 학습 기록 ID 생성
 * @returns lr- 접두사가 붙은 고유 ID
 */
export function createLearningRecordId(): string {
  // 간단한 UUID 생성 (crypto.randomUUID 대체)
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `lr-${timestamp}-${randomPart}`;
}
