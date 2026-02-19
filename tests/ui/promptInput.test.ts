/**
 * 프롬프트 입력 컴포넌트 테스트
 *
 * 사용자가 프롬프트를 입력하고 제출할 수 있는 컴포넌트의 기능을 검증합니다.
 * - 기본 속성 및 설정 검증
 * - 입력 상태 관리 검증
 * - 로딩 및 비활성화 상태 검증
 * - 단축키 지원 검증
 * - 접근성 속성 검증
 */

import { describe, it, expect } from 'vitest';
import {
  createPromptInputConfig,
  createPromptInputState,
  updatePromptInputState,
  getCharacterCount,
  validatePromptInput,
  getSubmitShortcutLabel,
  getPromptInputAriaLabel,
  type PromptInputConfig,
  type PromptInputState,
  type PromptInputValidation,
} from '../../src/ui/promptInput';

describe('PromptInput', () => {
  describe('createPromptInputConfig', () => {
    it('should create default config', () => {
      const config = createPromptInputConfig();

      expect(config.placeholder).toBe('프롬프트를 입력하세요...');
      expect(config.minRows).toBe(3);
      expect(config.maxRows).toBe(10);
      expect(config.maxLength).toBe(10000);
      expect(config.showCharacterCount).toBe(true);
      expect(config.showSubmitHint).toBe(true);
    });

    it('should allow custom placeholder', () => {
      const config = createPromptInputConfig({
        placeholder: '여기에 입력...',
      });

      expect(config.placeholder).toBe('여기에 입력...');
    });

    it('should allow custom rows configuration', () => {
      const config = createPromptInputConfig({
        minRows: 5,
        maxRows: 15,
      });

      expect(config.minRows).toBe(5);
      expect(config.maxRows).toBe(15);
    });

    it('should allow custom maxLength', () => {
      const config = createPromptInputConfig({
        maxLength: 5000,
      });

      expect(config.maxLength).toBe(5000);
    });

    it('should allow hiding character count', () => {
      const config = createPromptInputConfig({
        showCharacterCount: false,
      });

      expect(config.showCharacterCount).toBe(false);
    });

    it('should allow hiding submit hint', () => {
      const config = createPromptInputConfig({
        showSubmitHint: false,
      });

      expect(config.showSubmitHint).toBe(false);
    });
  });

  describe('createPromptInputState', () => {
    it('should create initial state with empty value', () => {
      const state = createPromptInputState();

      expect(state.value).toBe('');
      expect(state.isFocused).toBe(false);
      expect(state.isDisabled).toBe(false);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeUndefined();
    });

    it('should create state with initial value', () => {
      const state = createPromptInputState({
        initialValue: '안녕하세요',
      });

      expect(state.value).toBe('안녕하세요');
    });

    it('should create state with disabled flag', () => {
      const state = createPromptInputState({
        isDisabled: true,
      });

      expect(state.isDisabled).toBe(true);
    });

    it('should create state with loading flag', () => {
      const state = createPromptInputState({
        isLoading: true,
      });

      expect(state.isLoading).toBe(true);
    });
  });

  describe('updatePromptInputState', () => {
    it('should update value', () => {
      const state = createPromptInputState();
      const newState = updatePromptInputState(state, { value: '새로운 값' });

      expect(newState.value).toBe('새로운 값');
      // 원본 상태는 변경되지 않음
      expect(state.value).toBe('');
    });

    it('should update focus state', () => {
      const state = createPromptInputState();
      const newState = updatePromptInputState(state, { isFocused: true });

      expect(newState.isFocused).toBe(true);
    });

    it('should update loading state', () => {
      const state = createPromptInputState();
      const newState = updatePromptInputState(state, { isLoading: true });

      expect(newState.isLoading).toBe(true);
    });

    it('should update error state', () => {
      const state = createPromptInputState();
      const newState = updatePromptInputState(state, {
        error: '입력 오류가 발생했습니다',
      });

      expect(newState.error).toBe('입력 오류가 발생했습니다');
    });

    it('should clear error when value changes', () => {
      const state = createPromptInputState();
      const errorState = updatePromptInputState(state, {
        error: '오류',
      });
      const clearedState = updatePromptInputState(errorState, {
        value: '새 입력',
        clearErrorOnChange: true,
      });

      expect(clearedState.value).toBe('새 입력');
      expect(clearedState.error).toBeUndefined();
    });
  });

  describe('getCharacterCount', () => {
    it('should return character count info', () => {
      const config = createPromptInputConfig({ maxLength: 100 });
      const countInfo = getCharacterCount('Hello', config);

      expect(countInfo.current).toBe(5);
      expect(countInfo.max).toBe(100);
      expect(countInfo.remaining).toBe(95);
      expect(countInfo.isNearLimit).toBe(false);
      expect(countInfo.isAtLimit).toBe(false);
    });

    it('should detect near limit (90% or more)', () => {
      const config = createPromptInputConfig({ maxLength: 100 });
      const countInfo = getCharacterCount('a'.repeat(91), config);

      expect(countInfo.isNearLimit).toBe(true);
      expect(countInfo.isAtLimit).toBe(false);
    });

    it('should detect at limit', () => {
      const config = createPromptInputConfig({ maxLength: 100 });
      const countInfo = getCharacterCount('a'.repeat(100), config);

      expect(countInfo.isAtLimit).toBe(true);
    });

    it('should handle Korean characters correctly', () => {
      const config = createPromptInputConfig({ maxLength: 100 });
      const countInfo = getCharacterCount('안녕하세요', config);

      expect(countInfo.current).toBe(5);
    });
  });

  describe('validatePromptInput', () => {
    it('should validate empty input', () => {
      const config = createPromptInputConfig();
      const validation = validatePromptInput('', config);

      expect(validation.isValid).toBe(false);
      expect(validation.isEmpty).toBe(true);
      expect(validation.errorMessage).toBe('프롬프트를 입력해주세요.');
    });

    it('should validate whitespace-only input', () => {
      const config = createPromptInputConfig();
      const validation = validatePromptInput('   \n\t  ', config);

      expect(validation.isValid).toBe(false);
      expect(validation.isEmpty).toBe(true);
    });

    it('should validate input exceeding max length', () => {
      const config = createPromptInputConfig({ maxLength: 10 });
      const validation = validatePromptInput('12345678901', config);

      expect(validation.isValid).toBe(false);
      expect(validation.isTooLong).toBe(true);
      expect(validation.errorMessage).toContain('10자');
    });

    it('should validate valid input', () => {
      const config = createPromptInputConfig();
      const validation = validatePromptInput('유효한 프롬프트', config);

      expect(validation.isValid).toBe(true);
      expect(validation.isEmpty).toBe(false);
      expect(validation.isTooLong).toBe(false);
      expect(validation.errorMessage).toBeUndefined();
    });

    it('should validate minimum length if specified', () => {
      const config = createPromptInputConfig({ minLength: 10 });
      const validation = validatePromptInput('짧음', config);

      expect(validation.isValid).toBe(false);
      expect(validation.isTooShort).toBe(true);
      expect(validation.errorMessage).toContain('10자');
    });
  });

  describe('getSubmitShortcutLabel', () => {
    it('should return Mac shortcut for Mac platform', () => {
      const label = getSubmitShortcutLabel('mac');

      expect(label).toBe('⌘ + Enter');
    });

    it('should return Windows/Linux shortcut for other platforms', () => {
      const label = getSubmitShortcutLabel('windows');

      expect(label).toBe('Ctrl + Enter');
    });

    it('should default to Ctrl + Enter for unknown platform', () => {
      const label = getSubmitShortcutLabel('other');

      expect(label).toBe('Ctrl + Enter');
    });
  });

  describe('getPromptInputAriaLabel', () => {
    it('should return basic aria label', () => {
      const state = createPromptInputState();
      const label = getPromptInputAriaLabel(state);

      expect(label).toContain('프롬프트 입력');
    });

    it('should include loading state in aria label', () => {
      const state = createPromptInputState({ isLoading: true });
      const label = getPromptInputAriaLabel(state);

      expect(label).toContain('처리 중');
    });

    it('should include disabled state in aria label', () => {
      const state = createPromptInputState({ isDisabled: true });
      const label = getPromptInputAriaLabel(state);

      expect(label).toContain('비활성화');
    });

    it('should include error in aria label', () => {
      const state = createPromptInputState();
      const errorState = updatePromptInputState(state, {
        error: '입력 오류',
      });
      const label = getPromptInputAriaLabel(errorState);

      expect(label).toContain('오류');
    });
  });

  describe('PromptInputConfig Type', () => {
    it('should allow all optional properties', () => {
      const config: PromptInputConfig = createPromptInputConfig({
        placeholder: '테스트',
        minRows: 2,
        maxRows: 20,
        maxLength: 5000,
        minLength: 5,
        showCharacterCount: false,
        showSubmitHint: false,
        autoFocus: true,
        id: 'custom-prompt-input',
        name: 'prompt',
      });

      expect(config.placeholder).toBe('테스트');
      expect(config.autoFocus).toBe(true);
      expect(config.id).toBe('custom-prompt-input');
      expect(config.name).toBe('prompt');
    });
  });

  describe('PromptInputState Type', () => {
    it('should have all required properties', () => {
      const state: PromptInputState = {
        value: 'test',
        isFocused: false,
        isDisabled: false,
        isLoading: false,
      };

      expect(state.value).toBe('test');
      expect(state.error).toBeUndefined();
    });
  });

  describe('PromptInputValidation Type', () => {
    it('should have all validation properties', () => {
      const validation: PromptInputValidation = {
        isValid: false,
        isEmpty: true,
        isTooLong: false,
        isTooShort: false,
        errorMessage: '프롬프트를 입력해주세요.',
      };

      expect(validation.isValid).toBe(false);
      expect(validation.errorMessage).toBeDefined();
    });
  });
});

describe('Accessibility', () => {
  describe('Keyboard Support', () => {
    it('should define submit shortcut hint', () => {
      const label = getSubmitShortcutLabel('mac');
      expect(label).toBeTruthy();
    });
  });

  describe('Screen Reader Support', () => {
    it('should generate descriptive aria labels', () => {
      const state = createPromptInputState();
      const label = getPromptInputAriaLabel(state);

      // aria-label은 스크린 리더가 읽을 수 있도록 설명적이어야 함
      expect(label.length).toBeGreaterThan(0);
    });
  });
});
