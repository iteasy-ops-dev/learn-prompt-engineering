/**
 * 피드백/알림 (Toast) 컴포넌트 테스트
 *
 * @see specs/05-ui-ux.md
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  // Config 함수
  createToastConfig,
  // State 함수
  createToastState,
  updateToastState,
  // Toast 관리 함수
  createToastManager,
  addToast,
  removeToast,
  clearAllToasts,
  // 유틸리티 함수
  getToastAriaLabel,
  getToastAriaLive,
  getToastStyleClasses,
  getToastIconName,
  getToastColor,
  getToastPosition,
  isToastVisible,
  shouldAutoHide,
  calculateAutoHideDuration,
  // 타입
  ToastType,
  ToastConfig,
  ToastState,
  ToastManagerState,
  ToastPosition,
} from '../../src/ui/toast';

describe('Toast 컴포넌트', () => {
  // ============================================================================
  // Config 함수 테스트
  // ============================================================================
  describe('createToastConfig', () => {
    it('기본 설정으로 생성되어야 한다', () => {
      const config = createToastConfig();

      expect(config.position).toBe('bottom-right');
      expect(config.duration).toBe(5000);
      expect(config.maxToasts).toBe(5);
      expect(config.showCloseButton).toBe(true);
      expect(config.pauseOnHover).toBe(true);
      expect(config.stackDirection).toBe('up');
    });

    it('사용자 정의 설정으로 생성되어야 한다', () => {
      const config = createToastConfig({
        position: 'top-center',
        duration: 3000,
        maxToasts: 3,
        showCloseButton: false,
      });

      expect(config.position).toBe('top-center');
      expect(config.duration).toBe(3000);
      expect(config.maxToasts).toBe(3);
      expect(config.showCloseButton).toBe(false);
    });

    it('부분 설정 시 기본값과 병합되어야 한다', () => {
      const config = createToastConfig({
        duration: 10000,
      });

      expect(config.duration).toBe(10000);
      expect(config.position).toBe('bottom-right'); // 기본값 유지
      expect(config.maxToasts).toBe(5); // 기본값 유지
    });
  });

  // ============================================================================
  // Toast State 테스트
  // ============================================================================
  describe('createToastState', () => {
    it('필수 필드로 Toast 상태를 생성해야 한다', () => {
      const state = createToastState({
        type: 'success',
        message: '저장되었습니다.',
      });

      expect(state.id).toBeDefined();
      expect(state.type).toBe('success');
      expect(state.message).toBe('저장되었습니다.');
      expect(state.visible).toBe(true);
      expect(state.createdAt).toBeInstanceOf(Date);
    });

    it('모든 타입의 Toast를 생성할 수 있어야 한다', () => {
      const types: ToastType[] = ['success', 'error', 'warning', 'info'];

      types.forEach((type) => {
        const state = createToastState({ type, message: 'test' });
        expect(state.type).toBe(type);
      });
    });

    it('액션 버튼이 있는 Toast를 생성할 수 있어야 한다', () => {
      const mockOnClick = vi.fn();
      const state = createToastState({
        type: 'info',
        message: '업데이트가 있습니다.',
        action: {
          label: '업데이트',
          onClick: mockOnClick,
        },
      });

      expect(state.action).toBeDefined();
      expect(state.action?.label).toBe('업데이트');
      expect(state.action?.onClick).toBe(mockOnClick);
    });

    it('사용자 정의 지속 시간을 설정할 수 있어야 한다', () => {
      const state = createToastState({
        type: 'warning',
        message: '주의하세요.',
        duration: 10000,
      });

      expect(state.duration).toBe(10000);
    });

    it('고유한 ID가 생성되어야 한다', () => {
      const state1 = createToastState({ type: 'info', message: 'test1' });
      const state2 = createToastState({ type: 'info', message: 'test2' });

      expect(state1.id).not.toBe(state2.id);
    });
  });

  describe('updateToastState', () => {
    it('Toast 상태를 업데이트해야 한다', () => {
      const state = createToastState({
        type: 'info',
        message: '원래 메시지',
      });

      const updated = updateToastState(state, {
        message: '새 메시지',
      });

      expect(updated.message).toBe('새 메시지');
      expect(updated.id).toBe(state.id); // ID는 유지
    });

    it('visible 상태를 업데이트해야 한다', () => {
      const state = createToastState({
        type: 'success',
        message: 'test',
      });

      const hidden = updateToastState(state, { visible: false });

      expect(hidden.visible).toBe(false);
    });

    it('paused 상태를 업데이트해야 한다', () => {
      const state = createToastState({
        type: 'info',
        message: 'test',
      });

      const paused = updateToastState(state, { paused: true });

      expect(paused.paused).toBe(true);
    });
  });

  // ============================================================================
  // Toast Manager 테스트
  // ============================================================================
  describe('createToastManager', () => {
    it('빈 상태로 매니저를 생성해야 한다', () => {
      const manager = createToastManager();

      expect(manager.toasts).toEqual([]);
      expect(manager.config).toBeDefined();
    });

    it('사용자 정의 설정으로 매니저를 생성해야 한다', () => {
      const manager = createToastManager({
        duration: 3000,
        maxToasts: 3,
      });

      expect(manager.config.duration).toBe(3000);
      expect(manager.config.maxToasts).toBe(3);
    });
  });

  describe('addToast', () => {
    it('Toast를 추가해야 한다', () => {
      const manager = createToastManager();
      const newManager = addToast(manager, {
        type: 'success',
        message: '성공!',
      });

      expect(newManager.toasts).toHaveLength(1);
      expect(newManager.toasts[0].message).toBe('성공!');
    });

    it('여러 Toast를 추가할 수 있어야 한다', () => {
      let manager = createToastManager();
      manager = addToast(manager, { type: 'info', message: '첫 번째' });
      manager = addToast(manager, { type: 'info', message: '두 번째' });
      manager = addToast(manager, { type: 'info', message: '세 번째' });

      expect(manager.toasts).toHaveLength(3);
    });

    it('최대 개수를 초과하면 오래된 Toast를 제거해야 한다', () => {
      let manager = createToastManager({ maxToasts: 2 });
      manager = addToast(manager, { type: 'info', message: '첫 번째' });
      manager = addToast(manager, { type: 'info', message: '두 번째' });
      manager = addToast(manager, { type: 'info', message: '세 번째' });

      expect(manager.toasts).toHaveLength(2);
      expect(manager.toasts[0].message).toBe('두 번째');
      expect(manager.toasts[1].message).toBe('세 번째');
    });
  });

  describe('removeToast', () => {
    it('ID로 Toast를 제거해야 한다', () => {
      let manager = createToastManager();
      manager = addToast(manager, { type: 'info', message: '삭제할 항목' });
      const toastId = manager.toasts[0].id;

      const newManager = removeToast(manager, toastId);

      expect(newManager.toasts).toHaveLength(0);
    });

    it('존재하지 않는 ID로 제거해도 에러가 발생하지 않아야 한다', () => {
      let manager = createToastManager();
      manager = addToast(manager, { type: 'info', message: 'test' });

      const newManager = removeToast(manager, 'non-existent-id');

      expect(newManager.toasts).toHaveLength(1);
    });
  });

  describe('clearAllToasts', () => {
    it('모든 Toast를 제거해야 한다', () => {
      let manager = createToastManager();
      manager = addToast(manager, { type: 'info', message: '첫 번째' });
      manager = addToast(manager, { type: 'info', message: '두 번째' });
      manager = addToast(manager, { type: 'info', message: '세 번째' });

      const cleared = clearAllToasts(manager);

      expect(cleared.toasts).toHaveLength(0);
    });
  });

  // ============================================================================
  // 접근성 함수 테스트
  // ============================================================================
  describe('getToastAriaLabel', () => {
    it('타입에 따른 aria-label을 생성해야 한다', () => {
      const successToast = createToastState({ type: 'success', message: '저장됨' });
      const errorToast = createToastState({ type: 'error', message: '오류 발생' });

      expect(getToastAriaLabel(successToast)).toContain('성공');
      expect(getToastAriaLabel(successToast)).toContain('저장됨');
      expect(getToastAriaLabel(errorToast)).toContain('오류');
    });

    it('액션이 있는 경우 안내를 포함해야 한다', () => {
      const toast = createToastState({
        type: 'info',
        message: '업데이트 가능',
        action: { label: '업데이트', onClick: vi.fn() },
      });

      const label = getToastAriaLabel(toast);
      expect(label).toContain('업데이트');
    });
  });

  describe('getToastAriaLive', () => {
    it('에러 타입은 assertive를 반환해야 한다', () => {
      expect(getToastAriaLive('error')).toBe('assertive');
    });

    it('다른 타입은 polite를 반환해야 한다', () => {
      expect(getToastAriaLive('success')).toBe('polite');
      expect(getToastAriaLive('warning')).toBe('polite');
      expect(getToastAriaLive('info')).toBe('polite');
    });
  });

  // ============================================================================
  // 스타일 함수 테스트
  // ============================================================================
  describe('getToastStyleClasses', () => {
    it('기본 클래스를 반환해야 한다', () => {
      const toast = createToastState({ type: 'info', message: 'test' });
      const classes = getToastStyleClasses(toast);

      expect(classes.container).toContain('toast');
      expect(classes.container).toContain('toast--info');
    });

    it('타입별 클래스를 반환해야 한다', () => {
      const successToast = createToastState({ type: 'success', message: 'test' });
      const errorToast = createToastState({ type: 'error', message: 'test' });

      expect(getToastStyleClasses(successToast).container).toContain('toast--success');
      expect(getToastStyleClasses(errorToast).container).toContain('toast--error');
    });

    it('숨김 상태의 클래스를 반환해야 한다', () => {
      const toast = createToastState({ type: 'info', message: 'test' });
      const hiddenToast = updateToastState(toast, { visible: false });

      const classes = getToastStyleClasses(hiddenToast);
      expect(classes.container).toContain('toast--hidden');
    });
  });

  describe('getToastIconName', () => {
    it('타입별 아이콘 이름을 반환해야 한다', () => {
      expect(getToastIconName('success')).toBe('check-circle');
      expect(getToastIconName('error')).toBe('x-circle');
      expect(getToastIconName('warning')).toBe('alert-triangle');
      expect(getToastIconName('info')).toBe('info');
    });
  });

  describe('getToastColor', () => {
    it('타입별 색상을 반환해야 한다', () => {
      expect(getToastColor('success')).toBe('#10B981');
      expect(getToastColor('error')).toBe('#EF4444');
      expect(getToastColor('warning')).toBe('#F59E0B');
      expect(getToastColor('info')).toBe('#6366F1');
    });
  });

  describe('getToastPosition', () => {
    it('위치별 스타일을 반환해야 한다', () => {
      const bottomRight = getToastPosition('bottom-right');
      expect(bottomRight.bottom).toBeDefined();
      expect(bottomRight.right).toBeDefined();

      const topCenter = getToastPosition('top-center');
      expect(topCenter.top).toBeDefined();
      expect(topCenter.left).toBe('50%');
    });
  });

  // ============================================================================
  // 유틸리티 함수 테스트
  // ============================================================================
  describe('isToastVisible', () => {
    it('visible 상태를 확인해야 한다', () => {
      const visibleToast = createToastState({ type: 'info', message: 'test' });
      const hiddenToast = updateToastState(visibleToast, { visible: false });

      expect(isToastVisible(visibleToast)).toBe(true);
      expect(isToastVisible(hiddenToast)).toBe(false);
    });
  });

  describe('shouldAutoHide', () => {
    it('액션이 없는 경우 자동 숨김이어야 한다', () => {
      const toast = createToastState({ type: 'info', message: 'test' });
      expect(shouldAutoHide(toast)).toBe(true);
    });

    it('duration이 0인 경우 자동 숨김이 아니어야 한다', () => {
      const toast = createToastState({
        type: 'info',
        message: 'test',
        duration: 0,
      });
      expect(shouldAutoHide(toast)).toBe(false);
    });

    it('paused 상태에서는 자동 숨김이 아니어야 한다', () => {
      const toast = createToastState({ type: 'info', message: 'test' });
      const pausedToast = updateToastState(toast, { paused: true });
      expect(shouldAutoHide(pausedToast)).toBe(false);
    });
  });

  describe('calculateAutoHideDuration', () => {
    it('Toast의 지속 시간을 반환해야 한다', () => {
      const toast = createToastState({
        type: 'info',
        message: 'test',
        duration: 3000,
      });

      expect(calculateAutoHideDuration(toast)).toBe(3000);
    });

    it('지속 시간이 없으면 기본값을 반환해야 한다', () => {
      const toast = createToastState({ type: 'info', message: 'test' });
      const config = createToastConfig({ duration: 5000 });

      expect(calculateAutoHideDuration(toast, config)).toBe(5000);
    });
  });
});
