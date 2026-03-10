/**
 * 레벨별 제목 정보
 */
export const levelInfo: Record<number, { title: string; description: string }> = {
  1: {
    title: 'Level 1: 기초',
    description: '프롬프트의 기본 개념과 작성법을 배웁니다',
  },
  2: {
    title: 'Level 2: 구조화',
    description: '역할 부여, 맥락 제공, Few-shot 등 구조화 기법을 배웁니다',
  },
  3: {
    title: 'Level 3: 고급 기법',
    description: 'Chain of Thought, Tree of Thoughts, ReAct 등 고급 기법을 배웁니다',
  },
  4: {
    title: 'Level 4: 실전',
    description: '코드 생성, 데이터 분석 등 실전 응용을 배웁니다',
  },
};
