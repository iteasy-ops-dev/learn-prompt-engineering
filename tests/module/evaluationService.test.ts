/**
 * 프롬프트 평가 시스템 테스트
 * @spec specs/04-learning-module.md
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createEvaluationService,
  EvaluationService,
  EvaluationCriterion,
  ChecklistEvaluation,
  EvaluationResult,
  EvaluationScore,
} from '../../src/module/evaluationService';

describe('EvaluationService', () => {
  let evaluationService: EvaluationService;

  beforeEach(() => {
    evaluationService = createEvaluationService();
  });

  describe('자기 평가 (Self Evaluation)', () => {
    it('1-5 범위의 자기 평가 점수를 기록할 수 있다', () => {
      const result = evaluationService.createSelfEvaluation({
        score: 4,
        notes: '프롬프트가 잘 작동했다',
      });

      expect(result.score).toBe(4);
      expect(result.notes).toBe('프롬프트가 잘 작동했다');
      expect(result.type).toBe('self');
    });

    it('유효하지 않은 점수(1 미만)는 에러를 발생시킨다', () => {
      expect(() =>
        evaluationService.createSelfEvaluation({
          score: 0,
        })
      ).toThrow('점수는 1에서 5 사이여야 합니다');
    });

    it('유효하지 않은 점수(5 초과)는 에러를 발생시킨다', () => {
      expect(() =>
        evaluationService.createSelfEvaluation({
          score: 6,
        })
      ).toThrow('점수는 1에서 5 사이여야 합니다');
    });

    it('소수점 점수도 허용한다', () => {
      const result = evaluationService.createSelfEvaluation({
        score: 3.5,
      });

      expect(result.score).toBe(3.5);
    });
  });

  describe('체크리스트 기반 평가 (Checklist Evaluation)', () => {
    const sampleCriteria: EvaluationCriterion[] = [
      {
        id: 'clarity',
        label: '명확성',
        description: '프롬프트가 명확하게 작성되었는가?',
        weight: 1,
      },
      {
        id: 'specificity',
        label: '구체성',
        description: '요청이 구체적인가?',
        weight: 1.5,
      },
      {
        id: 'context',
        label: '컨텍스트',
        description: '필요한 배경 정보가 포함되었는가?',
        weight: 1,
      },
    ];

    it('체크리스트 평가를 생성할 수 있다', () => {
      const result = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: ['clarity', 'specificity'],
      });

      expect(result.type).toBe('checklist');
      expect(result.totalCriteria).toBe(3);
      expect(result.checkedCount).toBe(2);
    });

    it('체크리스트 점수를 올바르게 계산한다 (가중치 없이)', () => {
      const simpleCriteria: EvaluationCriterion[] = [
        { id: 'c1', label: '기준1', description: '설명1', weight: 1 },
        { id: 'c2', label: '기준2', description: '설명2', weight: 1 },
        { id: 'c3', label: '기준3', description: '설명3', weight: 1 },
        { id: 'c4', label: '기준4', description: '설명4', weight: 1 },
      ];

      const result = evaluationService.createChecklistEvaluation({
        criteria: simpleCriteria,
        checkedItems: ['c1', 'c2'],
      });

      // 4개 중 2개 체크 = 2.5점 (5점 만점 기준)
      expect(result.score).toBe(2.5);
      expect(result.percentage).toBe(50);
    });

    it('체크리스트 점수를 올바르게 계산한다 (가중치 적용)', () => {
      const result = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: ['clarity', 'specificity'], // 가중치: 1 + 1.5 = 2.5
      });

      // 전체 가중치: 1 + 1.5 + 1 = 3.5
      // 체크된 가중치: 1 + 1.5 = 2.5
      // 점수: (2.5 / 3.5) * 5 ≈ 3.57
      expect(result.score).toBeCloseTo(3.57, 1);
      expect(result.percentage).toBeCloseTo(71.4, 1);
    });

    it('모든 항목 체크 시 만점을 반환한다', () => {
      const result = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: ['clarity', 'specificity', 'context'],
      });

      expect(result.score).toBe(5);
      expect(result.percentage).toBe(100);
    });

    it('아무것도 체크하지 않으면 0점을 반환한다', () => {
      const result = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: [],
      });

      expect(result.score).toBe(0);
      expect(result.percentage).toBe(0);
    });

    it('존재하지 않는 기준 ID는 무시한다', () => {
      const result = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: ['clarity', 'nonexistent'],
      });

      // clarity만 체크된 것으로 계산
      expect(result.checkedCount).toBe(1);
    });
  });

  describe('종합 평가 (Combined Evaluation)', () => {
    const sampleCriteria: EvaluationCriterion[] = [
      { id: 'c1', label: '기준1', description: '설명1', weight: 1 },
      { id: 'c2', label: '기준2', description: '설명2', weight: 1 },
    ];

    it('자기 평가와 체크리스트 평가를 종합할 수 있다', () => {
      const selfEval = evaluationService.createSelfEvaluation({
        score: 4,
        notes: '잘 했다',
      });

      const checklistEval = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: ['c1'], // 50% = 2.5점
      });

      const combined = evaluationService.combineEvaluations({
        selfEvaluation: selfEval,
        checklistEvaluation: checklistEval,
        weights: { self: 0.5, checklist: 0.5 },
      });

      // (4 * 0.5) + (2.5 * 0.5) = 3.25
      expect(combined.finalScore).toBe(3.25);
      expect(combined.selfScore).toBe(4);
      expect(combined.checklistScore).toBe(2.5);
    });

    it('자기 평가만 있을 때도 동작한다', () => {
      const selfEval = evaluationService.createSelfEvaluation({
        score: 4,
      });

      const combined = evaluationService.combineEvaluations({
        selfEvaluation: selfEval,
        weights: { self: 1.0, checklist: 0 },
      });

      expect(combined.finalScore).toBe(4);
    });

    it('체크리스트 평가만 있을 때도 동작한다', () => {
      const checklistEval = evaluationService.createChecklistEvaluation({
        criteria: sampleCriteria,
        checkedItems: ['c1', 'c2'], // 100% = 5점
      });

      const combined = evaluationService.combineEvaluations({
        checklistEvaluation: checklistEval,
        weights: { self: 0, checklist: 1.0 },
      });

      expect(combined.finalScore).toBe(5);
    });
  });

  describe('평가 기준 관리', () => {
    it('기본 평가 기준을 제공한다', () => {
      const defaultCriteria = evaluationService.getDefaultCriteria();

      expect(defaultCriteria.length).toBeGreaterThan(0);
      expect(defaultCriteria[0]).toHaveProperty('id');
      expect(defaultCriteria[0]).toHaveProperty('label');
      expect(defaultCriteria[0]).toHaveProperty('description');
      expect(defaultCriteria[0]).toHaveProperty('weight');
    });

    it('연습 유형별 평가 기준을 제공한다', () => {
      const freeFormCriteria = evaluationService.getCriteriaByExerciseType('free_form');
      const improveCheckCriteria = evaluationService.getCriteriaByExerciseType('improve');

      expect(freeFormCriteria.length).toBeGreaterThan(0);
      expect(improveCheckCriteria.length).toBeGreaterThan(0);
    });
  });

  describe('점수 등급 변환', () => {
    it('점수를 등급으로 변환한다', () => {
      expect(evaluationService.scoreToGrade(5)).toBe('excellent');
      expect(evaluationService.scoreToGrade(4)).toBe('good');
      expect(evaluationService.scoreToGrade(3)).toBe('average');
      expect(evaluationService.scoreToGrade(2)).toBe('needsWork');
      expect(evaluationService.scoreToGrade(1)).toBe('poor');
    });

    it('경계값을 올바르게 처리한다', () => {
      expect(evaluationService.scoreToGrade(4.5)).toBe('excellent');
      expect(evaluationService.scoreToGrade(3.5)).toBe('good');
      expect(evaluationService.scoreToGrade(2.5)).toBe('average');
      expect(evaluationService.scoreToGrade(1.5)).toBe('needsWork');
    });
  });

  describe('피드백 메시지 생성', () => {
    it('점수에 따른 피드백 메시지를 생성한다', () => {
      const excellentFeedback = evaluationService.generateFeedbackMessage(5);
      const poorFeedback = evaluationService.generateFeedbackMessage(1);

      expect(excellentFeedback).toContain('훌륭');
      expect(poorFeedback).toContain('기초부터');
    });

    it('체크리스트 결과에 따른 구체적인 피드백을 제공한다', () => {
      const criteria: EvaluationCriterion[] = [
        { id: 'clarity', label: '명확성', description: '명확한 표현', weight: 1 },
        { id: 'context', label: '컨텍스트', description: '배경 정보', weight: 1 },
      ];

      const checklistEval = evaluationService.createChecklistEvaluation({
        criteria,
        checkedItems: ['clarity'],
      });

      const feedback = evaluationService.generateChecklistFeedback(checklistEval, criteria);

      expect(feedback.passed).toContain('명확성');
      expect(feedback.needsImprovement).toContain('컨텍스트');
    });
  });
});
