/**
 * Level 3 Module 1: Chain-of-Thought (CoT)
 */
import { LearningModule, ExerciseType } from '../../module/types';

export const module3_1_chainOfThought: LearningModule = {
  id: 'mod-level3-01',
  level: 3,
  order: 1,
  title: 'Chain-of-Thought (CoT)',
  description: '단계별 사고 과정을 유도하여 복잡한 추론 문제를 해결하는 기법을 배웁니다.',
  estimatedMinutes: 25,
  content: {
    explanation: `
# Chain-of-Thought (CoT) 프롬프팅

**Chain-of-Thought**는 AI에게 **단계별로 생각하도록** 유도하는 프롬프팅 기법입니다.
복잡한 추론, 수학 문제, 논리적 분석에 매우 효과적입니다.

## 왜 CoT가 필요한가?

일반적인 프롬프트:
\`\`\`
"Roger has 5 tennis balls. He buys 2 more cans of tennis balls.
Each can has 3 tennis balls. How many tennis balls does he have now?"
→ AI: "11" (바로 답만 출력, 실수 가능성 높음)
\`\`\`

CoT 프롬프트:
\`\`\`
"단계별로 생각해서 풀어줘."
→ AI: "Roger는 처음에 5개를 가지고 있었습니다.
      2캔을 샀고, 각 캔에는 3개가 있으므로 2 × 3 = 6개를 얻었습니다.
      따라서 총 5 + 6 = 11개입니다."
\`\`\`

## CoT 사용 방법

### 1. Zero-shot CoT (가장 간단)
\`\`\`
"단계별로 생각해서 답해줘."
"Let's think step by step."
"차근차근 설명해줘."
\`\`\`

### 2. Few-shot CoT (예시 포함)
문제와 단계별 풀이 예시를 함께 제공합니다.

### 3. 구조화된 CoT
\`\`\`
다음 형식으로 답해줘:
1. 문제 이해: [문제 파악]
2. 접근 방법: [어떻게 풀 것인지]
3. 단계별 풀이: [각 단계 설명]
4. 최종 답: [결론]
\`\`\`

## CoT가 효과적인 상황

- 수학 문제
- 논리 퍼즐
- 복잡한 의사결정
- 다단계 추론
- 코드 디버깅
    `.trim(),
    keyPoints: [
      'CoT는 AI에게 단계별로 생각하도록 유도합니다',
      '"단계별로 생각해줘" 한 마디로 정확도가 크게 향상됩니다',
      '복잡한 추론, 수학, 논리 문제에 특히 효과적입니다',
      'Zero-shot CoT와 Few-shot CoT 두 가지 방식이 있습니다',
      '구조화된 CoT로 더 체계적인 답변을 얻을 수 있습니다'
    ],
    examples: [
      {
        title: 'Zero-shot CoT',
        badPrompt: '15 + 27 × 3 - 12 ÷ 4 = ?',
        goodPrompt: '다음 수식을 단계별로 계산해줘: 15 + 27 × 3 - 12 ÷ 4 = ?\n\n각 연산 순서와 결과를 설명해줘.',
        explanation: '"단계별로"라는 말이 CoT를 활성화시켜 계산 과정을 보여줍니다.',
      },
      {
        title: '구조화된 CoT',
        goodPrompt: `다음 문제를 풀어줘:

문제: 회사에 직원이 120명 있습니다. 30%는 마케팅팀, 25%는 개발팀, 나머지는 다른 부서입니다.
마케팅팀과 개발팀을 합치면 몇 명인가요?

다음 형식으로 답해줘:
1. 문제 이해:
2. 계산 과정:
3. 최종 답:`,
        explanation: '구조를 지정하면 더 체계적인 답변을 얻습니다.',
      },
    ],
    tips: [
      '"단계별로 생각해줘", "차근차근 설명해줘" 같은 표현을 추가하세요',
      '복잡한 문제일수록 CoT가 더 효과적입니다',
      '출력 형식을 함께 지정하면 더 깔끔한 결과를 얻습니다',
      'Few-shot CoT는 예시가 필요하지만 더 정확합니다',
    ],
    commonMistakes: [
      '단순한 질문에 불필요하게 CoT 사용 (오버헤드 증가)',
      'CoT 지시 없이 복잡한 추론 문제 요청하기',
      '단계별 설명을 요청했는데 출력 형식을 지정하지 않기',
    ],
    relatedTechniques: ['mod-level3-02', 'mod-level3-05'],
    realWorldUseCases: [
      {
        title: '수학 교육',
        description: '학생들에게 문제 풀이 과정을 단계별로 설명',
        industry: '교육',
      },
      {
        title: '비즈니스 의사결정',
        description: '투자 결정이나 전략 분석을 단계별로 논증',
        industry: '비즈니스',
      },
    ],
  },
  exercises: [
    {
      id: 'ex-mod3-1-01',
      type: ExerciseType.FREE_FORM,
      instruction: `
다음 논리 문제를 **Chain-of-Thought** 방식으로 풀도록 프롬프트를 작성하세요.

**문제**:
철수, 영희, 민수 세 사람이 있습니다.
- 철수는 영희보다 키가 큽니다.
- 민수는 철수보다 키가 작습니다.
- 영희는 민수보다 키가 큽니다.
세 사람을 키 순서대로 나열하면?

CoT를 활용한 프롬프트를 작성하고 AI에게 전달해보세요.
단계별로 추론하는 과정이 출력되도록 유도하세요.
      `.trim(),
      hints: [
        '"단계별로 생각해줘" 또는 "차근차근 분석해줘"를 포함하세요',
        '각 조건을 하나씩 분석하도록 요청하세요',
        '출력 형식을 지정하세요 (예: 1. 조건 분석 → 2. 추론 → 3. 결론)',
        '최종 답변 형식도 지정하면 좋습니다',
      ],
      evaluationCriteria: [
        'CoT를 유도하는 표현이 포함되었는가',
        '단계별 사고 과정이 출력되는가',
        '논리적으로 올바른 결론에 도달하는가',
        '출력이 구조화되어 있는가',
      ],
    },
  ],
};
