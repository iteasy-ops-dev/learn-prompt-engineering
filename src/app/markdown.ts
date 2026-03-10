/**
 * Markdown 파싱 및 HTML 이스케이프 유틸리티
 * XSS 방지를 위해 HTML 이스케이프 후 마크다운 변환 수행
 */

/**
 * HTML 특수문자를 이스케이프하여 XSS 공격 방지
 * @param text - 이스케이프할 텍스트
 * @returns 이스케이프된 HTML 문자열
 */
export function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * 간이 마크다운을 HTML로 변환
 * XSS 방지: 입력 텍스트를 먼저 이스케이프한 후 마크다운 패턴을 적용
 * @param text - 마크다운 텍스트
 * @returns HTML 문자열
 */
export function parseMarkdown(text: string): string {
  // XSS 방지: HTML 엔티티로 이스케이프 후 마크다운 변환
  const escaped = escapeHtml(text);

  return escaped
    // Headers
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Code blocks
    .replace(/```([^`]+)```/g, '<pre><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Lists
    .replace(/^\- (.*$)/gim, '<li>$1</li>')
    .replace(/^\d+\. (.*$)/gim, '<li>$1</li>')
    // Tables (simple)
    .replace(/\|(.+)\|/g, (_match, content) => {
      const cells = content.split('|').map((c: string) => c.trim());
      return '<tr>' + cells.map((c: string) => `<td>${c}</td>`).join('') + '</tr>';
    })
    // Paragraphs
    .replace(/\n\n/g, '</p><p>')
    // Line breaks
    .replace(/\n/g, '<br>');
}
