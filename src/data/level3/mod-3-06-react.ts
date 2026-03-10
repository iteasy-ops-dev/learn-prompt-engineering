/**
 * Level 3 Module 6: ReAct 패턴
 */
import { LearningModule, ExerciseType } from '../../module/types';

export const module3_6_react: LearningModule = {
  id: 'mod-level3-06',
  level: 3,
  order: 6,
  title: 'ReAct 패턴',
  description: '추론(Reasoning)과 행동(Acting)을 결합하여 복잡한 문제를 해결하는 기법입니다.',
  estimatedMinutes: 30,
  content: {
    explanation: `
# ReAct 패턴 (Reasoning + Acting)

**ReAct**는 **추론(Reasoning)**과 **행동(Acting)**을 번갈아 수행하여
복잡한 문제를 해결하는 프레임워크입니다.

## ReAct의 구조

\`\`\`
Thought: [현재 상황에 대한 추론]
Action: [취할 행동]
Observation: [행동의 결과]
... (반복)
Final Answer: [최종 답변]
\`\`\`

## 실제 예시

질문: "스티브 잡스가 태어난 도시의 인구는?"

\`\`\`
Thought: 스티브 잡스가 태어난 도시를 먼저 찾아야 합니다.
Action: Search[Steve Jobs birthplace]
Observation: 스티브 잡스는 캘리포니아 샌프란시스코에서 태어났습니다.

Thought: 이제 샌프란시스코의 인구를 찾아야 합니다.
Action: Search[San Francisco population]
Observation: 샌프란시스코의 인구는 약 87만 명입니다.

Thought: 필요한 정보를 모두 얻었습니다.
Final Answer: 스티브 잡스는 샌프란시스코에서 태어났으며,
샌프란시스코의 인구는 약 87만 명입니다.
\`\`\`

## ReAct 프롬프트 템플릿

\`\`\`
다음 형식으로 문제를 해결해줘:

Thought: [현재 상황 분석 및 다음 단계 계획]
Action: [수행할 작업]
Observation: [작업 결과]

이 과정을 필요한 만큼 반복하고,
최종적으로 Final Answer를 제시해줘.

문제: [문제]
\`\`\`

## ReAct가 효과적인 상황

- 여러 단계의 정보 수집이 필요한 질문
- 중간 결과에 따라 다음 행동이 달라지는 경우
- 복잡한 작업의 진행 상황을 추적해야 할 때
- 디버깅이나 문제 해결 과정
    `.trim(),
    keyPoints: [
      'ReAct는 추론(Thought)과 행동(Action)을 번갈아 수행합니다',
      '각 단계의 결과(Observation)가 다음 단계에 영향을 줍니다',
      '복잡한 다단계 문제 해결에 효과적입니다',
      '진행 상황을 명확하게 추적할 수 있습니다',
      'Thought-Action-Observation 형식을 사용합니다'
    ],
    examples: [
      {
        title: 'ReAct 형식 문제 해결',
        goodPrompt: `다음 형식으로 문제를 해결해줘:

Thought: [현재 상황 분석]
Action: [수행할 작업]
Observation: [결과]

이 과정을 반복하고 Final Answer를 제시해줘.

문제: "파이썬에서 가장 인기 있는 웹 프레임워크의 최신 버전을 설치하는 명령어는?"`,
        explanation: 'ReAct 형식으로 단계별 추론과 행동을 수행합니다.',
      },
      {
        title: '디버깅에 ReAct 적용',
        goodPrompt: `다음 코드의 버그를 ReAct 형식으로 찾아줘:

\`\`\`python
def calculate_average(numbers):
    total = 0
    for num in numbers:
        total += num
    return total / len(numbers)

result = calculate_average([])
\`\`\`

Thought-Action-Observation 형식으로 버그를 찾고 수정해줘.`,
        explanation: '디버깅 과정을 ReAct 형식으로 단계별 추적합니다.',
      },
    ],
    tips: [
      'Thought-Action-Observation 형식을 명확히 요청하세요',
      '각 단계에서 현재 상황을 분석하게 하세요',
      '최종 답변(Final Answer)을 명시적으로 요청하세요',
      '복잡한 문제일수록 ReAct가 효과적입니다',
    ],
    commonMistakes: [
      '단순한 질문에 불필요하게 ReAct 사용',
      'Observation 단계를 누락',
      'Final Answer 요청을 잊음',
      '형식을 명확히 지정하지 않음',
    ],
    relatedTechniques: ['mod-level3-01', 'mod-level3-03'],
  },
  exercises: [
    {
      id: 'ex-mod3-6-01',
      type: ExerciseType.DEBUG,
      instruction: `
**ReAct 패턴**을 사용하여 다음 문제를 해결하는 프롬프트를 작성하세요.

**문제**:
당신의 웹 애플리케이션이 갑자기 느려졌습니다.
원인을 찾고 해결 방안을 제시해야 합니다.

ReAct 형식(Thought-Action-Observation)으로
문제를 단계별로 분석하는 프롬프트를 작성하세요.

가상의 시나리오이지만, 실제 디버깅 과정처럼 진행하세요.
      `.trim(),
      hints: [
        'Thought-Action-Observation 형식을 명시하세요',
        '첫 번째 Thought에서 가능한 원인을 추론하게 하세요',
        'Action에서 확인할 항목(로그, 모니터링 등)을 지정하세요',
        '여러 단계를 거쳐 최종 해결책에 도달하도록 하세요',
      ],
      evaluationCriteria: [
        'ReAct 형식이 올바르게 적용되었는가',
        'Thought에서 논리적 추론이 이루어지는가',
        'Action이 구체적이고 실행 가능한가',
        '최종 해결 방안이 제시되었는가',
      ],
    },
  ],
};
