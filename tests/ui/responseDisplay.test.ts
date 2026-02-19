/**
 * 응답 표시 컴포넌트 테스트
 *
 * LLM 응답을 사용자에게 표시하는 컴포넌트의 기능을 검증합니다.
 * - 기본 속성 및 설정 검증
 * - 상태 관리 검증
 * - 스트리밍 응답 처리 검증
 * - 마크다운 렌더링 지원 검증
 * - 복사 기능 검증
 * - 접근성 속성 검증
 */

import { describe, it, expect } from 'vitest';
import {
  createResponseDisplayConfig,
  createResponseDisplayState,
  updateResponseDisplayState,
  getResponseMetadata,
  formatDuration,
  extractCodeBlocks,
  getResponseDisplayAriaLabel,
  getResponseDisplayStyleClasses,
  getEmptyStateMessage,
  type ResponseDisplayConfig,
  type ResponseDisplayState,
  type ResponseMetadata,
  type CodeBlock,
} from '../../src/ui/responseDisplay';

describe('ResponseDisplay', () => {
  describe('createResponseDisplayConfig', () => {
    it('should create default config', () => {
      const config = createResponseDisplayConfig();

      expect(config.showMetadata).toBe(true);
      expect(config.showCopyButton).toBe(true);
      expect(config.enableMarkdown).toBe(true);
      expect(config.enableCodeHighlight).toBe(true);
      expect(config.streamingDelay).toBe(30);
    });

    it('should allow custom showMetadata', () => {
      const config = createResponseDisplayConfig({
        showMetadata: false,
      });

      expect(config.showMetadata).toBe(false);
    });

    it('should allow custom showCopyButton', () => {
      const config = createResponseDisplayConfig({
        showCopyButton: false,
      });

      expect(config.showCopyButton).toBe(false);
    });

    it('should allow disabling markdown rendering', () => {
      const config = createResponseDisplayConfig({
        enableMarkdown: false,
      });

      expect(config.enableMarkdown).toBe(false);
    });

    it('should allow disabling code highlighting', () => {
      const config = createResponseDisplayConfig({
        enableCodeHighlight: false,
      });

      expect(config.enableCodeHighlight).toBe(false);
    });

    it('should allow custom streaming delay', () => {
      const config = createResponseDisplayConfig({
        streamingDelay: 50,
      });

      expect(config.streamingDelay).toBe(50);
    });

    it('should allow custom id', () => {
      const config = createResponseDisplayConfig({
        id: 'custom-response',
      });

      expect(config.id).toBe('custom-response');
    });
  });

  describe('createResponseDisplayState', () => {
    it('should create initial state with empty content', () => {
      const state = createResponseDisplayState();

      expect(state.content).toBe('');
      expect(state.isStreaming).toBe(false);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeUndefined();
      expect(state.model).toBeUndefined();
      expect(state.duration).toBeUndefined();
    });

    it('should create state with initial content', () => {
      const state = createResponseDisplayState({
        content: '안녕하세요',
      });

      expect(state.content).toBe('안녕하세요');
    });

    it('should create state with model info', () => {
      const state = createResponseDisplayState({
        model: 'llama2',
      });

      expect(state.model).toBe('llama2');
    });

    it('should create state with streaming flag', () => {
      const state = createResponseDisplayState({
        isStreaming: true,
      });

      expect(state.isStreaming).toBe(true);
    });

    it('should create state with loading flag', () => {
      const state = createResponseDisplayState({
        isLoading: true,
      });

      expect(state.isLoading).toBe(true);
    });
  });

  describe('updateResponseDisplayState', () => {
    it('should update content', () => {
      const state = createResponseDisplayState();
      const newState = updateResponseDisplayState(state, { content: '새로운 응답' });

      expect(newState.content).toBe('새로운 응답');
      // 원본 상태는 변경되지 않음
      expect(state.content).toBe('');
    });

    it('should append content in streaming mode', () => {
      const state = createResponseDisplayState({ content: '안녕' });
      const newState = updateResponseDisplayState(state, {
        appendContent: '하세요',
      });

      expect(newState.content).toBe('안녕하세요');
    });

    it('should update streaming state', () => {
      const state = createResponseDisplayState();
      const newState = updateResponseDisplayState(state, { isStreaming: true });

      expect(newState.isStreaming).toBe(true);
    });

    it('should update loading state', () => {
      const state = createResponseDisplayState();
      const newState = updateResponseDisplayState(state, { isLoading: true });

      expect(newState.isLoading).toBe(true);
    });

    it('should update error state', () => {
      const state = createResponseDisplayState();
      const newState = updateResponseDisplayState(state, {
        error: '응답 생성 중 오류가 발생했습니다',
      });

      expect(newState.error).toBe('응답 생성 중 오류가 발생했습니다');
    });

    it('should update model info', () => {
      const state = createResponseDisplayState();
      const newState = updateResponseDisplayState(state, { model: 'mistral' });

      expect(newState.model).toBe('mistral');
    });

    it('should update duration', () => {
      const state = createResponseDisplayState();
      const newState = updateResponseDisplayState(state, { duration: 1500 });

      expect(newState.duration).toBe(1500);
    });

    it('should clear error when content changes', () => {
      const state = createResponseDisplayState();
      const errorState = updateResponseDisplayState(state, {
        error: '오류',
      });
      const clearedState = updateResponseDisplayState(errorState, {
        content: '새 응답',
        clearErrorOnContent: true,
      });

      expect(clearedState.content).toBe('새 응답');
      expect(clearedState.error).toBeUndefined();
    });
  });

  describe('getResponseMetadata', () => {
    it('should return metadata from state', () => {
      const state = createResponseDisplayState({
        model: 'llama2',
      });
      const updatedState = updateResponseDisplayState(state, {
        duration: 2500,
      });

      const metadata = getResponseMetadata(updatedState);

      expect(metadata.model).toBe('llama2');
      expect(metadata.duration).toBe(2500);
      // 빈 내용일 때 tokenCount는 0
      expect(metadata.tokenCount).toBe(0);
    });

    it('should calculate token count estimate', () => {
      const state = createResponseDisplayState({
        content: 'Hello, this is a test response with some words.',
      });

      const metadata = getResponseMetadata(state);

      // 대략적인 토큰 수 추정 (단어 수 기반)
      expect(metadata.tokenCount).toBeGreaterThan(0);
    });

    it('should handle empty content', () => {
      const state = createResponseDisplayState();

      const metadata = getResponseMetadata(state);

      expect(metadata.tokenCount).toBe(0);
    });
  });

  describe('formatDuration', () => {
    it('should format milliseconds to seconds', () => {
      expect(formatDuration(1500)).toBe('1.5초');
    });

    it('should format sub-second duration', () => {
      expect(formatDuration(500)).toBe('0.5초');
    });

    it('should format longer duration', () => {
      expect(formatDuration(65000)).toBe('65.0초');
    });

    it('should handle zero duration', () => {
      expect(formatDuration(0)).toBe('0.0초');
    });

    it('should handle undefined duration', () => {
      expect(formatDuration(undefined)).toBe('-');
    });
  });

  describe('extractCodeBlocks', () => {
    it('should extract code blocks from markdown', () => {
      const content = `Here is some code:
\`\`\`javascript
console.log('Hello');
\`\`\`
And more text.`;

      const codeBlocks = extractCodeBlocks(content);

      expect(codeBlocks).toHaveLength(1);
      expect(codeBlocks[0].language).toBe('javascript');
      expect(codeBlocks[0].code).toBe("console.log('Hello');");
    });

    it('should extract multiple code blocks', () => {
      const content = `First block:
\`\`\`python
print("Hello")
\`\`\`
Second block:
\`\`\`typescript
const x: number = 1;
\`\`\``;

      const codeBlocks = extractCodeBlocks(content);

      expect(codeBlocks).toHaveLength(2);
      expect(codeBlocks[0].language).toBe('python');
      expect(codeBlocks[1].language).toBe('typescript');
    });

    it('should handle code blocks without language', () => {
      const content = `\`\`\`
plain code
\`\`\``;

      const codeBlocks = extractCodeBlocks(content);

      expect(codeBlocks).toHaveLength(1);
      expect(codeBlocks[0].language).toBe('');
      expect(codeBlocks[0].code).toBe('plain code');
    });

    it('should return empty array for content without code blocks', () => {
      const content = 'Just plain text without any code blocks.';

      const codeBlocks = extractCodeBlocks(content);

      expect(codeBlocks).toHaveLength(0);
    });

    it('should handle empty content', () => {
      const codeBlocks = extractCodeBlocks('');

      expect(codeBlocks).toHaveLength(0);
    });
  });

  describe('getResponseDisplayAriaLabel', () => {
    it('should return basic aria label', () => {
      const state = createResponseDisplayState();
      const label = getResponseDisplayAriaLabel(state);

      expect(label).toContain('AI 응답');
    });

    it('should include streaming state in aria label', () => {
      const state = createResponseDisplayState({ isStreaming: true });
      const label = getResponseDisplayAriaLabel(state);

      expect(label).toContain('응답 생성 중');
    });

    it('should include loading state in aria label', () => {
      const state = createResponseDisplayState({ isLoading: true });
      const label = getResponseDisplayAriaLabel(state);

      expect(label).toContain('로딩 중');
    });

    it('should include error in aria label', () => {
      const state = createResponseDisplayState();
      const errorState = updateResponseDisplayState(state, {
        error: '연결 오류',
      });
      const label = getResponseDisplayAriaLabel(errorState);

      expect(label).toContain('오류');
    });

    it('should include model info in aria label', () => {
      const state = createResponseDisplayState({ model: 'llama2' });
      const label = getResponseDisplayAriaLabel(state);

      expect(label).toContain('llama2');
    });
  });

  describe('getResponseDisplayStyleClasses', () => {
    it('should return base classes', () => {
      const state = createResponseDisplayState();
      const classes = getResponseDisplayStyleClasses(state);

      expect(classes.container).toContain('response-display-container');
      expect(classes.content).toContain('response-display-content');
    });

    it('should add streaming class', () => {
      const state = createResponseDisplayState({ isStreaming: true });
      const classes = getResponseDisplayStyleClasses(state);

      expect(classes.container).toContain('response-display-container--streaming');
    });

    it('should add loading class', () => {
      const state = createResponseDisplayState({ isLoading: true });
      const classes = getResponseDisplayStyleClasses(state);

      expect(classes.container).toContain('response-display-container--loading');
    });

    it('should add error class', () => {
      const state = createResponseDisplayState();
      const errorState = updateResponseDisplayState(state, { error: '오류' });
      const classes = getResponseDisplayStyleClasses(errorState);

      expect(classes.container).toContain('response-display-container--error');
    });

    it('should add empty class when no content', () => {
      const state = createResponseDisplayState();
      const classes = getResponseDisplayStyleClasses(state);

      expect(classes.container).toContain('response-display-container--empty');
    });

    it('should not add empty class when has content', () => {
      const state = createResponseDisplayState({ content: '응답 내용' });
      const classes = getResponseDisplayStyleClasses(state);

      expect(classes.container).not.toContain('response-display-container--empty');
    });
  });

  describe('getEmptyStateMessage', () => {
    it('should return default empty message', () => {
      const message = getEmptyStateMessage();

      expect(message.title).toBeDefined();
      expect(message.description).toBeDefined();
    });

    it('should return loading message', () => {
      const message = getEmptyStateMessage('loading');

      expect(message.title).toContain('응답');
      expect(message.title.toLowerCase()).toMatch(/대기|생성|로딩/);
    });

    it('should return error message', () => {
      const message = getEmptyStateMessage('error');

      expect(message.title).toContain('오류');
    });

    it('should allow custom error message', () => {
      const message = getEmptyStateMessage('error', '서버 연결 실패');

      expect(message.description).toContain('서버 연결 실패');
    });
  });

  describe('ResponseDisplayConfig Type', () => {
    it('should allow all optional properties', () => {
      const config: ResponseDisplayConfig = createResponseDisplayConfig({
        showMetadata: false,
        showCopyButton: true,
        enableMarkdown: true,
        enableCodeHighlight: false,
        streamingDelay: 20,
        id: 'custom-id',
        maxHeight: '500px',
        emptyStateMessage: '응답을 기다리는 중...',
      });

      expect(config.id).toBe('custom-id');
      expect(config.maxHeight).toBe('500px');
      expect(config.emptyStateMessage).toBe('응답을 기다리는 중...');
    });
  });

  describe('ResponseDisplayState Type', () => {
    it('should have all required properties', () => {
      const state: ResponseDisplayState = {
        content: 'test',
        isStreaming: false,
        isLoading: false,
      };

      expect(state.content).toBe('test');
      expect(state.error).toBeUndefined();
    });
  });

  describe('ResponseMetadata Type', () => {
    it('should have all metadata properties', () => {
      const metadata: ResponseMetadata = {
        model: 'llama2',
        duration: 1500,
        tokenCount: 42,
      };

      expect(metadata.model).toBe('llama2');
      expect(metadata.duration).toBe(1500);
      expect(metadata.tokenCount).toBe(42);
    });
  });

  describe('CodeBlock Type', () => {
    it('should have language and code properties', () => {
      const codeBlock: CodeBlock = {
        language: 'typescript',
        code: 'const x = 1;',
        startLine: 0,
        endLine: 1,
      };

      expect(codeBlock.language).toBe('typescript');
      expect(codeBlock.code).toBe('const x = 1;');
    });
  });
});

describe('Accessibility', () => {
  describe('Screen Reader Support', () => {
    it('should generate descriptive aria labels', () => {
      const state = createResponseDisplayState();
      const label = getResponseDisplayAriaLabel(state);

      expect(label.length).toBeGreaterThan(0);
    });

    it('should update aria label based on state changes', () => {
      const emptyState = createResponseDisplayState();
      const streamingState = createResponseDisplayState({ isStreaming: true });
      const completedState = createResponseDisplayState({ content: '완료된 응답' });

      const emptyLabel = getResponseDisplayAriaLabel(emptyState);
      const streamingLabel = getResponseDisplayAriaLabel(streamingState);
      const completedLabel = getResponseDisplayAriaLabel(completedState);

      // 각 상태별로 다른 aria label 생성
      expect(emptyLabel).not.toBe(streamingLabel);
      expect(streamingLabel).toContain('생성 중');
    });
  });

  describe('Live Region Support', () => {
    it('should indicate content is for live region updates', () => {
      const state = createResponseDisplayState({ isStreaming: true });
      const classes = getResponseDisplayStyleClasses(state);

      // 스트리밍 중인 컨텐츠는 aria-live 영역으로 처리
      expect(classes.content).toContain('response-display-content');
    });
  });
});

describe('Streaming Support', () => {
  it('should support appending content during streaming', () => {
    let state = createResponseDisplayState({ isStreaming: true });

    state = updateResponseDisplayState(state, { appendContent: 'Hello' });
    expect(state.content).toBe('Hello');

    state = updateResponseDisplayState(state, { appendContent: ' World' });
    expect(state.content).toBe('Hello World');

    state = updateResponseDisplayState(state, { isStreaming: false });
    expect(state.isStreaming).toBe(false);
    expect(state.content).toBe('Hello World');
  });

  it('should track streaming state correctly', () => {
    const initialState = createResponseDisplayState();
    expect(initialState.isStreaming).toBe(false);

    const streamingState = updateResponseDisplayState(initialState, {
      isStreaming: true,
    });
    expect(streamingState.isStreaming).toBe(true);

    const completedState = updateResponseDisplayState(streamingState, {
      isStreaming: false,
      duration: 2000,
    });
    expect(completedState.isStreaming).toBe(false);
    expect(completedState.duration).toBe(2000);
  });
});
