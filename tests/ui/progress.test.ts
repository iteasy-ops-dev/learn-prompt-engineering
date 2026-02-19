/**
 * 학습 진행률 컴포넌트 테스트
 *
 * 사용자의 학습 진행 상황을 시각적으로 표시하는 컴포넌트의 기능을 검증합니다.
 * - 기본 속성 및 설정 검증
 * - 진행률 계산 검증
 * - 상태별 표시 검증
 * - 접근성 속성 검증
 * - 애니메이션 설정 검증
 */

import { describe, it, expect } from 'vitest';
import {
  createProgressConfig,
  createProgressState,
  updateProgressState,
  calculatePercentage,
  getProgressAriaLabel,
  getProgressAriaDescribedBy,
  getProgressStyleClasses,
  formatProgressLabel,
  getProgressStatusMessage,
  getProgressColor,
  type ProgressConfig,
  type ProgressState,
  type ProgressStatus,
  type ProgressVariant,
} from '../../src/ui/progress';

describe('Progress', () => {
  describe('createProgressConfig', () => {
    it('should create default config', () => {
      const config = createProgressConfig();

      expect(config.showLabel).toBe(true);
      expect(config.showPercentage).toBe(true);
      expect(config.animate).toBe(true);
      expect(config.variant).toBe('default');
      expect(config.size).toBe('md');
    });

    it('should allow custom showLabel', () => {
      const config = createProgressConfig({
        showLabel: false,
      });

      expect(config.showLabel).toBe(false);
    });

    it('should allow custom showPercentage', () => {
      const config = createProgressConfig({
        showPercentage: false,
      });

      expect(config.showPercentage).toBe(false);
    });

    it('should allow disabling animation', () => {
      const config = createProgressConfig({
        animate: false,
      });

      expect(config.animate).toBe(false);
    });

    it('should allow custom variant', () => {
      const config = createProgressConfig({
        variant: 'success',
      });

      expect(config.variant).toBe('success');
    });

    it('should allow custom size', () => {
      const config = createProgressConfig({
        size: 'lg',
      });

      expect(config.size).toBe('lg');
    });

    it('should allow custom id', () => {
      const config = createProgressConfig({
        id: 'custom-progress',
      });

      expect(config.id).toBe('custom-progress');
    });

    it('should allow custom height', () => {
      const config = createProgressConfig({
        height: '12px',
      });

      expect(config.height).toBe('12px');
    });
  });

  describe('createProgressState', () => {
    it('should create initial state with default values', () => {
      const state = createProgressState();

      expect(state.current).toBe(0);
      expect(state.total).toBe(100);
      expect(state.status).toBe('idle');
      expect(state.label).toBeUndefined();
    });

    it('should create state with current value', () => {
      const state = createProgressState({
        current: 50,
      });

      expect(state.current).toBe(50);
    });

    it('should create state with total value', () => {
      const state = createProgressState({
        total: 200,
      });

      expect(state.total).toBe(200);
    });

    it('should create state with custom label', () => {
      const state = createProgressState({
        label: '학습 진행률',
      });

      expect(state.label).toBe('학습 진행률');
    });

    it('should create state with status', () => {
      const state = createProgressState({
        status: 'active',
      });

      expect(state.status).toBe('active');
    });

    it('should clamp current value to not exceed total', () => {
      const state = createProgressState({
        current: 150,
        total: 100,
      });

      expect(state.current).toBe(100);
    });

    it('should clamp current value to not be negative', () => {
      const state = createProgressState({
        current: -10,
      });

      expect(state.current).toBe(0);
    });
  });

  describe('updateProgressState', () => {
    it('should update current value', () => {
      const state = createProgressState({ current: 30, total: 100 });
      const newState = updateProgressState(state, { current: 50 });

      expect(newState.current).toBe(50);
      // 원본 상태는 변경되지 않음
      expect(state.current).toBe(30);
    });

    it('should update label', () => {
      const state = createProgressState();
      const newState = updateProgressState(state, { label: '새 라벨' });

      expect(newState.label).toBe('새 라벨');
    });

    it('should update status', () => {
      const state = createProgressState();
      const newState = updateProgressState(state, { status: 'completed' });

      expect(newState.status).toBe('completed');
    });

    it('should increment current value', () => {
      const state = createProgressState({ current: 30, total: 100 });
      const newState = updateProgressState(state, { increment: 10 });

      expect(newState.current).toBe(40);
    });

    it('should not exceed total when incrementing', () => {
      const state = createProgressState({ current: 95, total: 100 });
      const newState = updateProgressState(state, { increment: 10 });

      expect(newState.current).toBe(100);
    });

    it('should auto-complete when reaching total', () => {
      const state = createProgressState({ current: 90, total: 100 });
      const newState = updateProgressState(state, {
        current: 100,
        autoComplete: true,
      });

      expect(newState.current).toBe(100);
      expect(newState.status).toBe('completed');
    });
  });

  describe('calculatePercentage', () => {
    it('should calculate percentage correctly', () => {
      expect(calculatePercentage(50, 100)).toBe(50);
      expect(calculatePercentage(25, 100)).toBe(25);
      expect(calculatePercentage(75, 100)).toBe(75);
    });

    it('should handle decimal percentages', () => {
      expect(calculatePercentage(1, 3)).toBeCloseTo(33.33, 1);
      expect(calculatePercentage(2, 3)).toBeCloseTo(66.67, 1);
    });

    it('should return 0 for zero current', () => {
      expect(calculatePercentage(0, 100)).toBe(0);
    });

    it('should return 100 for completed progress', () => {
      expect(calculatePercentage(100, 100)).toBe(100);
    });

    it('should handle zero total gracefully', () => {
      expect(calculatePercentage(50, 0)).toBe(0);
    });

    it('should cap at 100%', () => {
      expect(calculatePercentage(150, 100)).toBe(100);
    });

    it('should not go below 0%', () => {
      expect(calculatePercentage(-10, 100)).toBe(0);
    });
  });

  describe('getProgressAriaLabel', () => {
    it('should return basic aria label', () => {
      const state = createProgressState({ current: 50, total: 100 });
      const label = getProgressAriaLabel(state);

      expect(label).toContain('50');
      expect(label).toContain('100');
    });

    it('should include custom label in aria label', () => {
      const state = createProgressState({
        current: 30,
        total: 100,
        label: '학습 진행률',
      });
      const label = getProgressAriaLabel(state);

      expect(label).toContain('학습 진행률');
    });

    it('should include completed status in aria label', () => {
      const state = createProgressState({
        current: 100,
        total: 100,
        status: 'completed',
      });
      const label = getProgressAriaLabel(state);

      expect(label).toContain('완료');
    });

    it('should include percentage in aria label', () => {
      const state = createProgressState({ current: 75, total: 100 });
      const label = getProgressAriaLabel(state);

      expect(label).toContain('75%');
    });
  });

  describe('getProgressAriaDescribedBy', () => {
    it('should return describedBy id', () => {
      const id = getProgressAriaDescribedBy('progress-1');

      expect(id).toBe('progress-1-description');
    });
  });

  describe('getProgressStyleClasses', () => {
    it('should return base classes', () => {
      const state = createProgressState();
      const config = createProgressConfig();
      const classes = getProgressStyleClasses(state, config);

      expect(classes.container).toContain('progress-container');
      expect(classes.track).toContain('progress-track');
      expect(classes.bar).toContain('progress-bar');
    });

    it('should add size class', () => {
      const state = createProgressState();
      const config = createProgressConfig({ size: 'lg' });
      const classes = getProgressStyleClasses(state, config);

      expect(classes.container).toContain('progress-container--lg');
    });

    it('should add variant class', () => {
      const state = createProgressState();
      const config = createProgressConfig({ variant: 'success' });
      const classes = getProgressStyleClasses(state, config);

      expect(classes.bar).toContain('progress-bar--success');
    });

    it('should add completed class', () => {
      const state = createProgressState({
        current: 100,
        total: 100,
        status: 'completed',
      });
      const config = createProgressConfig();
      const classes = getProgressStyleClasses(state, config);

      expect(classes.container).toContain('progress-container--completed');
    });

    it('should add active class', () => {
      const state = createProgressState({ status: 'active' });
      const config = createProgressConfig();
      const classes = getProgressStyleClasses(state, config);

      expect(classes.container).toContain('progress-container--active');
    });

    it('should add animated class when animate is true', () => {
      const state = createProgressState();
      const config = createProgressConfig({ animate: true });
      const classes = getProgressStyleClasses(state, config);

      expect(classes.bar).toContain('progress-bar--animated');
    });

    it('should not add animated class when animate is false', () => {
      const state = createProgressState();
      const config = createProgressConfig({ animate: false });
      const classes = getProgressStyleClasses(state, config);

      expect(classes.bar).not.toContain('progress-bar--animated');
    });
  });

  describe('formatProgressLabel', () => {
    it('should format progress with current and total', () => {
      const label = formatProgressLabel(5, 10);

      expect(label).toBe('5 / 10');
    });

    it('should format with percentage', () => {
      const label = formatProgressLabel(5, 10, { showPercentage: true });

      expect(label).toContain('50%');
    });

    it('should format with custom separator', () => {
      const label = formatProgressLabel(5, 10, { separator: 'of' });

      expect(label).toBe('5 of 10');
    });

    it('should format with unit', () => {
      const label = formatProgressLabel(5, 10, { unit: '개 완료' });

      expect(label).toContain('5 / 10 개 완료');
    });
  });

  describe('getProgressStatusMessage', () => {
    it('should return idle message', () => {
      const message = getProgressStatusMessage('idle');

      expect(message).toBeDefined();
    });

    it('should return active message', () => {
      const message = getProgressStatusMessage('active');

      expect(message).toContain('진행');
    });

    it('should return completed message', () => {
      const message = getProgressStatusMessage('completed');

      expect(message).toContain('완료');
    });

    it('should return paused message', () => {
      const message = getProgressStatusMessage('paused');

      expect(message).toContain('중지');
    });
  });

  describe('getProgressColor', () => {
    it('should return default color', () => {
      const color = getProgressColor('default');

      expect(color).toBeDefined();
    });

    it('should return success color', () => {
      const color = getProgressColor('success');

      expect(color).toBeDefined();
    });

    it('should return warning color', () => {
      const color = getProgressColor('warning');

      expect(color).toBeDefined();
    });

    it('should return error color', () => {
      const color = getProgressColor('error');

      expect(color).toBeDefined();
    });

    it('should return info color', () => {
      const color = getProgressColor('info');

      expect(color).toBeDefined();
    });
  });

  describe('ProgressConfig Type', () => {
    it('should allow all optional properties', () => {
      const config: ProgressConfig = createProgressConfig({
        showLabel: true,
        showPercentage: true,
        animate: true,
        variant: 'success',
        size: 'lg',
        id: 'custom-id',
        height: '16px',
        borderRadius: '8px',
        backgroundColor: '#e5e7eb',
        indicatorColor: '#10b981',
      });

      expect(config.id).toBe('custom-id');
      expect(config.height).toBe('16px');
      expect(config.borderRadius).toBe('8px');
      expect(config.backgroundColor).toBe('#e5e7eb');
      expect(config.indicatorColor).toBe('#10b981');
    });
  });

  describe('ProgressState Type', () => {
    it('should have all required properties', () => {
      const state: ProgressState = {
        current: 50,
        total: 100,
        status: 'active',
      };

      expect(state.current).toBe(50);
      expect(state.total).toBe(100);
      expect(state.label).toBeUndefined();
    });
  });

  describe('ProgressStatus Type', () => {
    it('should support all status values', () => {
      const statuses: ProgressStatus[] = ['idle', 'active', 'paused', 'completed'];

      statuses.forEach(status => {
        const state = createProgressState({ status });
        expect(state.status).toBe(status);
      });
    });
  });

  describe('ProgressVariant Type', () => {
    it('should support all variant values', () => {
      const variants: ProgressVariant[] = ['default', 'success', 'warning', 'error', 'info'];

      variants.forEach(variant => {
        const config = createProgressConfig({ variant });
        expect(config.variant).toBe(variant);
      });
    });
  });
});

describe('Accessibility', () => {
  describe('ARIA Support', () => {
    it('should generate descriptive aria labels', () => {
      const state = createProgressState({ current: 50, total: 100 });
      const label = getProgressAriaLabel(state);

      expect(label.length).toBeGreaterThan(0);
    });

    it('should provide role information', () => {
      // progressbar role은 컴포넌트에서 사용됨
      const state = createProgressState();
      const config = createProgressConfig();
      const classes = getProgressStyleClasses(state, config);

      // progressbar role을 위한 클래스 포함
      expect(classes.bar).toContain('progress-bar');
    });

    it('should indicate completion status', () => {
      const completedState = createProgressState({
        current: 100,
        total: 100,
        status: 'completed',
      });
      const label = getProgressAriaLabel(completedState);

      expect(label).toContain('완료');
    });
  });

  describe('Screen Reader Support', () => {
    it('should announce progress changes', () => {
      const state = createProgressState({ current: 50, total: 100 });
      const label = getProgressAriaLabel(state);

      // 스크린 리더가 읽을 수 있는 설명적인 텍스트
      expect(label).toMatch(/\d+%/);
    });

    it('should provide context with custom labels', () => {
      const state = createProgressState({
        current: 3,
        total: 10,
        label: '학습 모듈',
      });
      const label = getProgressAriaLabel(state);

      expect(label).toContain('학습 모듈');
      expect(label).toContain('3');
      expect(label).toContain('10');
    });
  });
});

describe('Learning Progress Integration', () => {
  it('should track module completion', () => {
    let state = createProgressState({
      current: 0,
      total: 12,
      label: '학습 모듈',
      status: 'active',
    });

    // 모듈 1 완료
    state = updateProgressState(state, { increment: 1 });
    expect(state.current).toBe(1);
    expect(calculatePercentage(state.current, state.total)).toBeCloseTo(8.33, 1);

    // 모듈 2-5 완료
    state = updateProgressState(state, { increment: 4 });
    expect(state.current).toBe(5);
    expect(calculatePercentage(state.current, state.total)).toBeCloseTo(41.67, 1);

    // 모든 모듈 완료
    state = updateProgressState(state, {
      current: 12,
      autoComplete: true,
    });
    expect(state.current).toBe(12);
    expect(state.status).toBe('completed');
  });

  it('should track exercise attempts', () => {
    const state = createProgressState({
      current: 3,
      total: 5,
      label: '실습 진행률',
      status: 'active',
    });

    const label = formatProgressLabel(state.current, state.total, {
      unit: '개 완료',
      showPercentage: true,
    });

    expect(label).toContain('3 / 5');
    expect(label).toContain('60%');
    expect(label).toContain('개 완료');
  });

  it('should display level progress', () => {
    // Level 1: 3개 중 2개 완료
    const levelState = createProgressState({
      current: 2,
      total: 3,
      label: 'Level 1: 기초',
      status: 'active',
    });

    const percentage = calculatePercentage(levelState.current, levelState.total);
    expect(percentage).toBeCloseTo(66.67, 1);

    const ariaLabel = getProgressAriaLabel(levelState);
    expect(ariaLabel).toContain('Level 1');
    // 반올림으로 인해 67%로 표시됨
    expect(ariaLabel).toContain('67');
  });
});
