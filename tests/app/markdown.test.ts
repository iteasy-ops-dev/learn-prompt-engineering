/**
 * markdown.ts 테스트
 * XSS 방지 및 마크다운 변환 검증
 */

import { describe, it, expect, beforeAll, vi } from 'vitest';

// Mock document.createElement for escapeHtml (node environment)
beforeAll(() => {
  if (typeof globalThis.document === 'undefined') {
    (globalThis as any).document = {
      createElement: vi.fn(() => {
        let _textContent = '';
        return {
          set textContent(val: string) {
            _textContent = val;
          },
          get textContent() {
            return _textContent;
          },
          get innerHTML() {
            return _textContent
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
          },
        };
      }),
      querySelectorAll: vi.fn(() => []),
      getElementById: vi.fn(() => null),
    };
  }
});

describe('escapeHtml', () => {
  it('일반 텍스트는 변경하지 않아야 함', async () => {
    const { escapeHtml } = await import('../../src/app/markdown');
    expect(escapeHtml('Hello World')).toBe('Hello World');
  });

  it('HTML 특수문자를 이스케이프해야 함', async () => {
    const { escapeHtml } = await import('../../src/app/markdown');
    const result = escapeHtml('<script>alert("xss")</script>');
    expect(result).not.toContain('<script>');
    expect(result).toContain('&lt;script&gt;');
  });

  it('앰퍼샌드를 이스케이프해야 함', async () => {
    const { escapeHtml } = await import('../../src/app/markdown');
    const result = escapeHtml('A & B');
    expect(result).toContain('&amp;');
  });

  it('따옴표를 이스케이프해야 함', async () => {
    const { escapeHtml } = await import('../../src/app/markdown');
    const result = escapeHtml('say "hello"');
    expect(result).toContain('&quot;');
  });

  it('빈 문자열을 처리해야 함', async () => {
    const { escapeHtml } = await import('../../src/app/markdown');
    expect(escapeHtml('')).toBe('');
  });
});

describe('parseMarkdown', () => {
  describe('기본 마크다운 변환', () => {
    it('헤더를 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('# Title')).toContain('<h1>');
      expect(parseMarkdown('## Subtitle')).toContain('<h2>');
      expect(parseMarkdown('### Section')).toContain('<h3>');
    });

    it('볼드 텍스트를 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('**bold**')).toContain('<strong>');
    });

    it('이탤릭 텍스트를 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('*italic*')).toContain('<em>');
    });

    it('인라인 코드를 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('`code`')).toContain('<code>');
    });

    it('코드 블록을 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('```code block```')).toContain('<pre><code>');
    });

    it('리스트 항목을 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('- item')).toContain('<li>');
    });

    it('줄바꿈을 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('line1\nline2')).toContain('<br>');
    });

    it('단락을 변환해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      expect(parseMarkdown('para1\n\npara2')).toContain('</p><p>');
    });
  });

  describe('XSS 방지', () => {
    it('볼드 내 XSS 페이로드를 차단해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      const result = parseMarkdown('**<img src=x onerror=alert(1)>**');
      expect(result).not.toContain('<img');
      expect(result).toContain('&lt;img');
    });

    it('이탤릭 내 XSS 페이로드를 차단해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      const result = parseMarkdown('*<script>alert("xss")</script>*');
      expect(result).not.toContain('<script>');
    });

    it('인라인 코드 내 XSS를 차단해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      const result = parseMarkdown('`<img src=x onerror=alert()>`');
      // HTML 태그가 이스케이프되어 실행 불가능해야 함
      expect(result).not.toContain('<img');
      expect(result).toContain('&lt;img');
    });

    it('헤더 내 XSS를 차단해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      const result = parseMarkdown('# <script>alert(1)</script>');
      expect(result).not.toContain('<script>');
    });

    it('일반 텍스트의 HTML 태그를 이스케이프해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      const result = parseMarkdown('<div onmouseover="alert(1)">hover me</div>');
      expect(result).not.toContain('<div');
      expect(result).toContain('&lt;div');
    });

    it('이벤트 핸들러 주입을 차단해야 함', async () => {
      const { parseMarkdown } = await import('../../src/app/markdown');
      const result = parseMarkdown('**<a href="javascript:alert(1)">click</a>**');
      // <a> 태그가 이스케이프되어 실행 불가능해야 함
      expect(result).not.toContain('<a ');
      expect(result).toContain('&lt;a');
    });
  });
});
