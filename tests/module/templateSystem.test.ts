/**
 * 프롬프트 템플릿 시스템 테스트
 * @spec specs/04-learning-module.md
 */

import { describe, it, expect } from 'vitest';
import {
  PromptTemplate,
  TemplateVariable,
  ParsedTemplate,
  createPromptTemplate,
  parseTemplate,
  fillTemplate,
  validateTemplate,
  extractVariables,
  TemplateValidationError,
  isValidVariableName,
} from '../../src/module/templateSystem';

describe('프롬프트 템플릿 시스템', () => {
  describe('PromptTemplate 생성', () => {
    it('기본 템플릿을 생성할 수 있어야 한다', () => {
      const template = createPromptTemplate({
        name: '기본 요약 템플릿',
        description: '텍스트를 요약하는 기본 템플릿',
        template: '다음 텍스트를 {{lines}}줄로 요약해줘:\n{{text}}',
        variables: [
          { name: 'lines', description: '요약할 줄 수', defaultValue: '3' },
          { name: 'text', description: '요약할 텍스트', required: true },
        ],
      });

      expect(template.id).toMatch(/^tpl-/);
      expect(template.name).toBe('기본 요약 템플릿');
      expect(template.variables.length).toBe(2);
    });

    it('변수 없는 템플릿도 생성할 수 있어야 한다', () => {
      const template = createPromptTemplate({
        name: '고정 템플릿',
        description: '변수가 없는 고정 템플릿',
        template: '안녕하세요, 오늘의 날씨를 알려주세요.',
        variables: [],
      });

      expect(template.variables.length).toBe(0);
      expect(template.template).toBe('안녕하세요, 오늘의 날씨를 알려주세요.');
    });
  });

  describe('템플릿 변수 추출', () => {
    it('템플릿에서 변수를 추출할 수 있어야 한다', () => {
      const template = '{{greeting}}님, {{task}}를 도와드릴게요.';
      const variables = extractVariables(template);

      expect(variables).toContain('greeting');
      expect(variables).toContain('task');
      expect(variables.length).toBe(2);
    });

    it('중복 변수는 하나만 추출되어야 한다', () => {
      const template = '{{name}}님, {{name}}의 일정을 확인해드릴게요.';
      const variables = extractVariables(template);

      expect(variables).toEqual(['name']);
    });

    it('변수가 없는 템플릿은 빈 배열을 반환해야 한다', () => {
      const template = '안녕하세요, 무엇을 도와드릴까요?';
      const variables = extractVariables(template);

      expect(variables).toEqual([]);
    });

    it('중첩 중괄호는 변수로 인식하지 않아야 한다', () => {
      const template = 'JSON 형식: {{"name": "{{value}}"}}';
      const variables = extractVariables(template);

      expect(variables).toEqual(['value']);
    });

    it('빈칸 형식(___) 도 인식해야 한다', () => {
      const template = '___줄로 요약해줘';
      const variables = extractVariables(template, { blankStyle: true });

      expect(variables.length).toBe(1);
      expect(variables[0]).toMatch(/^blank_/);
    });
  });

  describe('템플릿 파싱', () => {
    it('템플릿을 파싱하여 구조를 분석할 수 있어야 한다', () => {
      const template = '{{role}}로서 {{task}}를 수행해줘.';
      const parsed = parseTemplate(template);

      expect(parsed.segments.length).toBeGreaterThan(0);
      expect(parsed.variables).toContain('role');
      expect(parsed.variables).toContain('task');
    });

    it('파싱 결과에 원본 템플릿이 포함되어야 한다', () => {
      const template = '다음을 분석해줘: {{content}}';
      const parsed = parseTemplate(template);

      expect(parsed.original).toBe(template);
    });

    it('세그먼트가 순서대로 배열되어야 한다', () => {
      const template = '{{a}}와 {{b}}와 {{c}}';
      const parsed = parseTemplate(template);

      // 세그먼트: text(''), var('a'), text('와 '), var('b'), text('와 '), var('c'), text('')
      const varSegments = parsed.segments.filter(s => s.type === 'variable');
      expect(varSegments.map(s => s.value)).toEqual(['a', 'b', 'c']);
    });
  });

  describe('템플릿 채우기', () => {
    it('변수를 값으로 대체할 수 있어야 한다', () => {
      const template = '{{name}}님, 안녕하세요!';
      const result = fillTemplate(template, { name: '홍길동' });

      expect(result).toBe('홍길동님, 안녕하세요!');
    });

    it('여러 변수를 한 번에 대체할 수 있어야 한다', () => {
      const template = '{{role}}로서 {{task}}를 {{style}}하게 수행해줘.';
      const result = fillTemplate(template, {
        role: '전문가',
        task: '분석',
        style: '상세',
      });

      expect(result).toBe('전문가로서 분석를 상세하게 수행해줘.');
    });

    it('기본값이 있는 변수는 값이 없으면 기본값을 사용해야 한다', () => {
      const templateDef: PromptTemplate = createPromptTemplate({
        name: '테스트',
        description: '테스트',
        template: '{{count}}개 항목을 나열해줘.',
        variables: [
          { name: 'count', description: '개수', defaultValue: '5' },
        ],
      });

      const result = fillTemplate(templateDef.template, {}, templateDef.variables);

      expect(result).toBe('5개 항목을 나열해줘.');
    });

    it('필수 변수가 없으면 에러를 발생시켜야 한다', () => {
      const templateDef: PromptTemplate = createPromptTemplate({
        name: '테스트',
        description: '테스트',
        template: '{{topic}}에 대해 설명해줘.',
        variables: [
          { name: 'topic', description: '주제', required: true },
        ],
      });

      expect(() => {
        fillTemplate(templateDef.template, {}, templateDef.variables);
      }).toThrow(TemplateValidationError);
    });

    it('빈칸(___) 형식도 채울 수 있어야 한다', () => {
      const template = '___줄로 요약해줘';
      const result = fillTemplate(template, { blank_1: '3' }, [], { blankStyle: true });

      expect(result).toBe('3줄로 요약해줘');
    });
  });

  describe('템플릿 유효성 검증', () => {
    it('유효한 템플릿을 검증할 수 있어야 한다', () => {
      const templateDef = createPromptTemplate({
        name: '유효 템플릿',
        description: '테스트',
        template: '{{topic}}에 대해 {{style}}하게 설명해줘.',
        variables: [
          { name: 'topic', description: '주제', required: true },
          { name: 'style', description: '스타일', defaultValue: '간결' },
        ],
      });

      const result = validateTemplate(templateDef);

      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('정의되지 않은 변수가 있으면 에러를 반환해야 한다', () => {
      const templateDef = createPromptTemplate({
        name: '잘못된 템플릿',
        description: '테스트',
        template: '{{topic}}과 {{undefinedVar}}를 설명해줘.',
        variables: [
          { name: 'topic', description: '주제', required: true },
        ],
      });

      const result = validateTemplate(templateDef);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('정의되지 않은 변수: undefinedVar');
    });

    it('사용되지 않는 변수가 있으면 경고를 반환해야 한다', () => {
      const templateDef = createPromptTemplate({
        name: '미사용 변수 템플릿',
        description: '테스트',
        template: '{{topic}}에 대해 설명해줘.',
        variables: [
          { name: 'topic', description: '주제', required: true },
          { name: 'unused', description: '사용되지 않음' },
        ],
      });

      const result = validateTemplate(templateDef);

      expect(result.valid).toBe(true); // 경고는 있지만 유효함
      expect(result.warnings).toContain('사용되지 않는 변수: unused');
    });

    it('빈 템플릿은 유효하지 않아야 한다', () => {
      const templateDef = createPromptTemplate({
        name: '빈 템플릿',
        description: '테스트',
        template: '',
        variables: [],
      });

      const result = validateTemplate(templateDef);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('템플릿이 비어있습니다');
    });
  });

  describe('변수명 유효성 검사', () => {
    it('유효한 변수명을 허용해야 한다', () => {
      expect(isValidVariableName('name')).toBe(true);
      expect(isValidVariableName('userName')).toBe(true);
      expect(isValidVariableName('user_name')).toBe(true);
      expect(isValidVariableName('item1')).toBe(true);
    });

    it('유효하지 않은 변수명을 거부해야 한다', () => {
      expect(isValidVariableName('')).toBe(false);
      expect(isValidVariableName('1name')).toBe(false);
      expect(isValidVariableName('user-name')).toBe(false);
      expect(isValidVariableName('user name')).toBe(false);
      expect(isValidVariableName('name!')).toBe(false);
    });
  });

  describe('TemplateVariable 타입', () => {
    it('기본 변수를 정의할 수 있어야 한다', () => {
      const variable: TemplateVariable = {
        name: 'topic',
        description: '설명할 주제',
      };

      expect(variable.name).toBe('topic');
      expect(variable.required).toBeUndefined();
    });

    it('필수 변수를 정의할 수 있어야 한다', () => {
      const variable: TemplateVariable = {
        name: 'content',
        description: '분석할 내용',
        required: true,
      };

      expect(variable.required).toBe(true);
    });

    it('기본값이 있는 변수를 정의할 수 있어야 한다', () => {
      const variable: TemplateVariable = {
        name: 'format',
        description: '출력 형식',
        defaultValue: 'JSON',
      };

      expect(variable.defaultValue).toBe('JSON');
    });

    it('검증 패턴이 있는 변수를 정의할 수 있어야 한다', () => {
      const variable: TemplateVariable = {
        name: 'count',
        description: '개수',
        validationPattern: '^[0-9]+$',
      };

      expect(variable.validationPattern).toBe('^[0-9]+$');
    });
  });
});
