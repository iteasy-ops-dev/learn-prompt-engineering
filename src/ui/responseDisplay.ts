/**
 * 응답 표시 컴포넌트
 *
 * LLM 응답을 사용자에게 표시하는 컴포넌트입니다.
 * 마크다운 렌더링, 코드 블록 하이라이팅, 복사 버튼,
 * 스트리밍 시 타이핑 효과 등의 기능을 제공합니다.
 *
 * @see specs/05-ui-ux.md
 */

// ============================================================================
// 타입 정의 (Type Definitions)
// ============================================================================

/**
 * 응답 표시 컴포넌트 설정
 */
export interface ResponseDisplayConfig {
  /** 메타데이터 표시 여부 (모델명, 소요시간 등) */
  showMetadata: boolean;

  /** 복사 버튼 표시 여부 */
  showCopyButton: boolean;

  /** 마크다운 렌더링 활성화 */
  enableMarkdown: boolean;

  /** 코드 블록 하이라이팅 활성화 */
  enableCodeHighlight: boolean;

  /** 스트리밍 시 글자 출력 딜레이 (ms) */
  streamingDelay: number;

  /** 컴포넌트 ID */
  id?: string;

  /** 최대 높이 (스크롤 활성화) */
  maxHeight?: string;

  /** 빈 상태 메시지 */
  emptyStateMessage?: string;
}

/**
 * 응답 표시 컴포넌트 설정 옵션
 */
export interface ResponseDisplayConfigOptions {
  showMetadata?: boolean;
  showCopyButton?: boolean;
  enableMarkdown?: boolean;
  enableCodeHighlight?: boolean;
  streamingDelay?: number;
  id?: string;
  maxHeight?: string;
  emptyStateMessage?: string;
}

/**
 * 응답 표시 컴포넌트 상태
 */
export interface ResponseDisplayState {
  /** 응답 내용 */
  content: string;

  /** 스트리밍 중 여부 */
  isStreaming: boolean;

  /** 로딩 중 여부 (응답 대기) */
  isLoading: boolean;

  /** 에러 메시지 */
  error?: string;

  /** 사용된 모델명 */
  model?: string;

  /** 응답 생성 소요 시간 (ms) */
  duration?: number;

  /** 생성된 토큰 수 */
  tokenCount?: number;
}

/**
 * 응답 표시 상태 초기화 옵션
 */
export interface ResponseDisplayStateOptions {
  content?: string;
  isStreaming?: boolean;
  isLoading?: boolean;
  model?: string;
  duration?: number;
}

/**
 * 응답 표시 상태 업데이트 옵션
 */
export interface ResponseDisplayStateUpdate {
  content?: string;
  appendContent?: string;
  isStreaming?: boolean;
  isLoading?: boolean;
  error?: string;
  model?: string;
  duration?: number;
  tokenCount?: number;
  clearErrorOnContent?: boolean;
}

/**
 * 응답 메타데이터
 */
export interface ResponseMetadata {
  /** 사용된 모델명 */
  model?: string;

  /** 응답 생성 소요 시간 (ms) */
  duration?: number;

  /** 토큰 수 (추정) */
  tokenCount?: number;
}

/**
 * 코드 블록 정보
 */
export interface CodeBlock {
  /** 프로그래밍 언어 */
  language: string;

  /** 코드 내용 */
  code: string;

  /** 시작 라인 */
  startLine: number;

  /** 종료 라인 */
  endLine: number;
}

/**
 * 빈 상태 메시지
 */
export interface EmptyStateMessage {
  /** 제목 */
  title: string;

  /** 설명 */
  description: string;
}

// ============================================================================
// 설정 생성 함수 (Config Factory)
// ============================================================================

/**
 * 응답 표시 컴포넌트 기본 설정값
 */
const DEFAULT_RESPONSE_DISPLAY_CONFIG: ResponseDisplayConfig = {
  showMetadata: true,
  showCopyButton: true,
  enableMarkdown: true,
  enableCodeHighlight: true,
  streamingDelay: 30,
};

/**
 * 응답 표시 컴포넌트 설정 생성
 *
 * @param options - 설정 옵션
 * @returns 완성된 설정 객체
 */
export function createResponseDisplayConfig(
  options: ResponseDisplayConfigOptions = {}
): ResponseDisplayConfig {
  return {
    showMetadata: options.showMetadata ?? DEFAULT_RESPONSE_DISPLAY_CONFIG.showMetadata,
    showCopyButton: options.showCopyButton ?? DEFAULT_RESPONSE_DISPLAY_CONFIG.showCopyButton,
    enableMarkdown: options.enableMarkdown ?? DEFAULT_RESPONSE_DISPLAY_CONFIG.enableMarkdown,
    enableCodeHighlight:
      options.enableCodeHighlight ?? DEFAULT_RESPONSE_DISPLAY_CONFIG.enableCodeHighlight,
    streamingDelay: options.streamingDelay ?? DEFAULT_RESPONSE_DISPLAY_CONFIG.streamingDelay,
    id: options.id,
    maxHeight: options.maxHeight,
    emptyStateMessage: options.emptyStateMessage,
  };
}

// ============================================================================
// 상태 관리 함수 (State Management)
// ============================================================================

/**
 * 응답 표시 컴포넌트 초기 상태 생성
 *
 * @param options - 상태 초기화 옵션
 * @returns 초기 상태 객체
 */
export function createResponseDisplayState(
  options: ResponseDisplayStateOptions = {}
): ResponseDisplayState {
  return {
    content: options.content ?? '',
    isStreaming: options.isStreaming ?? false,
    isLoading: options.isLoading ?? false,
    model: options.model,
    duration: options.duration,
  };
}

/**
 * 응답 표시 컴포넌트 상태 업데이트
 *
 * 불변성을 유지하면서 상태를 업데이트합니다.
 *
 * @param state - 현재 상태
 * @param update - 업데이트할 속성
 * @returns 새로운 상태 객체
 */
export function updateResponseDisplayState(
  state: ResponseDisplayState,
  update: ResponseDisplayStateUpdate
): ResponseDisplayState {
  const newState: ResponseDisplayState = {
    ...state,
  };

  // 내용 업데이트 (덮어쓰기)
  if (update.content !== undefined) {
    newState.content = update.content;
  }

  // 내용 추가 (스트리밍용)
  if (update.appendContent !== undefined) {
    newState.content = state.content + update.appendContent;
  }

  if (update.isStreaming !== undefined) {
    newState.isStreaming = update.isStreaming;
  }

  if (update.isLoading !== undefined) {
    newState.isLoading = update.isLoading;
  }

  if (update.error !== undefined) {
    newState.error = update.error;
  }

  if (update.model !== undefined) {
    newState.model = update.model;
  }

  if (update.duration !== undefined) {
    newState.duration = update.duration;
  }

  if (update.tokenCount !== undefined) {
    newState.tokenCount = update.tokenCount;
  }

  // 내용 변경 시 에러 클리어 옵션
  if (update.clearErrorOnContent && (update.content !== undefined || update.appendContent !== undefined)) {
    newState.error = undefined;
  }

  return newState;
}

// ============================================================================
// 메타데이터 관련 함수 (Metadata)
// ============================================================================

/**
 * 응답 메타데이터 추출
 *
 * 상태에서 메타데이터 정보를 추출하고 토큰 수를 추정합니다.
 *
 * @param state - 현재 상태
 * @returns 메타데이터 객체
 */
export function getResponseMetadata(state: ResponseDisplayState): ResponseMetadata {
  // 토큰 수 추정 (간단한 방식: 단어 수 기반)
  let tokenCount: number | undefined;

  if (state.tokenCount !== undefined) {
    tokenCount = state.tokenCount;
  } else if (state.content.length > 0) {
    // 대략적인 토큰 수 추정
    // 영어: 약 4글자당 1토큰, 한글: 약 2글자당 1토큰
    // 간단히 공백 기준 단어 수 * 1.3으로 추정
    const words = state.content.split(/\s+/).filter(Boolean);
    tokenCount = Math.ceil(words.length * 1.3);
  } else {
    tokenCount = 0;
  }

  return {
    model: state.model,
    duration: state.duration,
    tokenCount,
  };
}

/**
 * 소요 시간 포맷팅
 *
 * 밀리초를 사람이 읽기 쉬운 형태로 변환합니다.
 *
 * @param duration - 소요 시간 (ms)
 * @returns 포맷된 문자열
 */
export function formatDuration(duration: number | undefined): string {
  if (duration === undefined) {
    return '-';
  }

  const seconds = duration / 1000;
  return `${seconds.toFixed(1)}초`;
}

// ============================================================================
// 마크다운/코드 블록 관련 함수 (Markdown/Code)
// ============================================================================

/**
 * 마크다운에서 코드 블록 추출
 *
 * 마크다운 텍스트에서 코드 블록을 추출합니다.
 *
 * @param content - 마크다운 내용
 * @returns 코드 블록 배열
 */
export function extractCodeBlocks(content: string): CodeBlock[] {
  if (!content) {
    return [];
  }

  const codeBlocks: CodeBlock[] = [];
  const codeBlockRegex = /```(\w*)\n?([\s\S]*?)```/g;

  let match: RegExpExecArray | null;
  const lines = content.split('\n');
  let currentLine = 0;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    const fullMatch = match[0];
    const language = match[1] || '';
    const code = match[2].trim();

    // 시작 라인 계산
    const contentBeforeMatch = content.substring(0, match.index);
    const startLine = contentBeforeMatch.split('\n').length - 1;

    // 종료 라인 계산
    const endLine = startLine + fullMatch.split('\n').length - 1;

    codeBlocks.push({
      language,
      code,
      startLine,
      endLine,
    });
  }

  return codeBlocks;
}

// ============================================================================
// 접근성 관련 함수 (Accessibility)
// ============================================================================

/**
 * 응답 표시 aria-label 생성
 *
 * 스크린 리더를 위한 설명적인 레이블을 생성합니다.
 *
 * @param state - 현재 상태
 * @returns aria-label 문자열
 */
export function getResponseDisplayAriaLabel(state: ResponseDisplayState): string {
  const parts: string[] = ['AI 응답'];

  if (state.isLoading) {
    parts.push('로딩 중');
  } else if (state.isStreaming) {
    parts.push('응답 생성 중');
  }

  if (state.model) {
    parts.push(`모델: ${state.model}`);
  }

  if (state.error) {
    parts.push(`오류: ${state.error}`);
  }

  return parts.join(', ');
}

/**
 * 응답 표시 aria-describedby 생성
 *
 * 응답 표시를 설명하는 요소들의 ID 목록을 반환합니다.
 *
 * @param config - 설정 객체
 * @param hasError - 에러 존재 여부
 * @returns aria-describedby 문자열
 */
export function getResponseDisplayAriaDescribedBy(
  config: ResponseDisplayConfig,
  hasError: boolean
): string {
  const ids: string[] = [];
  const baseId = config.id ?? 'response-display';

  if (config.showMetadata) {
    ids.push(`${baseId}-metadata`);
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
 * 응답 표시 상태에 따른 스타일 클래스 목록
 */
export interface ResponseDisplayStyleClasses {
  container: string[];
  content: string[];
  metadata: string[];
  copyButton: string[];
  codeBlock: string[];
  error: string[];
}

/**
 * 상태에 따른 스타일 클래스 생성
 *
 * @param state - 현재 상태
 * @returns 스타일 클래스 객체
 */
export function getResponseDisplayStyleClasses(
  state: ResponseDisplayState
): ResponseDisplayStyleClasses {
  const container: string[] = ['response-display-container'];
  const content: string[] = ['response-display-content'];
  const metadata: string[] = ['response-display-metadata'];
  const copyButton: string[] = ['response-display-copy-button'];
  const codeBlock: string[] = ['response-display-code-block'];
  const error: string[] = ['response-display-error'];

  // 스트리밍 상태
  if (state.isStreaming) {
    container.push('response-display-container--streaming');
    content.push('response-display-content--streaming');
  }

  // 로딩 상태
  if (state.isLoading) {
    container.push('response-display-container--loading');
  }

  // 에러 상태
  if (state.error) {
    container.push('response-display-container--error');
    error.push('response-display-error--visible');
  }

  // 빈 상태
  if (!state.content && !state.isLoading && !state.isStreaming) {
    container.push('response-display-container--empty');
  }

  return {
    container,
    content,
    metadata,
    copyButton,
    codeBlock,
    error,
  };
}

// ============================================================================
// 빈 상태 메시지 (Empty State)
// ============================================================================

/**
 * 빈 상태 메시지 생성
 *
 * @param type - 메시지 타입 ('default' | 'loading' | 'error')
 * @param customMessage - 커스텀 메시지 (에러용)
 * @returns 빈 상태 메시지 객체
 */
export function getEmptyStateMessage(
  type: 'default' | 'loading' | 'error' = 'default',
  customMessage?: string
): EmptyStateMessage {
  switch (type) {
    case 'loading':
      return {
        title: '응답 대기 중...',
        description: 'AI가 응답을 생성하고 있습니다. 잠시만 기다려주세요.',
      };
    case 'error':
      return {
        title: '오류가 발생했습니다',
        description: customMessage ?? '응답을 생성하는 중 문제가 발생했습니다. 다시 시도해주세요.',
      };
    default:
      return {
        title: '응답이 여기에 표시됩니다',
        description: '프롬프트를 입력하고 전송하면 AI의 응답이 이 영역에 나타납니다.',
      };
  }
}

// ============================================================================
// 복사 기능 관련 함수 (Copy)
// ============================================================================

/**
 * 복사 결과 타입
 */
export interface CopyResult {
  success: boolean;
  message: string;
}

/**
 * 텍스트를 클립보드에 복사
 *
 * @param text - 복사할 텍스트
 * @returns 복사 결과
 */
export async function copyToClipboard(text: string): Promise<CopyResult> {
  try {
    // 브라우저 환경에서만 동작
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return {
        success: true,
        message: '클립보드에 복사되었습니다.',
      };
    }

    // fallback: 클립보드 API 미지원 환경
    return {
      success: false,
      message: '클립보드 복사가 지원되지 않는 환경입니다.',
    };
  } catch (error) {
    return {
      success: false,
      message: '복사 중 오류가 발생했습니다.',
    };
  }
}

// ============================================================================
// 이벤트 핸들러 타입 (Event Handler Types)
// ============================================================================

/**
 * 응답 표시 이벤트 핸들러
 */
export interface ResponseDisplayEventHandlers {
  /** 복사 버튼 클릭 핸들러 */
  onCopy?: (content: string) => void;

  /** 코드 블록 복사 핸들러 */
  onCopyCode?: (code: string, language: string) => void;

  /** 재시도 핸들러 (에러 시) */
  onRetry?: () => void;

  /** 스트리밍 완료 핸들러 */
  onStreamComplete?: () => void;
}

// ============================================================================
// 렌더링 헬퍼 함수 (Rendering Helpers)
// ============================================================================

/**
 * 메타데이터 표시 텍스트 생성
 *
 * @param metadata - 메타데이터 객체
 * @returns 표시용 텍스트 배열
 */
export function formatMetadataDisplay(metadata: ResponseMetadata): string[] {
  const parts: string[] = [];

  if (metadata.model) {
    parts.push(`모델: ${metadata.model}`);
  }

  if (metadata.duration !== undefined) {
    parts.push(`소요 시간: ${formatDuration(metadata.duration)}`);
  }

  if (metadata.tokenCount !== undefined && metadata.tokenCount > 0) {
    parts.push(`토큰: ~${metadata.tokenCount}`);
  }

  return parts;
}

/**
 * 응답 내용이 비어있는지 확인
 *
 * @param state - 현재 상태
 * @returns 비어있음 여부
 */
export function isResponseEmpty(state: ResponseDisplayState): boolean {
  return !state.content.trim() && !state.isLoading && !state.isStreaming;
}

/**
 * 응답 표시 컨테이너 스타일 생성
 *
 * @param config - 설정 객체
 * @param state - 현재 상태
 * @returns 인라인 스타일 객체
 */
export function getContainerStyle(
  config: ResponseDisplayConfig,
  state: ResponseDisplayState
): Record<string, string> {
  const style: Record<string, string> = {};

  if (config.maxHeight) {
    style.maxHeight = config.maxHeight;
    style.overflowY = 'auto';
  }

  return style;
}
