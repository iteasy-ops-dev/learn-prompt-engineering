/**
 * 프롬프트 평가 시스템 서비스
 * @spec specs/04-learning-module.md
 *
 * 사용자의 프롬프트에 대한 평가 기능을 제공합니다:
 * - 자기 평가 (1-5점)
 * - 체크리스트 기반 평가
 * - AI 기반 피드백 (선택, 추후 확장)
 */

// ExerciseType은 getCriteriaByExerciseType에서 문자열로 사용됨
import type { ExerciseType as _ExerciseType } from './types';

/**
 * 평가 기준 인터페이스
 */
export interface EvaluationCriterion {
  /** 기준 고유 ID */
  id: string;
  /** 기준 라벨 (표시용) */
  label: string;
  /** 기준 설명 */
  description: string;
  /** 가중치 (기본값: 1) */
  weight: number;
}

/**
 * 자기 평가 입력
 */
export interface SelfEvaluationInput {
  /** 점수 (1-5) */
  score: number;
  /** 메모 (선택) */
  notes?: string;
}

/**
 * 자기 평가 결과
 */
export interface SelfEvaluation {
  /** 평가 유형 */
  type: 'self';
  /** 점수 (1-5) */
  score: number;
  /** 메모 */
  notes?: string;
  /** 생성 시간 */
  createdAt: Date;
}

/**
 * 체크리스트 평가 입력
 */
export interface ChecklistEvaluationInput {
  /** 평가 기준 목록 */
  criteria: EvaluationCriterion[];
  /** 체크된 항목 ID 목록 */
  checkedItems: string[];
}

/**
 * 체크리스트 평가 결과
 */
export interface ChecklistEvaluation {
  /** 평가 유형 */
  type: 'checklist';
  /** 평가 기준 목록 */
  criteria: EvaluationCriterion[];
  /** 체크된 항목 ID 목록 */
  checkedItems: string[];
  /** 전체 기준 수 */
  totalCriteria: number;
  /** 체크된 항목 수 */
  checkedCount: number;
  /** 최종 점수 (5점 만점) */
  score: number;
  /** 퍼센트 (0-100) */
  percentage: number;
  /** 생성 시간 */
  createdAt: Date;
}

/**
 * 종합 평가 입력
 */
export interface CombinedEvaluationInput {
  /** 자기 평가 (선택) */
  selfEvaluation?: SelfEvaluation;
  /** 체크리스트 평가 (선택) */
  checklistEvaluation?: ChecklistEvaluation;
  /** 가중치 */
  weights: {
    self: number;
    checklist: number;
  };
}

/**
 * 종합 평가 결과
 */
export interface CombinedEvaluation {
  /** 자기 평가 점수 */
  selfScore?: number;
  /** 체크리스트 점수 */
  checklistScore?: number;
  /** 최종 점수 (가중 평균) */
  finalScore: number;
  /** 생성 시간 */
  createdAt: Date;
}

/**
 * 평가 등급
 */
export type EvaluationGrade = 'excellent' | 'good' | 'average' | 'needsWork' | 'poor';

/**
 * 평가 점수 타입 (유니온)
 */
export type EvaluationScore = SelfEvaluation | ChecklistEvaluation;

/**
 * 평가 결과 타입
 */
export type EvaluationResult = EvaluationScore | CombinedEvaluation;

/**
 * 체크리스트 피드백
 */
export interface ChecklistFeedback {
  /** 통과한 항목 라벨 목록 */
  passed: string[];
  /** 개선이 필요한 항목 라벨 목록 */
  needsImprovement: string[];
}

/**
 * 평가 서비스 인터페이스
 */
export interface EvaluationService {
  /**
   * 자기 평가 생성
   * @param input 자기 평가 입력
   * @returns 자기 평가 결과
   */
  createSelfEvaluation(input: SelfEvaluationInput): SelfEvaluation;

  /**
   * 체크리스트 평가 생성
   * @param input 체크리스트 평가 입력
   * @returns 체크리스트 평가 결과
   */
  createChecklistEvaluation(input: ChecklistEvaluationInput): ChecklistEvaluation;

  /**
   * 평가 종합
   * @param input 종합 평가 입력
   * @returns 종합 평가 결과
   */
  combineEvaluations(input: CombinedEvaluationInput): CombinedEvaluation;

  /**
   * 기본 평가 기준 조회
   * @returns 기본 평가 기준 목록
   */
  getDefaultCriteria(): EvaluationCriterion[];

  /**
   * 연습 유형별 평가 기준 조회
   * @param exerciseType 연습 유형
   * @returns 평가 기준 목록
   */
  getCriteriaByExerciseType(exerciseType: string): EvaluationCriterion[];

  /**
   * 점수를 등급으로 변환
   * @param score 점수 (1-5)
   * @returns 평가 등급
   */
  scoreToGrade(score: number): EvaluationGrade;

  /**
   * 점수에 따른 피드백 메시지 생성
   * @param score 점수 (1-5)
   * @returns 피드백 메시지
   */
  generateFeedbackMessage(score: number): string;

  /**
   * 체크리스트 결과에 따른 피드백 생성
   * @param evaluation 체크리스트 평가 결과
   * @param criteria 평가 기준 목록
   * @returns 체크리스트 피드백
   */
  generateChecklistFeedback(
    evaluation: ChecklistEvaluation,
    criteria: EvaluationCriterion[]
  ): ChecklistFeedback;
}

/**
 * 기본 평가 기준 상수
 */
const DEFAULT_CRITERIA: EvaluationCriterion[] = [
  {
    id: 'clarity',
    label: '명확성',
    description: '프롬프트가 명확하고 이해하기 쉽게 작성되었는가?',
    weight: 1,
  },
  {
    id: 'specificity',
    label: '구체성',
    description: '요청이 구체적이고 세부적인가?',
    weight: 1,
  },
  {
    id: 'context',
    label: '컨텍스트',
    description: '필요한 배경 정보가 충분히 포함되었는가?',
    weight: 1,
  },
  {
    id: 'format',
    label: '출력 형식',
    description: '원하는 출력 형식이 명시되었는가?',
    weight: 0.8,
  },
  {
    id: 'constraints',
    label: '제약 조건',
    description: '필요한 제약 조건이 명시되었는가?',
    weight: 0.8,
  },
];

/**
 * 연습 유형별 평가 기준 상수
 */
const CRITERIA_BY_EXERCISE_TYPE: Record<string, EvaluationCriterion[]> = {
  free_form: [
    { id: 'clarity', label: '명확성', description: '프롬프트가 명확한가?', weight: 1 },
    { id: 'specificity', label: '구체성', description: '요청이 구체적인가?', weight: 1 },
    { id: 'creativity', label: '창의성', description: '창의적인 접근인가?', weight: 0.8 },
  ],
  fill_blank: [
    { id: 'accuracy', label: '정확성', description: '빈칸을 올바르게 채웠는가?', weight: 1.5 },
    { id: 'consistency', label: '일관성', description: '문맥과 일관되는가?', weight: 1 },
  ],
  improve: [
    { id: 'improvement', label: '개선도', description: '원본 대비 개선되었는가?', weight: 1.5 },
    { id: 'clarity', label: '명확성', description: '더 명확해졌는가?', weight: 1 },
    { id: 'specificity', label: '구체성', description: '더 구체적이 되었는가?', weight: 1 },
  ],
  compare: [
    { id: 'analysis', label: '분석력', description: '차이점을 정확히 파악했는가?', weight: 1 },
    { id: 'reasoning', label: '논리성', description: '판단의 근거가 논리적인가?', weight: 1 },
  ],
};

/**
 * 등급별 피드백 메시지
 */
const FEEDBACK_MESSAGES: Record<EvaluationGrade, string> = {
  excellent: '훌륭합니다! 프롬프트 작성 실력이 매우 뛰어납니다. 계속해서 좋은 성과를 유지하세요!',
  good: '잘 하셨습니다! 프롬프트가 좋은 수준입니다. 약간의 개선으로 더욱 좋아질 수 있습니다.',
  average: '괜찮은 시도입니다. 몇 가지 개선 포인트를 참고하여 다시 도전해보세요.',
  needsWork: '개선이 필요합니다. 힌트와 예시를 참고하여 프롬프트를 수정해보세요.',
  poor: '기초부터 다시 학습해보세요. 힌트를 확인하고 예시를 참고하면 많은 도움이 됩니다.',
};

/**
 * 평가 서비스 생성 함수
 * @returns EvaluationService 인스턴스
 */
export function createEvaluationService(): EvaluationService {
  return {
    createSelfEvaluation(input: SelfEvaluationInput): SelfEvaluation {
      // 점수 유효성 검사
      if (input.score < 1 || input.score > 5) {
        throw new Error('점수는 1에서 5 사이여야 합니다');
      }

      return {
        type: 'self',
        score: input.score,
        notes: input.notes,
        createdAt: new Date(),
      };
    },

    createChecklistEvaluation(input: ChecklistEvaluationInput): ChecklistEvaluation {
      const { criteria, checkedItems } = input;

      // 유효한 체크 항목만 필터링
      const validCheckedItems = checkedItems.filter((id) =>
        criteria.some((c) => c.id === id)
      );

      // 가중치 계산
      const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);
      const checkedWeight = criteria
        .filter((c) => validCheckedItems.includes(c.id))
        .reduce((sum, c) => sum + c.weight, 0);

      // 점수 계산 (5점 만점)
      const score = totalWeight > 0 ? (checkedWeight / totalWeight) * 5 : 0;
      const percentage = totalWeight > 0 ? (checkedWeight / totalWeight) * 100 : 0;

      return {
        type: 'checklist',
        criteria,
        checkedItems: validCheckedItems,
        totalCriteria: criteria.length,
        checkedCount: validCheckedItems.length,
        score,
        percentage,
        createdAt: new Date(),
      };
    },

    combineEvaluations(input: CombinedEvaluationInput): CombinedEvaluation {
      const { selfEvaluation, checklistEvaluation, weights } = input;

      let finalScore = 0;
      let totalWeight = 0;

      // 자기 평가 가중치 적용
      if (selfEvaluation && weights.self > 0) {
        finalScore += selfEvaluation.score * weights.self;
        totalWeight += weights.self;
      }

      // 체크리스트 평가 가중치 적용
      if (checklistEvaluation && weights.checklist > 0) {
        finalScore += checklistEvaluation.score * weights.checklist;
        totalWeight += weights.checklist;
      }

      // 총 가중치가 0인 경우 처리
      if (totalWeight > 0) {
        finalScore = finalScore / totalWeight;
      }

      return {
        selfScore: selfEvaluation?.score,
        checklistScore: checklistEvaluation?.score,
        finalScore: finalScore * totalWeight, // 원래 가중치를 유지
        createdAt: new Date(),
      };
    },

    getDefaultCriteria(): EvaluationCriterion[] {
      return [...DEFAULT_CRITERIA];
    },

    getCriteriaByExerciseType(exerciseType: string): EvaluationCriterion[] {
      const criteria = CRITERIA_BY_EXERCISE_TYPE[exerciseType];
      return criteria ? [...criteria] : [...DEFAULT_CRITERIA];
    },

    scoreToGrade(score: number): EvaluationGrade {
      if (score >= 4.5) return 'excellent';
      if (score >= 3.5) return 'good';
      if (score >= 2.5) return 'average';
      if (score >= 1.5) return 'needsWork';
      return 'poor';
    },

    generateFeedbackMessage(score: number): string {
      const grade = this.scoreToGrade(score);
      return FEEDBACK_MESSAGES[grade];
    },

    generateChecklistFeedback(
      evaluation: ChecklistEvaluation,
      criteria: EvaluationCriterion[]
    ): ChecklistFeedback {
      const passed: string[] = [];
      const needsImprovement: string[] = [];

      for (const criterion of criteria) {
        if (evaluation.checkedItems.includes(criterion.id)) {
          passed.push(criterion.label);
        } else {
          needsImprovement.push(criterion.label);
        }
      }

      return { passed, needsImprovement };
    },
  };
}
