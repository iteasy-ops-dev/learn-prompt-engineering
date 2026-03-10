/**
 * state.ts 테스트
 * 앱 상태 관리 검증
 */

import { describe, it, expect } from 'vitest';
import { createInitialState, state, type AppState } from '../../src/app/state';

describe('createInitialState', () => {
  it('올바른 초기 상태를 생성해야 함', () => {
    const initialState = createInitialState();

    expect(initialState.currentView).toBe('dashboard');
    expect(initialState.currentModuleId).toBeNull();
    expect(initialState.currentExerciseIndex).toBe(0);
    expect(initialState.currentResponse).toBe('');
    expect(initialState.isStreaming).toBe(false);
    expect(initialState.selfScore).toBeNull();
    expect(initialState.checkedCriteria).toBeInstanceOf(Set);
    expect(initialState.checkedCriteria.size).toBe(0);
    expect(initialState.revealedHints).toBe(0);
  });

  it('매번 새로운 인스턴스를 생성해야 함', () => {
    const state1 = createInitialState();
    const state2 = createInitialState();
    expect(state1).not.toBe(state2);
    expect(state1.checkedCriteria).not.toBe(state2.checkedCriteria);
  });
});

describe('state 싱글톤', () => {
  it('AppState 인터페이스를 만족해야 함', () => {
    expect(state).toHaveProperty('currentView');
    expect(state).toHaveProperty('currentModuleId');
    expect(state).toHaveProperty('currentExerciseIndex');
    expect(state).toHaveProperty('currentResponse');
    expect(state).toHaveProperty('isStreaming');
    expect(state).toHaveProperty('selfScore');
    expect(state).toHaveProperty('checkedCriteria');
    expect(state).toHaveProperty('revealedHints');
  });

  it('상태를 변경할 수 있어야 함', () => {
    const originalView = state.currentView;
    state.currentView = 'modules';
    expect(state.currentView).toBe('modules');
    state.currentView = originalView; // 복원
  });
});
