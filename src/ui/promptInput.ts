/**
 * 프롬프트 입력 컴포넌트
 *
 * 사용자가 LLM에 보낼 프롬프트를 입력하는 컴포넌트입니다.
 * 멀티라인 텍스트 영역, 문자 수 표시, 단축키 안내 등의 기능을 제공합니다.
 *
 * @see specs/05-ui-ux.md
 */

// ============================================================================
// 타입 정의 (Type Definitions)
// ============================================================================

/**
 * 프롬프트 입력 컴포넌트 설정
 */
export interface PromptInputConfig {
  /** 플레이스홀더 텍스트 */
  placeholder: string;

  /** 최소 행 수 */
  minRows: number;

  /** 최대 행 수 */
  maxRows: number;

  /** 최대 글자 수 */
  maxLength: number;

  /** 최소 글자 수 (선택) */
  minLength?: number;

  /** 글자 수 표시 여부 */
  showCharacterCount: boolean;

  /** 제출 단축키 힌트 표시 여부 */
  showSubmitHint: boolean;

  /** 자동 포커스 여부 */
  autoFocus?: boolean;

  /** 입력 필드 ID */
  id?: string;

  /** 입력 필드 이름 */
  name?: string;
}

/**
 * 프롬프트 입력 컴포넌트 설정 옵션
 */
export interface PromptInputConfigOptions {
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  maxLength?: number;
  minLength?: number;
  showCharacterCount?: boolean;
  showSubmitHint?: boolean;
  autoFocus?: boolean;
  id?: string;
  name?: string;
}

/**
 * 프롬프트 입력 컴포넌트 상태
 */
export interface PromptInputState {
  /** 현재 입력값 */
  value: string;

  /** 포커스 상태 */
  isFocused: boolean;

  /** 비활성화 상태 */
  isDisabled: boolean;

  /** 로딩 상태 (응답 대기 중) */
  isLoading: boolean;

  /** 에러 메시지 */
  error?: string;
}

/**
 * 프롬프트 입력 상태 초기화 옵션
 */
export interface PromptInputStateOptions {
  initialValue?: string;
  isDisabled?: boolean;
  isLoading?: boolean;
}

/**
 * 프롬프트 입력 상태 업데이트 옵션
 */
export interface PromptInputStateUpdate {
  value?: string;
  isFocused?: boolean;
  isDisabled?: boolean;
  isLoading?: boolean;
  error?: string;
  clearErrorOnChange?: boolean;
}

/**
 * 글자 수 정보
 */
export interface CharacterCountInfo {
  /** 현재 글자 수 */
  current: number;

  /** 최대 글자 수 */
  max: number;

  /** 남은 글자 수 */
  remaining: number;

  /** 제한에 근접했는지 여부 (90% 이상) */
  isNearLimit: boolean;

  /** 제한에 도달했는지 여부 */
  isAtLimit: boolean;
}

/**
 * 프롬프트 입력 유효성 검사 결과
 */
export interface PromptInputValidation {
  /** 유효 여부 */
  isValid: boolean;

  /** 빈 입력 여부 */
  isEmpty: boolean;

  /** 최대 글자 수 초과 여부 */
  isTooLong: boolean;

  /** 최소 글자 수 미달 여부 */
  isTooShort: boolean;

  /** 에러 메시지 */
  errorMessage?: string;
}

// ============================================================================
// 설정 생성 함수 (Config Factory)
// ============================================================================

/**
 * 프롬프트 입력 컴포넌트 기본 설정값
 */
const DEFAULT_PROMPT_INPUT_CONFIG: PromptInputConfig = {
  placeholder: '프롬프트를 입력하세요...',
  minRows: 3,
  maxRows: 10,
  maxLength: 10000,
  showCharacterCount: true,
  showSubmitHint: true,
};

/**
 * 프롬프트 입력 컴포넌트 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 완성된 설정 객체
 */
export function createPromptInputConfig(
  options: PromptInputConfigOptions = {}
): PromptInputConfig {
  return {
    placeholder: options.placeholder ?? DEFAULT_PROMPT_INPUT_CONFIG.placeholder,
    minRows: options.minRows ?? DEFAULT_PROMPT_INPUT_CONFIG.minRows,
    maxRows: options.maxRows ?? DEFAULT_PROMPT_INPUT_CONFIG.maxRows,
    maxLength: options.maxLength ?? DEFAULT_PROMPT_INPUT_CONFIG.maxLength,
    minLength: options.minLength,
    showCharacterCount:
      options.showCharacterCount ?? DEFAULT_PROMPT_INPUT_CONFIG.showCharacterCount,
    showSubmitHint:
      options.showSubmitHint ?? DEFAULT_PROMPT_INPUT_CONFIG.showSubmitHint,
    autoFocus: options.autoFocus,
    id: options.id,
    name: options.name,
  };
}

// ============================================================================
// 상태 관리 함수 (State Management)
// ============================================================================

/**
 * 프롬프트 입력 컴포넌트 초기 상태 생성
 *
 * @param options - 상태 초기화 옵션
 * @returns 초기 상태 객체
 */
export function createPromptInputState(
  options: PromptInputStateOptions = {}
): PromptInputState {
  return {
    value: options.initialValue ?? '',
    isFocused: false,
    isDisabled: options.isDisabled ?? false,
    isLoading: options.isLoading ?? false,
  };
}

/**
 * 프롬프트 입력 컴포넌트 상태 업데이트
 *
 * 불변성을 유지하면서 상태를 업데이트합니다.
 *
 * @param state - 현재 상태
 * @param update - 업데이트할 속성
 * @returns 새로운 상태 객체
 */
export function updatePromptInputState(
  state: PromptInputState,
  update: PromptInputStateUpdate
): PromptInputState {
  const newState: PromptInputState = {
    ...state,
  };

  if (update.value !== undefined) {
    newState.value = update.value;
  }

  if (update.isFocused !== undefined) {
    newState.isFocused = update.isFocused;
  }

  if (update.isDisabled !== undefined) {
    newState.isDisabled = update.isDisabled;
  }

  if (update.isLoading !== undefined) {
    newState.isLoading = update.isLoading;
  }

  if (update.error !== undefined) {
    newState.error = update.error;
  }

  // 값 변경 시 에러 클리어 옵션
  if (update.clearErrorOnChange && update.value !== undefined) {
    newState.error = undefined;
  }

  return newState;
}

// ============================================================================
// 글자 수 관련 함수 (Character Count)
// ============================================================================

/**
 * 글자 수 정보 계산
 *
 * 현재 입력된 글자 수와 제한에 대한 정보를 반환합니다.
 *
 * @param value - 현재 입력값
 * @param config - 설정 객체
 * @returns 글자 수 정보
 */
export function getCharacterCount(
  value: string,
  config: PromptInputConfig
): CharacterCountInfo {
  const current = value.length;
  const max = config.maxLength;
  const remaining = max - current;

  // 90% 이상 사용 시 경고 표시
  const nearLimitThreshold = max * 0.9;
  const isNearLimit = current >= nearLimitThreshold;
  const isAtLimit = current >= max;

  return {
    current,
    max,
    remaining,
    isNearLimit,
    isAtLimit,
  };
}

// ============================================================================
// 유효성 검사 함수 (Validation)
// ============================================================================

/**
 * 프롬프트 입력 유효성 검사
 *
 * 입력값의 유효성을 검사하고 에러 메시지를 반환합니다.
 *
 * @param value - 검사할 입력값
 * @param config - 설정 객체
 * @returns 유효성 검사 결과
 */
export function validatePromptInput(
  value: string,
  config: PromptInputConfig
): PromptInputValidation {
  const trimmedValue = value.trim();
  const isEmpty = trimmedValue.length === 0;
  const isTooLong = value.length > config.maxLength;
  const isTooShort =
    config.minLength !== undefined && trimmedValue.length < config.minLength;

  let errorMessage: string | undefined;
  let isValid = true;

  if (isEmpty) {
    isValid = false;
    errorMessage = '프롬프트를 입력해주세요.';
  } else if (isTooLong) {
    isValid = false;
    errorMessage = `프롬프트는 ${config.maxLength.toLocaleString()}자 이내로 입력해주세요.`;
  } else if (isTooShort) {
    isValid = false;
    errorMessage = `프롬프트는 최소 ${config.minLength!.toLocaleString()}자 이상 입력해주세요.`;
  }

  return {
    isValid,
    isEmpty,
    isTooLong,
    isTooShort,
    errorMessage,
  };
}

// ============================================================================
// 단축키 관련 함수 (Keyboard Shortcuts)
// ============================================================================

/**
 * 플랫폼 타입
 */
export type PlatformType = 'mac' | 'windows' | 'linux' | 'other';

/**
 * 제출 단축키 레이블 반환
 *
 * 플랫폼에 따라 적절한 단축키 표시를 반환합니다.
 *
 * @param platform - 플랫폼 타입
 * @returns 단축키 레이블
 */
export function getSubmitShortcutLabel(platform: PlatformType | string): string {
  if (platform === 'mac') {
    return '⌘ + Enter';
  }
  return 'Ctrl + Enter';
}

/**
 * 현재 플랫폼 감지 (브라우저 환경용)
 *
 * @returns 플랫폼 타입
 */
export function detectPlatform(): PlatformType {
  // Node.js 환경에서는 기본값 반환
  if (typeof navigator === 'undefined') {
    return 'other';
  }

  const userAgent = navigator.userAgent.toLowerCase();

  if (userAgent.includes('mac')) {
    return 'mac';
  }
  if (userAgent.includes('win')) {
    return 'windows';
  }
  if (userAgent.includes('linux')) {
    return 'linux';
  }

  return 'other';
}

// ============================================================================
// 접근성 관련 함수 (Accessibility)
// ============================================================================

/**
 * 프롬프트 입력 aria-label 생성
 *
 * 스크린 리더를 위한 설명적인 레이블을 생성합니다.
 *
 * @param state - 현재 상태
 * @returns aria-label 문자열
 */
export function getPromptInputAriaLabel(state: PromptInputState): string {
  const parts: string[] = ['프롬프트 입력'];

  if (state.isLoading) {
    parts.push('처리 중');
  }

  if (state.isDisabled) {
    parts.push('비활성화됨');
  }

  if (state.error) {
    parts.push(`오류: ${state.error}`);
  }

  return parts.join(', ');
}

/**
 * 프롬프트 입력 aria-describedby 생성
 *
 * 입력 필드를 설명하는 요소들의 ID 목록을 반환합니다.
 *
 * @param config - 설정 객체
 * @param hasError - 에러 존재 여부
 * @returns aria-describedby 문자열
 */
export function getPromptInputAriaDescribedBy(
  config: PromptInputConfig,
  hasError: boolean
): string {
  const ids: string[] = [];

  const baseId = config.id ?? 'prompt-input';

  if (config.showCharacterCount) {
    ids.push(`${baseId}-char-count`);
  }

  if (config.showSubmitHint) {
    ids.push(`${baseId}-submit-hint`);
  }

  if (hasError) {
    ids.push(`${baseId}-error`);
  }

  return ids.join(' ');
}

// ============================================================================
// 스타일 관련 함수 (Styling)
// ============================================================================

/**
 * 프롬프트 입력 상태에 따른 스타일 클래스 목록
 */
export interface PromptInputStyleClasses {
  container: string[];
  textarea: string[];
  characterCount: string[];
  submitHint: string[];
  error: string[];
}

/**
 * 상태에 따른 스타일 클래스 생성
 *
 * @param state - 현재 상태
 * @param characterInfo - 글자 수 정보
 * @returns 스타일 클래스 객체
 */
export function getPromptInputStyleClasses(
  state: PromptInputState,
  characterInfo: CharacterCountInfo
): PromptInputStyleClasses {
  const container: string[] = ['prompt-input-container'];
  const textarea: string[] = ['prompt-input-textarea'];
  const characterCount: string[] = ['prompt-input-char-count'];
  const submitHint: string[] = ['prompt-input-submit-hint'];
  const error: string[] = ['prompt-input-error'];

  // 포커스 상태
  if (state.isFocused) {
    container.push('prompt-input-container--focused');
    textarea.push('prompt-input-textarea--focused');
  }

  // 비활성화 상태
  if (state.isDisabled) {
    container.push('prompt-input-container--disabled');
    textarea.push('prompt-input-textarea--disabled');
  }

  // 로딩 상태
  if (state.isLoading) {
    container.push('prompt-input-container--loading');
    textarea.push('prompt-input-textarea--loading');
  }

  // 에러 상태
  if (state.error) {
    container.push('prompt-input-container--error');
    textarea.push('prompt-input-textarea--error');
    error.push('prompt-input-error--visible');
  }

  // 글자 수 경고
  if (characterInfo.isAtLimit) {
    characterCount.push('prompt-input-char-count--limit');
  } else if (characterInfo.isNearLimit) {
    characterCount.push('prompt-input-char-count--warning');
  }

  return {
    container,
    textarea,
    characterCount,
    submitHint,
    error,
  };
}

// ============================================================================
// 이벤트 핸들러 타입 (Event Handler Types)
// ============================================================================

/**
 * 프롬프트 입력 이벤트 핸들러
 */
export interface PromptInputEventHandlers {
  /** 값 변경 핸들러 */
  onChange: (value: string) => void;

  /** 제출 핸들러 */
  onSubmit: () => void;

  /** 포커스 핸들러 */
  onFocus?: () => void;

  /** 블러 핸들러 */
  onBlur?: () => void;

  /** 키다운 핸들러 (단축키 처리용) */
  onKeyDown?: (event: KeyboardEvent) => void;
}

/**
 * 키보드 이벤트에서 제출 단축키 감지
 *
 * @param event - 키보드 이벤트
 * @returns 제출 단축키 여부
 */
export function isSubmitShortcut(event: KeyboardEvent): boolean {
  return (event.metaKey || event.ctrlKey) && event.key === 'Enter';
}

// ============================================================================
// 렌더링 헬퍼 함수 (Rendering Helpers)
// ============================================================================

/**
 * 글자 수 표시 텍스트 생성
 *
 * @param characterInfo - 글자 수 정보
 * @returns 표시용 텍스트
 */
export function formatCharacterCount(characterInfo: CharacterCountInfo): string {
  return `${characterInfo.current.toLocaleString()} / ${characterInfo.max.toLocaleString()}`;
}

/**
 * 텍스트 영역 높이 계산
 *
 * 내용에 따라 자동으로 높이를 조절합니다.
 *
 * @param value - 현재 입력값
 * @param config - 설정 객체
 * @param lineHeight - 줄 높이 (px)
 * @returns 계산된 높이 (px)
 */
export function calculateTextareaHeight(
  value: string,
  config: PromptInputConfig,
  lineHeight: number = 24
): number {
  const lines = value.split('\n').length;
  const calculatedRows = Math.max(config.minRows, Math.min(lines, config.maxRows));

  // 패딩 고려
  const paddingTop = 12;
  const paddingBottom = 12;

  return calculatedRows * lineHeight + paddingTop + paddingBottom;
}
