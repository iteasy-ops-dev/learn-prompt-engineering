/**
 * 로딩 상태 처리 컴포넌트 테스트
 *
 * @see specs/05-ui-ux.md
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import {
  // 설정
  createLoadingConfig,
  DEFAULT_LOADING_CONFIG,

  // 상태
  createLoadingState,
  updateLoadingState,
  startLoading,
  stopLoading,
  setLoadingProgress,
  setLoadingError,
  clearLoadingError,

  // 유틸리티
  calculateDelayedVisibility,
  getLoadingMessage,
  estimateRemainingTime,

  // 스타일
  getLoadingStyleClasses,
  getSpinnerStyle,
  getLoadingProgressBarStyle,
  getSkeletonStyle,

  // 접근성
  getLoadingAriaLabel,
  getLoadingAriaLive,
  getLoadingAriaValueNow,

  // 타입
  LoadingType,
  LoadingConfig,
  LoadingState,
} from '../../src/ui/loading';

describe('로딩 상태 처리 모듈', () => {
  // ==========================================================================
  // 설정 생성 테스트
  // ==========================================================================
  describe('createLoadingConfig', () => {
    it('기본 설정값으로 생성되어야 함', () => {
      const config = createLoadingConfig();

      expect(config.type).toBe('spinner');
      expect(config.showDelay).toBe(100);
      expect(config.minDisplayTime).toBe(300);
      expect(config.showMessage).toBe(true);
      expect(config.showProgress).toBe(false);
      expect(config.size).toBe('medium');
    });

    it('커스텀 설정을 적용할 수 있어야 함', () => {
      const config = createLoadingConfig({
        type: 'progress',
        showDelay: 200,
        showMessage: false,
        showProgress: true,
        size: 'large',
        message: '데이터 로딩 중...',
      });

      expect(config.type).toBe('progress');
      expect(config.showDelay).toBe(200);
      expect(config.showMessage).toBe(false);
      expect(config.showProgress).toBe(true);
      expect(config.size).toBe('large');
      expect(config.message).toBe('데이터 로딩 중...');
    });

    it('스켈레톤 타입 설정이 가능해야 함', () => {
      const config = createLoadingConfig({
        type: 'skeleton',
        skeletonCount: 5,
        skeletonHeight: '100px',
      });

      expect(config.type).toBe('skeleton');
      expect(config.skeletonCount).toBe(5);
      expect(config.skeletonHeight).toBe('100px');
    });
  });

  // ==========================================================================
  // 상태 관리 테스트
  // ==========================================================================
  describe('createLoadingState', () => {
    it('기본 상태로 생성되어야 함', () => {
      const state = createLoadingState();

      expect(state.isLoading).toBe(false);
      expect(state.isVisible).toBe(false);
      expect(state.progress).toBe(0);
      expect(state.message).toBeUndefined();
      expect(state.error).toBeUndefined();
      expect(state.startTime).toBeUndefined();
    });

    it('초기 상태를 지정할 수 있어야 함', () => {
      const state = createLoadingState({
        isLoading: true,
        message: '초기 메시지',
        progress: 50,
      });

      expect(state.isLoading).toBe(true);
      expect(state.message).toBe('초기 메시지');
      expect(state.progress).toBe(50);
    });
  });

  describe('updateLoadingState', () => {
    it('불변성을 유지하며 상태를 업데이트해야 함', () => {
      const state = createLoadingState({ isLoading: false });
      const newState = updateLoadingState(state, { isLoading: true });

      expect(state.isLoading).toBe(false);
      expect(newState.isLoading).toBe(true);
      expect(state).not.toBe(newState);
    });

    it('진행률을 업데이트할 수 있어야 함', () => {
      const state = createLoadingState({ isLoading: true, progress: 30 });
      const newState = updateLoadingState(state, { progress: 75 });

      expect(newState.progress).toBe(75);
    });

    it('에러를 설정할 수 있어야 함', () => {
      const state = createLoadingState({ isLoading: true });
      const newState = updateLoadingState(state, {
        error: '로딩 실패',
        isLoading: false,
      });

      expect(newState.error).toBe('로딩 실패');
      expect(newState.isLoading).toBe(false);
    });
  });

  describe('startLoading', () => {
    it('로딩 시작 상태를 반환해야 함', () => {
      const state = createLoadingState();
      const newState = startLoading(state, '데이터 불러오는 중...');

      expect(newState.isLoading).toBe(true);
      expect(newState.message).toBe('데이터 불러오는 중...');
      expect(newState.progress).toBe(0);
      expect(newState.error).toBeUndefined();
      expect(newState.startTime).toBeDefined();
    });

    it('기존 에러를 초기화해야 함', () => {
      const state = createLoadingState();
      const stateWithError = updateLoadingState(state, { error: '이전 에러' });
      const newState = startLoading(stateWithError);

      expect(newState.error).toBeUndefined();
    });
  });

  describe('stopLoading', () => {
    it('로딩 종료 상태를 반환해야 함', () => {
      const state = startLoading(createLoadingState());
      const newState = stopLoading(state);

      expect(newState.isLoading).toBe(false);
      expect(newState.progress).toBe(100);
    });

    it('성공 메시지를 설정할 수 있어야 함', () => {
      const state = startLoading(createLoadingState());
      const newState = stopLoading(state, '완료되었습니다!');

      expect(newState.isLoading).toBe(false);
      expect(newState.message).toBe('완료되었습니다!');
    });
  });

  describe('setLoadingProgress', () => {
    it('진행률을 설정해야 함', () => {
      const state = startLoading(createLoadingState());
      const newState = setLoadingProgress(state, 50);

      expect(newState.progress).toBe(50);
    });

    it('진행률은 0-100 범위로 제한되어야 함', () => {
      const state = startLoading(createLoadingState());

      const lowState = setLoadingProgress(state, -10);
      expect(lowState.progress).toBe(0);

      const highState = setLoadingProgress(state, 150);
      expect(highState.progress).toBe(100);
    });

    it('메시지와 함께 진행률을 설정할 수 있어야 함', () => {
      const state = startLoading(createLoadingState());
      const newState = setLoadingProgress(state, 75, '거의 완료...');

      expect(newState.progress).toBe(75);
      expect(newState.message).toBe('거의 완료...');
    });
  });

  describe('setLoadingError', () => {
    it('에러 상태를 설정해야 함', () => {
      const state = startLoading(createLoadingState());
      const newState = setLoadingError(state, '네트워크 오류');

      expect(newState.error).toBe('네트워크 오류');
      expect(newState.isLoading).toBe(false);
    });
  });

  describe('clearLoadingError', () => {
    it('에러를 초기화해야 함', () => {
      const state = setLoadingError(createLoadingState(), '에러');
      const newState = clearLoadingError(state);

      expect(newState.error).toBeUndefined();
    });
  });

  // ==========================================================================
  // 유틸리티 함수 테스트
  // ==========================================================================
  describe('calculateDelayedVisibility', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('showDelay 이후에 visible이 되어야 함', () => {
      const config = createLoadingConfig({ showDelay: 100 });
      const state = createLoadingState({ isLoading: true, startTime: Date.now() });

      // 50ms 후 - 아직 visible 아님
      vi.advanceTimersByTime(50);
      expect(calculateDelayedVisibility(state, config, Date.now())).toBe(false);

      // 100ms 이후 - visible 됨
      vi.advanceTimersByTime(50);
      expect(calculateDelayedVisibility(state, config, Date.now())).toBe(true);
    });

    it('로딩 중이 아니면 visible이 false여야 함', () => {
      const config = createLoadingConfig({ showDelay: 0 });
      const state = createLoadingState({ isLoading: false });

      expect(calculateDelayedVisibility(state, config, Date.now())).toBe(false);
    });

    it('showDelay가 0이면 즉시 visible이어야 함', () => {
      const config = createLoadingConfig({ showDelay: 0 });
      const state = createLoadingState({ isLoading: true, startTime: Date.now() });

      expect(calculateDelayedVisibility(state, config, Date.now())).toBe(true);
    });
  });

  describe('getLoadingMessage', () => {
    it('상태에 메시지가 있으면 해당 메시지를 반환해야 함', () => {
      const state = createLoadingState({ message: '커스텀 메시지' });
      const config = createLoadingConfig({ message: '기본 메시지' });

      expect(getLoadingMessage(state, config)).toBe('커스텀 메시지');
    });

    it('상태에 메시지가 없으면 설정의 메시지를 반환해야 함', () => {
      const state = createLoadingState();
      const config = createLoadingConfig({ message: '기본 메시지' });

      expect(getLoadingMessage(state, config)).toBe('기본 메시지');
    });

    it('모든 메시지가 없으면 기본 메시지를 반환해야 함', () => {
      const state = createLoadingState();
      const config = createLoadingConfig();

      expect(getLoadingMessage(state, config)).toBe('로딩 중...');
    });

    it('에러가 있으면 에러 메시지를 반환해야 함', () => {
      const state = createLoadingState({ error: '에러 발생' });
      const config = createLoadingConfig({ message: '기본 메시지' });

      expect(getLoadingMessage(state, config)).toBe('에러 발생');
    });
  });

  describe('estimateRemainingTime', () => {
    it('진행률 기반으로 남은 시간을 추정해야 함', () => {
      const state = createLoadingState({
        isLoading: true,
        progress: 50,
        startTime: Date.now() - 5000, // 5초 경과
      });

      const remaining = estimateRemainingTime(state, Date.now());

      // 50%에 5초 걸렸으므로 남은 50%도 약 5초 예상
      expect(remaining).toBeGreaterThan(4000);
      expect(remaining).toBeLessThan(6000);
    });

    it('진행률이 0이면 undefined를 반환해야 함', () => {
      const state = createLoadingState({
        isLoading: true,
        progress: 0,
        startTime: Date.now() - 1000,
      });

      expect(estimateRemainingTime(state, Date.now())).toBeUndefined();
    });

    it('로딩 중이 아니면 undefined를 반환해야 함', () => {
      const state = createLoadingState({
        isLoading: false,
        progress: 50,
      });

      expect(estimateRemainingTime(state, Date.now())).toBeUndefined();
    });
  });

  // ==========================================================================
  // 스타일 테스트
  // ==========================================================================
  describe('getLoadingStyleClasses', () => {
    it('기본 스타일 클래스를 반환해야 함', () => {
      const state = createLoadingState();
      const config = createLoadingConfig();
      const classes = getLoadingStyleClasses(state, config);

      expect(classes.container).toContain('loading-container');
      expect(classes.indicator).toContain('loading-indicator');
    });

    it('로딩 타입에 따른 클래스를 포함해야 함', () => {
      const state = createLoadingState();

      const spinnerClasses = getLoadingStyleClasses(
        state,
        createLoadingConfig({ type: 'spinner' })
      );
      expect(spinnerClasses.indicator).toContain('loading-indicator--spinner');

      const progressClasses = getLoadingStyleClasses(
        state,
        createLoadingConfig({ type: 'progress' })
      );
      expect(progressClasses.indicator).toContain('loading-indicator--progress');

      const skeletonClasses = getLoadingStyleClasses(
        state,
        createLoadingConfig({ type: 'skeleton' })
      );
      expect(skeletonClasses.indicator).toContain('loading-indicator--skeleton');
    });

    it('크기에 따른 클래스를 포함해야 함', () => {
      const state = createLoadingState();

      const smallClasses = getLoadingStyleClasses(
        state,
        createLoadingConfig({ size: 'small' })
      );
      expect(smallClasses.container).toContain('loading-container--small');

      const largeClasses = getLoadingStyleClasses(
        state,
        createLoadingConfig({ size: 'large' })
      );
      expect(largeClasses.container).toContain('loading-container--large');
    });

    it('로딩 중일 때 active 클래스를 포함해야 함', () => {
      const state = createLoadingState({ isLoading: true, isVisible: true });
      const config = createLoadingConfig();
      const classes = getLoadingStyleClasses(state, config);

      expect(classes.container).toContain('loading-container--active');
    });

    it('에러 상태일 때 error 클래스를 포함해야 함', () => {
      const state = createLoadingState({ error: '에러' });
      const config = createLoadingConfig();
      const classes = getLoadingStyleClasses(state, config);

      expect(classes.container).toContain('loading-container--error');
    });
  });

  describe('getSpinnerStyle', () => {
    it('크기에 따른 스피너 스타일을 반환해야 함', () => {
      const smallStyle = getSpinnerStyle('small');
      expect(smallStyle.width).toBe('16px');
      expect(smallStyle.height).toBe('16px');

      const mediumStyle = getSpinnerStyle('medium');
      expect(mediumStyle.width).toBe('24px');
      expect(mediumStyle.height).toBe('24px');

      const largeStyle = getSpinnerStyle('large');
      expect(largeStyle.width).toBe('48px');
      expect(largeStyle.height).toBe('48px');
    });

    it('커스텀 색상을 적용할 수 있어야 함', () => {
      const style = getSpinnerStyle('medium', '#FF0000');
      expect(style.borderTopColor).toBe('#FF0000');
    });
  });

  describe('getLoadingProgressBarStyle', () => {
    it('진행률에 따른 너비를 반환해야 함', () => {
      const style50 = getLoadingProgressBarStyle(50);
      expect(style50.width).toBe('50%');

      const style100 = getLoadingProgressBarStyle(100);
      expect(style100.width).toBe('100%');
    });

    it('애니메이션 여부를 설정할 수 있어야 함', () => {
      const withAnimation = getLoadingProgressBarStyle(50, true);
      expect(withAnimation.transition).toBeDefined();

      const withoutAnimation = getLoadingProgressBarStyle(50, false);
      expect(withoutAnimation.transition).toBeUndefined();
    });
  });

  describe('getSkeletonStyle', () => {
    it('높이와 너비를 설정할 수 있어야 함', () => {
      const style = getSkeletonStyle('100px', '50%');
      expect(style.height).toBe('100px');
      expect(style.width).toBe('50%');
    });

    it('기본값으로 스타일을 생성해야 함', () => {
      const style = getSkeletonStyle();
      expect(style.height).toBeDefined();
      expect(style.width).toBe('100%');
    });

    it('둥근 모서리 옵션을 적용할 수 있어야 함', () => {
      const roundedStyle = getSkeletonStyle('20px', '100%', true);
      expect(roundedStyle.borderRadius).toBe('9999px');

      const squareStyle = getSkeletonStyle('20px', '100%', false);
      expect(roundedStyle.borderRadius).not.toBe(squareStyle.borderRadius);
    });
  });

  // ==========================================================================
  // 접근성 테스트
  // ==========================================================================
  describe('getLoadingAriaLabel', () => {
    it('로딩 중일 때 적절한 레이블을 반환해야 함', () => {
      const state = createLoadingState({ isLoading: true, message: '데이터 로딩' });
      const label = getLoadingAriaLabel(state);

      expect(label).toContain('데이터 로딩');
    });

    it('진행률이 있을 때 진행률을 포함해야 함', () => {
      const state = createLoadingState({ isLoading: true, progress: 75 });
      const label = getLoadingAriaLabel(state);

      expect(label).toContain('75');
    });

    it('에러 상태일 때 에러 정보를 포함해야 함', () => {
      const state = createLoadingState({ error: '로딩 실패' });
      const label = getLoadingAriaLabel(state);

      expect(label).toContain('로딩 실패');
    });
  });

  describe('getLoadingAriaLive', () => {
    it('로딩 중일 때 polite를 반환해야 함', () => {
      const state = createLoadingState({ isLoading: true });
      expect(getLoadingAriaLive(state)).toBe('polite');
    });

    it('에러 상태일 때 assertive를 반환해야 함', () => {
      const state = createLoadingState({ error: '에러' });
      expect(getLoadingAriaLive(state)).toBe('assertive');
    });

    it('로딩이 아닐 때 off를 반환해야 함', () => {
      const state = createLoadingState({ isLoading: false });
      expect(getLoadingAriaLive(state)).toBe('off');
    });
  });

  describe('getLoadingAriaValueNow', () => {
    it('진행률을 반환해야 함', () => {
      const state = createLoadingState({ progress: 50 });
      expect(getLoadingAriaValueNow(state)).toBe(50);
    });

    it('undefined면 0을 반환해야 함', () => {
      const state = createLoadingState();
      expect(getLoadingAriaValueNow(state)).toBe(0);
    });
  });
});
