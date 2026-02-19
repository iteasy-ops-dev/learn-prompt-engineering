/**
 * 프롬프트 템플릿 시스템
 * 학습 모듈에서 사용하는 프롬프트 템플릿 관리 기능
 * @spec specs/04-learning-module.md
 */

/**
 * 템플릿 변수 정의
 */
export interface TemplateVariable {
  /** 변수명 (영문, 숫자, 언더스코어만 허용) */
  name: string;
  /** 변수 설명 */
  description: string;
  /** 기본값 (선택적) */
  defaultValue?: string;
  /** 필수 여부 */
  required?: boolean;
  /** 검증 패턴 (정규식, 선택적) */
  validationPattern?: string;
  /** 예시 값 (선택적) */
  exampleValue?: string;
}

/**
 * 프롬프트 템플릿 정의
 */
export interface PromptTemplate {
  /** 고유 식별자 */
  id: string;
  /** 템플릿 이름 */
  name: string;
  /** 템플릿 설명 */
  description: string;
  /** 템플릿 문자열 ({{변수명}} 형식 사용) */
  template: string;
  /** 변수 정의 목록 */
  variables: TemplateVariable[];
  /** 카테고리 (선택적) */
  category?: string;
  /** 생성 시간 */
  createdAt: Date;
  /** 수정 시간 */
  updatedAt: Date;
}

/**
 * 템플릿 세그먼트 (파싱 결과)
 */
export interface TemplateSegment {
  /** 세그먼트 유형 */
  type: 'text' | 'variable' | 'blank';
  /** 세그먼트 값 (text면 텍스트, variable이면 변수명) */
  value: string;
  /** 원본 텍스트 내 시작 위치 */
  start: number;
  /** 원본 텍스트 내 종료 위치 */
  end: number;
}

/**
 * 파싱된 템플릿 결과
 */
export interface ParsedTemplate {
  /** 원본 템플릿 */
  original: string;
  /** 세그먼트 목록 */
  segments: TemplateSegment[];
  /** 변수 목록 (중복 제거) */
  variables: string[];
  /** 빈칸 개수 */
  blankCount: number;
}

/**
 * 템플릿 유효성 검증 결과
 */
export interface TemplateValidationResult {
  /** 유효 여부 */
  valid: boolean;
  /** 에러 목록 */
  errors: string[];
  /** 경고 목록 */
  warnings: string[];
}

/**
 * 템플릿 채우기 옵션
 */
export interface FillTemplateOptions {
  /** 빈칸 스타일 (___) 사용 여부 */
  blankStyle?: boolean;
  /** 누락된 변수를 빈 문자열로 대체 */
  allowMissingVariables?: boolean;
}

/**
 * 템플릿 유효성 에러
 */
export class TemplateValidationError extends Error {
  constructor(
    message: string,
    public readonly variableName?: string
  ) {
    super(message);
    this.name = 'TemplateValidationError';
  }
}

// 변수 패턴 정규식: {{변수명}}
const VARIABLE_PATTERN = /\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g;

// 빈칸 패턴 정규식: ___ (3개 이상의 언더스코어)
const BLANK_PATTERN = /_{3,}/g;

// 유효한 변수명 패턴
const VALID_VARIABLE_NAME_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

/**
 * 변수명 유효성 검사
 * @param name 검사할 변수명
 * @returns 유효 여부
 */
export function isValidVariableName(name: string): boolean {
  if (!name || name.length === 0) {
    return false;
  }
  return VALID_VARIABLE_NAME_PATTERN.test(name);
}

/**
 * 새로운 템플릿 ID 생성
 * @returns tpl- 접두사가 붙은 고유 ID
 */
export function createTemplateId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `tpl-${timestamp}-${randomPart}`;
}

/**
 * 프롬프트 템플릿 생성 입력 타입
 */
export type CreatePromptTemplateInput = Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * 프롬프트 템플릿 생성
 * @param input 템플릿 생성 입력
 * @returns 생성된 템플릿
 */
export function createPromptTemplate(input: CreatePromptTemplateInput): PromptTemplate {
  const now = new Date();
  return {
    id: createTemplateId(),
    name: input.name,
    description: input.description,
    template: input.template,
    variables: input.variables,
    category: input.category,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * 템플릿에서 변수 추출 옵션
 */
export interface ExtractVariablesOptions {
  /** 빈칸 스타일 (___) 인식 여부 */
  blankStyle?: boolean;
}

/**
 * 템플릿에서 변수 목록 추출
 * @param template 템플릿 문자열
 * @param options 추출 옵션
 * @returns 변수명 배열 (중복 제거)
 */
export function extractVariables(
  template: string,
  options: ExtractVariablesOptions = {}
): string[] {
  const variables = new Set<string>();

  // {{변수명}} 형식 추출
  let match: RegExpExecArray | null;
  const varPattern = new RegExp(VARIABLE_PATTERN);
  while ((match = varPattern.exec(template)) !== null) {
    variables.add(match[1]);
  }

  // 빈칸 스타일 추출
  if (options.blankStyle) {
    const blankPattern = new RegExp(BLANK_PATTERN);
    let blankIndex = 1;
    while ((match = blankPattern.exec(template)) !== null) {
      variables.add(`blank_${blankIndex}`);
      blankIndex++;
    }
  }

  return Array.from(variables);
}

/**
 * 템플릿 파싱
 * 템플릿을 세그먼트로 분리하여 구조 분석
 * @param template 템플릿 문자열
 * @param options 파싱 옵션
 * @returns 파싱된 템플릿
 */
export function parseTemplate(
  template: string,
  options: ExtractVariablesOptions = {}
): ParsedTemplate {
  const segments: TemplateSegment[] = [];
  const variables = new Set<string>();
  let blankCount = 0;
  let lastIndex = 0;

  // 먼저 모든 변수와 빈칸의 위치를 찾음
  interface MatchInfo {
    type: 'variable' | 'blank';
    value: string;
    start: number;
    end: number;
    fullMatch: string;
  }

  const matches: MatchInfo[] = [];

  // {{변수명}} 매칭
  let match: RegExpExecArray | null;
  const varPattern = new RegExp(VARIABLE_PATTERN);
  while ((match = varPattern.exec(template)) !== null) {
    matches.push({
      type: 'variable',
      value: match[1],
      start: match.index,
      end: match.index + match[0].length,
      fullMatch: match[0],
    });
  }

  // 빈칸 매칭
  if (options.blankStyle) {
    const blankPattern = new RegExp(BLANK_PATTERN);
    let blankIndex = 1;
    while ((match = blankPattern.exec(template)) !== null) {
      matches.push({
        type: 'blank',
        value: `blank_${blankIndex}`,
        start: match.index,
        end: match.index + match[0].length,
        fullMatch: match[0],
      });
      blankIndex++;
    }
  }

  // 시작 위치 기준 정렬
  matches.sort((a, b) => a.start - b.start);

  // 세그먼트 생성
  for (const matchInfo of matches) {
    // 변수/빈칸 앞의 텍스트 세그먼트
    if (matchInfo.start > lastIndex) {
      segments.push({
        type: 'text',
        value: template.substring(lastIndex, matchInfo.start),
        start: lastIndex,
        end: matchInfo.start,
      });
    }

    // 변수/빈칸 세그먼트
    segments.push({
      type: matchInfo.type,
      value: matchInfo.value,
      start: matchInfo.start,
      end: matchInfo.end,
    });

    if (matchInfo.type === 'variable') {
      variables.add(matchInfo.value);
    } else {
      blankCount++;
    }

    lastIndex = matchInfo.end;
  }

  // 마지막 텍스트 세그먼트
  if (lastIndex < template.length) {
    segments.push({
      type: 'text',
      value: template.substring(lastIndex),
      start: lastIndex,
      end: template.length,
    });
  }

  return {
    original: template,
    segments,
    variables: Array.from(variables),
    blankCount,
  };
}

/**
 * 템플릿에 값 채우기
 * @param template 템플릿 문자열
 * @param values 변수-값 매핑
 * @param variableDefinitions 변수 정의 (기본값 및 필수 여부 확인용)
 * @param options 채우기 옵션
 * @returns 값이 채워진 문자열
 */
export function fillTemplate(
  template: string,
  values: Record<string, string>,
  variableDefinitions: TemplateVariable[] = [],
  options: FillTemplateOptions = {}
): string {
  // 변수 정의 맵 생성
  const variableMap = new Map<string, TemplateVariable>();
  for (const varDef of variableDefinitions) {
    variableMap.set(varDef.name, varDef);
  }

  // 결과 문자열 생성
  let result = template;

  // {{변수명}} 대체
  result = result.replace(VARIABLE_PATTERN, (match, varName) => {
    // 값이 제공된 경우
    if (varName in values) {
      return values[varName];
    }

    // 변수 정의가 있는 경우
    const varDef = variableMap.get(varName);
    if (varDef) {
      // 기본값이 있는 경우
      if (varDef.defaultValue !== undefined) {
        return varDef.defaultValue;
      }
      // 필수 변수인데 값이 없는 경우
      if (varDef.required) {
        throw new TemplateValidationError(
          `필수 변수 '${varName}'의 값이 제공되지 않았습니다`,
          varName
        );
      }
    }

    // 누락된 변수 허용 옵션
    if (options.allowMissingVariables) {
      return '';
    }

    // 정의되지 않은 변수인데 값도 없음 - 원본 유지
    return match;
  });

  // 빈칸 스타일 대체
  if (options.blankStyle) {
    let blankIndex = 1;
    result = result.replace(BLANK_PATTERN, () => {
      const blankName = `blank_${blankIndex}`;
      blankIndex++;

      if (blankName in values) {
        return values[blankName];
      }
      return '___';
    });
  }

  return result;
}

/**
 * 템플릿 유효성 검증
 * @param templateDef 검증할 템플릿
 * @returns 검증 결과
 */
export function validateTemplate(templateDef: PromptTemplate): TemplateValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 빈 템플릿 검사
  if (!templateDef.template || templateDef.template.trim().length === 0) {
    errors.push('템플릿이 비어있습니다');
    return { valid: false, errors, warnings };
  }

  // 템플릿에서 사용된 변수 추출
  const usedVariables = new Set(extractVariables(templateDef.template));

  // 정의된 변수 이름 집합
  const definedVariables = new Set(templateDef.variables.map(v => v.name));

  // 정의되지 않은 변수 검사
  for (const varName of usedVariables) {
    if (!definedVariables.has(varName)) {
      errors.push(`정의되지 않은 변수: ${varName}`);
    }
  }

  // 사용되지 않는 변수 검사
  for (const varName of definedVariables) {
    if (!usedVariables.has(varName)) {
      warnings.push(`사용되지 않는 변수: ${varName}`);
    }
  }

  // 변수명 유효성 검사
  for (const varDef of templateDef.variables) {
    if (!isValidVariableName(varDef.name)) {
      errors.push(`유효하지 않은 변수명: ${varDef.name}`);
    }
  }

  // 검증 패턴 유효성 검사
  for (const varDef of templateDef.variables) {
    if (varDef.validationPattern) {
      try {
        new RegExp(varDef.validationPattern);
      } catch {
        errors.push(`유효하지 않은 검증 패턴 (${varDef.name}): ${varDef.validationPattern}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * 변수 값 검증
 * @param varDef 변수 정의
 * @param value 검증할 값
 * @returns 유효 여부
 */
export function validateVariableValue(varDef: TemplateVariable, value: string): boolean {
  // 필수 변수 검사
  if (varDef.required && (!value || value.trim().length === 0)) {
    return false;
  }

  // 검증 패턴 검사
  if (varDef.validationPattern && value) {
    const pattern = new RegExp(varDef.validationPattern);
    if (!pattern.test(value)) {
      return false;
    }
  }

  return true;
}

/**
 * 예제 프롬프트 생성 (예시 값 사용)
 * @param templateDef 템플릿 정의
 * @returns 예제 프롬프트
 */
export function generateExamplePrompt(templateDef: PromptTemplate): string {
  const values: Record<string, string> = {};

  for (const varDef of templateDef.variables) {
    if (varDef.exampleValue) {
      values[varDef.name] = varDef.exampleValue;
    } else if (varDef.defaultValue) {
      values[varDef.name] = varDef.defaultValue;
    } else {
      values[varDef.name] = `[${varDef.name}]`;
    }
  }

  return fillTemplate(templateDef.template, values, templateDef.variables, {
    allowMissingVariables: true,
  });
}
