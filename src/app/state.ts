/**
 * 애플리케이션 상태 관리
 */

/**
 * 앱 전체 상태 인터페이스
 */
export interface AppState {
  currentView: 'dashboard' | 'modules' | 'module-detail';
  currentModuleId: string | null;
  currentExerciseIndex: number;
  currentResponse: string;
  isStreaming: boolean;
  selfScore: number | null;
  checkedCriteria: Set<string>;
  revealedHints: number;
}

/**
 * 초기 상태 생성 팩토리
 */
export function createInitialState(): AppState {
  return {
    currentView: 'dashboard',
    currentModuleId: null,
    currentExerciseIndex: 0,
    currentResponse: '',
    isStreaming: false,
    selfScore: null,
    checkedCriteria: new Set(),
    revealedHints: 0,
  };
}

/**
 * 앱 상태 싱글톤
 */
export const state: AppState = createInitialState();
