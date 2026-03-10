/**
 * Level 1 Module 2: LLM 이해하기
 */
import { LearningModule, ExerciseType } from '../../module/types';

export const module1_2_understandingLLM: LearningModule = {
  id: 'mod-level1-02',
  level: 1,
  order: 2,
  title: 'LLM 이해하기',
  description: 'Temperature, Top-P 등 LLM의 설정값을 이해하고 활용합니다.',
  estimatedMinutes: 15,
  content: {
    explanation: `
# LLM 이해하기

**LLM(Large Language Model)**은 대규모 텍스트 데이터로 학습된 AI 모델입니다.
프롬프트를 효과적으로 작성하려면 LLM이 어떻게 작동하는지 기본적으로 이해해야 합니다.

## 주요 설정값

### 1. Temperature (온도)
- **범위**: 0.0 ~ 2.0
- **낮은 값 (0.0~0.3)**: 일관되고 예측 가능한 응답
- **높은 값 (0.7~1.0)**: 창의적이고 다양한 응답
- **사용 예시**:
  - 코드 생성: 낮은 temperature (정확성 중요)
  - 스토리 작성: 높은 temperature (창의성 중요)

### 2. Top-P (핵 샘플링)
- **범위**: 0.0 ~ 1.0
- 응답 생성 시 고려할 토큰의 확률 범위
- 보통 0.9~0.95 사용

### 3. Max Tokens
- 응답의 최대 길이 제한
- 작업에 맞게 조절 필요

## LLM의 특성

1. **확률적 생성**: 같은 프롬프트도 매번 다른 응답 가능
2. **컨텍스트 윈도우**: 한 번에 처리할 수 있는 텍스트 길이 제한
3. **토큰 기반**: 단어가 아닌 토큰 단위로 처리
    `.trim(),
    keyPoints: [
      'Temperature는 응답의 창의성/일관성을 조절합니다',
      'Top-P는 응답 생성 시 고려할 토큰 범위를 결정합니다',
      'LLM은 확률적으로 텍스트를 생성하므로 매번 다른 응답이 나올 수 있습니다',
      '작업 유형에 따라 적절한 설정값을 선택해야 합니다'
    ],
    examples: [
      {
        title: 'Temperature 낮음 (코드 생성)',
        goodPrompt: '파이썬으로 피보나치 수열의 n번째 값을 반환하는 함수를 작성해줘. (Temperature: 0.2)',
        explanation: '코드 생성처럼 정확성이 중요한 작업에는 낮은 temperature가 적합합니다.',
      },
      {
        title: 'Temperature 높음 (창작)',
        goodPrompt: '판타지 세계관의 마법사 캐릭터를 창작해줘. (Temperature: 0.8)',
        explanation: '창의적인 작업에는 높은 temperature로 다양한 아이디어를 얻을 수 있습니다.',
      },
    ],
    tips: [
      '정확한 정보가 필요하면 낮은 temperature를 사용하세요',
      '창의적인 아이디어가 필요하면 높은 temperature를 시도해보세요',
      '같은 프롬프트로 여러 번 시도해서 가장 좋은 결과를 선택하세요',
    ],
    commonMistakes: [
      '모든 작업에 같은 설정값 사용하기',
      'Temperature를 너무 높게 설정하여 횡설수설하는 응답 받기',
      'Max tokens를 너무 낮게 설정하여 응답이 중간에 잘리기',
    ],
    relatedTechniques: ['mod-level1-01', 'mod-level1-03'],
  },
  exercises: [
    {
      id: 'ex-mod1-2-01',
      type: ExerciseType.COMPARE,
      instruction: `
다음 두 가지 상황에서 어떤 temperature 설정이 적절한지 생각하고,
각 상황에 맞는 프롬프트를 작성해보세요.

**상황 1**: 회사 보고서의 오타를 수정해야 합니다.
**상황 2**: 새로운 스타트업 아이디어를 브레인스토밍하고 싶습니다.

각 상황에 적합한 temperature 값을 선택하고 그 이유를 설명한 후,
프롬프트를 작성해보세요.
      `.trim(),
      hints: [
        '상황 1은 정확성이 중요합니다. 어떤 temperature가 적합할까요?',
        '상황 2는 창의성이 중요합니다. 어떤 temperature가 적합할까요?',
        '각 상황에 맞게 프롬프트의 톤과 내용도 달라져야 합니다',
        '상황 1: 낮은 temperature (0.1~0.3), 상황 2: 높은 temperature (0.7~0.9)',
      ],
      evaluationCriteria: [
        '각 상황에 적합한 temperature를 선택했는가',
        'temperature 선택 이유가 명확한가',
        '프롬프트가 각 상황에 맞게 작성되었는가',
      ],
    },
  ],
};
