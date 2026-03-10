/**
 * 선행 모듈 정보
 */
export const modulePrerequisites: Record<string, string[]> = {
  // Level 1: 기초 (Fundamentals)
  'mod-level1-01': [], // 프롬프트란?
  'mod-level1-02': ['mod-level1-01'], // LLM 이해하기
  'mod-level1-03': ['mod-level1-01'], // 프롬프트의 4가지 요소
  'mod-level1-04': ['mod-level1-03'], // 명확하게 작성하기
  'mod-level1-05': ['mod-level1-03'], // 출력 형식 지정하기
  'mod-level1-06': ['mod-level1-04', 'mod-level1-05'], // 기본 지시형 프롬프트

  // Level 2: 구조화 (Structure)
  'mod-level2-01': ['mod-level1-06'], // 역할 부여하기
  'mod-level2-02': ['mod-level1-06'], // 맥락 제공하기
  'mod-level2-03': ['mod-level2-01', 'mod-level2-02'], // Zero-shot 프롬프팅
  'mod-level2-04': ['mod-level2-03'], // Few-shot 프롬프팅
  'mod-level2-05': ['mod-level2-04'], // 프롬프트 템플릿

  // Level 3: 고급 기법 (Advanced)
  'mod-level3-01': ['mod-level2-04', 'mod-level2-05'], // Chain of Thought (CoT)
  'mod-level3-02': ['mod-level3-01'], // Self-Consistency
  'mod-level3-03': ['mod-level3-01'], // 프롬프트 체이닝
  'mod-level3-04': ['mod-level3-01'], // 지식 생성 프롬프팅
  'mod-level3-05': ['mod-level3-02', 'mod-level3-03'], // Tree of Thoughts (ToT)
  'mod-level3-06': ['mod-level3-03', 'mod-level3-04'], // ReAct 패턴

  // Level 4: 실전 응용 (Applications)
  'mod-level4-01': ['mod-level3-03'], // 코드 생성하기
  'mod-level4-02': ['mod-level3-04'], // 데이터 분석 요청
  'mod-level4-03': ['mod-level2-05', 'mod-level3-01'], // 문서 작성 자동화
  'mod-level4-04': ['mod-level2-04', 'mod-level3-01'], // 창의적 글쓰기
  'mod-level4-05': ['mod-level4-01', 'mod-level4-02', 'mod-level4-03', 'mod-level4-04'], // 종합 프로젝트
};
