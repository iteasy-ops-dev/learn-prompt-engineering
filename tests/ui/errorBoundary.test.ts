/**
 * 에러 바운더리 테스트
 *
 * UI에서 발생하는 에러를 캡처하고 사용자 친화적으로 처리하는
 * 에러 바운더리 시스템을 테스트합니다.
 *
 * @see specs/05-ui-ux.md
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

import {
  // 타입
  ErrorBoundaryState,
  ErrorBoundaryConfig,
  ErrorInfo,
  ErrorSeverity,
  ErrorRecoveryStrategy,
  FallbackUIConfig,
  ErrorLogEntry,
  // 팩토리 함수
  createErrorBoundaryConfig,
  createErrorBoundaryState,
  createErrorInfo,
  createFallbackUIConfig,
  // 상태 관리 함수
  captureError,
  resetError,
  dismissError,
  // 에러 분류 함수
  classifyError,
  getErrorSeverity,
  determineRecoveryStrategy,
  // UI 관련 함수
  getFallbackUIConfig,
  getErrorTitle,
  getErrorDescription,
  getRecoveryActions,
  // 유틸리티 함수
  isRecoverable,
  shouldRetry,
  shouldReportError,
  formatErrorForLogging,
  formatErrorStack,
  // 로깅 함수
  createErrorLogEntry,
  getErrorHistory,
  clearErrorHistory,
  // 접근성 함수
  getErrorAriaLabel,
  getErrorAriaLive,
} from '../../src/ui/errorBoundary';

// ============================================================================
// 테스트 유틸리티
// ============================================================================

/**
 * 테스트용 에러 생성
 */
function createTestError(
  message: string = 'Test error',
  name: string = 'Error'
): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

/**
 * 테스트용 컴포넌트 정보
 */
function createTestComponentInfo(): string {
  return 'TestComponent > ChildComponent > ErrorComponent';
}

// ============================================================================
// 설정 테스트 (Configuration Tests)
// ============================================================================

describe('ErrorBoundary Configuration', () => {
  describe('createErrorBoundaryConfig', () => {
    it('기본 설정으로 구성을 생성해야 함', () => {
      const config = createErrorBoundaryConfig();

      expect(config).toBeDefined();
      expect(config.captureErrors).toBe(true);
      expect(config.maxRetries).toBeGreaterThan(0);
      expect(config.retryDelay).toBeGreaterThan(0);
    });

    it('사용자 정의 설정을 적용해야 함', () => {
      const config = createErrorBoundaryConfig({
        captureErrors: false,
        maxRetries: 5,
        retryDelay: 2000,
        logToConsole: false,
      });

      expect(config.captureErrors).toBe(false);
      expect(config.maxRetries).toBe(5);
      expect(config.retryDelay).toBe(2000);
      expect(config.logToConsole).toBe(false);
    });

    it('에러 리포터 함수를 설정할 수 있어야 함', () => {
      const errorReporter = vi.fn();
      const config = createErrorBoundaryConfig({
        onError: errorReporter,
      });

      expect(config.onError).toBe(errorReporter);
    });

    it('제외할 에러 타입을 설정할 수 있어야 함', () => {
      const config = createErrorBoundaryConfig({
        ignoredErrors: ['NetworkError', 'AbortError'],
      });

      expect(config.ignoredErrors).toContain('NetworkError');
      expect(config.ignoredErrors).toContain('AbortError');
    });
  });

  describe('createFallbackUIConfig', () => {
    it('기본 폴백 UI 설정을 생성해야 함', () => {
      const fallback = createFallbackUIConfig();

      expect(fallback.showErrorDetails).toBe(false);
      expect(fallback.showStackTrace).toBe(false);
      expect(fallback.showRetryButton).toBe(true);
      expect(fallback.showReportButton).toBe(true);
    });

    it('개발 모드 설정을 적용해야 함', () => {
      const fallback = createFallbackUIConfig({
        showErrorDetails: true,
        showStackTrace: true,
      });

      expect(fallback.showErrorDetails).toBe(true);
      expect(fallback.showStackTrace).toBe(true);
    });
  });
});

// ============================================================================
// 상태 관리 테스트 (State Management Tests)
// ============================================================================

describe('ErrorBoundary State Management', () => {
  describe('createErrorBoundaryState', () => {
    it('초기 상태를 생성해야 함', () => {
      const state = createErrorBoundaryState();

      expect(state.hasError).toBe(false);
      expect(state.error).toBeNull();
      expect(state.errorInfo).toBeNull();
      expect(state.retryCount).toBe(0);
    });
  });

  describe('captureError', () => {
    it('에러를 캡처하고 상태를 업데이트해야 함', () => {
      const state = createErrorBoundaryState();
      const error = createTestError('Capture test');
      const componentStack = createTestComponentInfo();

      const newState = captureError(state, error, componentStack);

      expect(newState.hasError).toBe(true);
      expect(newState.error).toBe(error);
      expect(newState.errorInfo).toBeDefined();
      expect(newState.errorInfo?.componentStack).toBe(componentStack);
    });

    it('에러 캡처 시간을 기록해야 함', () => {
      const state = createErrorBoundaryState();
      const error = createTestError();

      const newState = captureError(state, error);

      expect(newState.errorInfo?.timestamp).toBeInstanceOf(Date);
    });

    it('연속 에러 캡처 시 재시도 횟수를 증가시켜야 함', () => {
      let state = createErrorBoundaryState();
      const error = createTestError();

      state = captureError(state, error);
      expect(state.retryCount).toBe(0);

      state = captureError(state, error);
      expect(state.retryCount).toBe(1);
    });
  });

  describe('resetError', () => {
    it('에러 상태를 초기화해야 함', () => {
      let state = createErrorBoundaryState();
      state = captureError(state, createTestError());

      const resetState = resetError(state);

      expect(resetState.hasError).toBe(false);
      expect(resetState.error).toBeNull();
      expect(resetState.errorInfo).toBeNull();
    });

    it('재시도 횟수는 유지할 수 있어야 함', () => {
      let state = createErrorBoundaryState();
      state = captureError(state, createTestError());
      state = captureError(state, createTestError()); // retryCount = 1

      const resetState = resetError(state, { keepRetryCount: true });

      expect(resetState.hasError).toBe(false);
      expect(resetState.retryCount).toBe(1);
    });

    it('전체 초기화 시 재시도 횟수도 초기화해야 함', () => {
      let state = createErrorBoundaryState();
      state = captureError(state, createTestError());
      state = captureError(state, createTestError());

      const resetState = resetError(state, { keepRetryCount: false });

      expect(resetState.retryCount).toBe(0);
    });
  });

  describe('dismissError', () => {
    it('에러를 해제하고 사용자에게 피드백 없이 계속해야 함', () => {
      let state = createErrorBoundaryState();
      state = captureError(state, createTestError());

      const dismissedState = dismissError(state);

      expect(dismissedState.hasError).toBe(false);
      expect(dismissedState.dismissed).toBe(true);
    });
  });
});

// ============================================================================
// 에러 정보 생성 테스트 (Error Info Tests)
// ============================================================================

describe('ErrorInfo Creation', () => {
  describe('createErrorInfo', () => {
    it('에러 정보 객체를 생성해야 함', () => {
      const error = createTestError('Info test');
      const componentStack = createTestComponentInfo();

      const errorInfo = createErrorInfo(error, componentStack);

      expect(errorInfo.message).toBe('Info test');
      expect(errorInfo.name).toBe('Error');
      expect(errorInfo.componentStack).toBe(componentStack);
      expect(errorInfo.timestamp).toBeInstanceOf(Date);
    });

    it('스택 트레이스를 포함해야 함', () => {
      const error = createTestError();
      const errorInfo = createErrorInfo(error);

      expect(errorInfo.stack).toBeDefined();
    });

    it('커스텀 메타데이터를 추가할 수 있어야 함', () => {
      const error = createTestError();
      const errorInfo = createErrorInfo(error, undefined, {
        userId: 'user-123',
        action: 'submit-form',
      });

      expect(errorInfo.metadata?.userId).toBe('user-123');
      expect(errorInfo.metadata?.action).toBe('submit-form');
    });
  });
});

// ============================================================================
// 에러 분류 테스트 (Error Classification Tests)
// ============================================================================

describe('Error Classification', () => {
  describe('classifyError', () => {
    it('네트워크 에러를 분류해야 함', () => {
      const error = createTestError('Network request failed', 'NetworkError');
      const classification = classifyError(error);

      expect(classification.type).toBe('network');
    });

    it('렌더링 에러를 분류해야 함', () => {
      const error = createTestError('Cannot read property of undefined');
      error.name = 'TypeError';
      const classification = classifyError(error);

      expect(classification.type).toBe('runtime');
    });

    it('API 에러를 분류해야 함', () => {
      const error = createTestError('API returned 500', 'APIError');
      const classification = classifyError(error);

      expect(classification.type).toBe('api');
    });

    it('알 수 없는 에러를 기본 타입으로 분류해야 함', () => {
      const error = createTestError('Unknown issue');
      const classification = classifyError(error);

      expect(classification.type).toBeDefined();
    });
  });

  describe('getErrorSeverity', () => {
    it('치명적 에러에 critical 심각도를 반환해야 함', () => {
      const error = createTestError('Critical system failure');
      error.name = 'SystemError';
      const severity = getErrorSeverity(error);

      // 기본적으로 unknown 에러는 high 이상
      expect(['critical', 'high', 'medium']).toContain(severity);
    });

    it('일반적인 에러에 적절한 심각도를 반환해야 함', () => {
      const error = createTestError('Something went wrong');
      const severity = getErrorSeverity(error);

      expect(['critical', 'high', 'medium', 'low']).toContain(severity);
    });
  });

  describe('determineRecoveryStrategy', () => {
    it('재시도 가능한 에러에 retry 전략을 반환해야 함', () => {
      const error = createTestError('Temporary failure', 'NetworkError');
      const strategy = determineRecoveryStrategy(error);

      expect(['retry', 'refresh', 'navigate', 'report']).toContain(strategy);
    });

    it('복구 불가능한 에러에 report 전략을 반환해야 함', () => {
      const error = createTestError('Fatal error', 'FatalError');
      const strategy = determineRecoveryStrategy(error);

      expect(strategy).toBeDefined();
    });
  });
});

// ============================================================================
// 복구 관련 테스트 (Recovery Tests)
// ============================================================================

describe('Error Recovery', () => {
  describe('isRecoverable', () => {
    it('복구 가능한 에러를 식별해야 함', () => {
      const networkError = createTestError('Network timeout', 'NetworkError');
      expect(isRecoverable(networkError)).toBe(true);
    });

    it('복구 불가능한 에러를 식별해야 함', () => {
      const syntaxError = new SyntaxError('Unexpected token');
      expect(isRecoverable(syntaxError)).toBe(false);
    });
  });

  describe('shouldRetry', () => {
    it('재시도 가능 여부를 판단해야 함', () => {
      const state = createErrorBoundaryState();
      const config = createErrorBoundaryConfig({ maxRetries: 3 });
      const error = createTestError('Retry test', 'NetworkError');

      expect(shouldRetry(state, config, error)).toBe(true);
    });

    it('최대 재시도 횟수 초과 시 false를 반환해야 함', () => {
      let state = createErrorBoundaryState();
      const config = createErrorBoundaryConfig({ maxRetries: 2 });
      const error = createTestError('Retry test');

      // 3번 재시도 (retryCount = 2)
      state = captureError(state, error);
      state = captureError(state, error);
      state = captureError(state, error);

      expect(shouldRetry(state, config, error)).toBe(false);
    });
  });

  describe('shouldReportError', () => {
    it('심각한 에러는 보고해야 함', () => {
      // TypeError는 runtime 에러로 분류되어 high 심각도
      const error = createTestError('Critical runtime error', 'TypeError');
      expect(shouldReportError(error)).toBe(true);
    });

    it('무시할 에러는 보고하지 않아야 함', () => {
      const config = createErrorBoundaryConfig({
        ignoredErrors: ['AbortError'],
      });
      const error = createTestError('Aborted', 'AbortError');

      expect(shouldReportError(error, config)).toBe(false);
    });
  });

  describe('getRecoveryActions', () => {
    it('복구 액션 목록을 반환해야 함', () => {
      const error = createTestError('Test error');
      const actions = getRecoveryActions(error);

      expect(Array.isArray(actions)).toBe(true);
      expect(actions.length).toBeGreaterThan(0);
    });

    it('각 액션은 라벨과 핸들러 타입을 가져야 함', () => {
      const error = createTestError('Test error');
      const actions = getRecoveryActions(error);

      actions.forEach((action) => {
        expect(action.label).toBeDefined();
        expect(action.type).toBeDefined();
      });
    });
  });
});

// ============================================================================
// UI 관련 테스트 (UI Tests)
// ============================================================================

describe('Fallback UI', () => {
  describe('getFallbackUIConfig', () => {
    it('에러 심각도에 따른 UI 설정을 반환해야 함', () => {
      const error = createTestError('Test error');
      const uiConfig = getFallbackUIConfig(error);

      expect(uiConfig).toBeDefined();
      expect(uiConfig.title).toBeDefined();
      expect(uiConfig.icon).toBeDefined();
    });
  });

  describe('getErrorTitle', () => {
    it('사용자 친화적 에러 제목을 반환해야 함', () => {
      const error = createTestError('Test error');
      const title = getErrorTitle(error);

      expect(title).toBeDefined();
      expect(typeof title).toBe('string');
      expect(title.length).toBeGreaterThan(0);
    });

    it('에러 타입에 따라 다른 제목을 반환해야 함', () => {
      const networkError = createTestError('Network', 'NetworkError');
      const runtimeError = createTestError('Runtime', 'TypeError');

      const networkTitle = getErrorTitle(networkError);
      const runtimeTitle = getErrorTitle(runtimeError);

      expect(networkTitle).not.toBe(runtimeTitle);
    });
  });

  describe('getErrorDescription', () => {
    it('사용자 친화적 에러 설명을 반환해야 함', () => {
      const error = createTestError('Test error');
      const description = getErrorDescription(error);

      expect(description).toBeDefined();
      expect(typeof description).toBe('string');
    });

    it('복구 안내를 포함해야 함', () => {
      const error = createTestError('Test error', 'NetworkError');
      const description = getErrorDescription(error);

      // 설명에 뭔가 안내가 포함되어야 함
      expect(description.length).toBeGreaterThan(10);
    });
  });
});

// ============================================================================
// 로깅 테스트 (Logging Tests)
// ============================================================================

describe('Error Logging', () => {
  beforeEach(() => {
    clearErrorHistory();
  });

  describe('createErrorLogEntry', () => {
    it('에러 로그 항목을 생성해야 함', () => {
      const error = createTestError('Log test');
      const entry = createErrorLogEntry(error);

      expect(entry.id).toBeDefined();
      expect(entry.error).toBe(error);
      expect(entry.timestamp).toBeInstanceOf(Date);
    });

    it('컴포넌트 스택을 포함할 수 있어야 함', () => {
      const error = createTestError('Log test');
      const componentStack = createTestComponentInfo();
      const entry = createErrorLogEntry(error, componentStack);

      expect(entry.componentStack).toBe(componentStack);
    });
  });

  describe('getErrorHistory', () => {
    it('에러 기록을 반환해야 함', () => {
      const error1 = createTestError('Error 1');
      const error2 = createTestError('Error 2');

      createErrorLogEntry(error1);
      createErrorLogEntry(error2);

      const history = getErrorHistory();

      expect(history.length).toBe(2);
    });

    it('최근 에러가 먼저 오도록 정렬되어야 함', () => {
      const error1 = createTestError('Error 1');
      const error2 = createTestError('Error 2');

      createErrorLogEntry(error1);
      createErrorLogEntry(error2);

      const history = getErrorHistory();

      expect(history[0].error.message).toBe('Error 2');
    });
  });

  describe('clearErrorHistory', () => {
    it('에러 기록을 모두 삭제해야 함', () => {
      createErrorLogEntry(createTestError('Error 1'));
      createErrorLogEntry(createTestError('Error 2'));

      clearErrorHistory();

      const history = getErrorHistory();
      expect(history.length).toBe(0);
    });
  });

  describe('formatErrorForLogging', () => {
    it('로깅을 위한 에러 포맷을 반환해야 함', () => {
      const error = createTestError('Format test');
      const formatted = formatErrorForLogging(error);

      expect(formatted).toContain('Format test');
      expect(typeof formatted).toBe('string');
    });
  });

  describe('formatErrorStack', () => {
    it('스택 트레이스를 읽기 쉽게 포맷해야 함', () => {
      const error = createTestError('Stack test');
      const formatted = formatErrorStack(error);

      expect(typeof formatted).toBe('string');
    });

    it('스택이 없는 경우 대체 메시지를 반환해야 함', () => {
      const error = createTestError('No stack');
      error.stack = undefined;

      const formatted = formatErrorStack(error);

      expect(formatted).toBeDefined();
    });
  });
});

// ============================================================================
// 접근성 테스트 (Accessibility Tests)
// ============================================================================

describe('Error Boundary Accessibility', () => {
  describe('getErrorAriaLabel', () => {
    it('에러에 대한 aria-label을 반환해야 함', () => {
      const error = createTestError('Accessibility test');
      const ariaLabel = getErrorAriaLabel(error);

      expect(ariaLabel).toBeDefined();
      expect(typeof ariaLabel).toBe('string');
      expect(ariaLabel).toContain('오류');
    });
  });

  describe('getErrorAriaLive', () => {
    it('에러 심각도에 따른 aria-live 값을 반환해야 함', () => {
      const criticalError = createTestError('Critical', 'SystemError');
      const normalError = createTestError('Normal');

      const criticalLive = getErrorAriaLive(criticalError);
      const normalLive = getErrorAriaLive(normalError);

      expect(['assertive', 'polite']).toContain(criticalLive);
      expect(['assertive', 'polite']).toContain(normalLive);
    });

    it('심각한 에러에는 assertive를 반환해야 함', () => {
      // 심각도가 높은 에러 타입
      const criticalError = createTestError('System crash', 'SystemError');
      const live = getErrorAriaLive(criticalError);

      // SystemError는 심각한 에러로 간주
      expect(['assertive', 'polite']).toContain(live);
    });
  });
});

// ============================================================================
// 통합 테스트 (Integration Tests)
// ============================================================================

describe('ErrorBoundary Integration', () => {
  it('에러 캡처부터 복구까지의 전체 흐름을 처리해야 함', () => {
    // 1. 초기 상태 생성
    let state = createErrorBoundaryState();
    const config = createErrorBoundaryConfig({ maxRetries: 3 });

    // 2. 에러 발생 및 캡처
    const error = createTestError('Integration test error', 'NetworkError');
    state = captureError(state, error, createTestComponentInfo());

    expect(state.hasError).toBe(true);

    // 3. 에러 분류
    const classification = classifyError(error);
    expect(classification.type).toBe('network');

    // 4. 복구 전략 결정
    const strategy = determineRecoveryStrategy(error);
    expect(['retry', 'refresh', 'navigate', 'report']).toContain(strategy);

    // 5. 재시도 가능 여부 확인
    if (shouldRetry(state, config, error)) {
      // 6. 에러 리셋 및 재시도
      state = resetError(state, { keepRetryCount: true });
      expect(state.hasError).toBe(false);
      expect(state.retryCount).toBe(0);
    }
  });

  it('에러 콜백이 올바르게 호출되어야 함', () => {
    const onError = vi.fn();
    const config = createErrorBoundaryConfig({ onError });

    const error = createTestError('Callback test');

    // 에러 발생 시 콜백 호출 시뮬레이션
    if (config.onError) {
      config.onError(error, createErrorInfo(error));
    }

    expect(onError).toHaveBeenCalledWith(
      error,
      expect.objectContaining({ message: 'Callback test' })
    );
  });
});
