/**
 * Level 4 Module 1: 코드 생성하기
 */
import { LearningModule, ExerciseType } from '../../module/types';

export const module4_1_codeGeneration: LearningModule = {
  id: 'mod-level4-01',
  level: 4,
  order: 1,
  title: '코드 생성하기',
  description: '프로그래밍 코드를 효과적으로 생성하는 프롬프트 기법을 배웁니다.',
  estimatedMinutes: 30,
  content: {
    explanation: `
# 코드 생성 프롬프팅

AI를 활용한 코드 생성은 개발 생산성을 크게 높일 수 있습니다.
효과적인 코드 생성을 위한 프롬프팅 기법을 배워봅시다.

## 코드 생성 프롬프트 구조

\`\`\`
1. 언어/프레임워크 명시
2. 기능 요구사항
3. 입출력 명세
4. 제약 조건
5. 코드 스타일 (선택)
\`\`\`

## 효과적인 코드 요청 패턴

### 1. 명확한 함수/클래스 요청
\`\`\`
Python으로 다음 함수를 작성해줘:
- 함수명: calculate_discount
- 입력: 원가(int), 할인율(float)
- 출력: 할인된 가격(int)
- 할인율은 0~100 사이의 값
- 잘못된 입력에 대한 예외 처리 포함
\`\`\`

### 2. 맥락과 함께 요청
\`\`\`
기존 코드:
[코드]

위 코드에 다음 기능을 추가해줘:
[요구사항]

기존 코드 스타일을 유지해줘.
\`\`\`

### 3. 테스트 포함 요청
\`\`\`
다음 함수를 작성하고 테스트 코드도 함께 작성해줘:
[요구사항]

pytest 형식으로 테스트를 작성해줘.
\`\`\`

## 코드 리뷰 및 개선 요청

\`\`\`
다음 코드를 리뷰해줘:
[코드]

다음 관점에서 피드백해줘:
1. 버그 가능성
2. 성능 개선점
3. 가독성
4. 모범 사례(best practice) 준수

개선된 코드도 함께 보여줘.
\`\`\`
    `.trim(),
    keyPoints: [
      '언어와 프레임워크를 명확히 지정하세요',
      '입력, 출력, 제약 조건을 구체적으로 명시하세요',
      '예외 처리와 에러 핸들링을 요청하세요',
      '테스트 코드를 함께 요청하면 품질이 높아집니다',
      '기존 코드 스타일을 유지하도록 요청하세요'
    ],
    examples: [
      {
        title: '명확한 함수 요청',
        badPrompt: 'API 호출하는 코드 짜줘',
        goodPrompt: `Python requests 라이브러리로 다음 함수를 작성해줘:

함수명: fetch_user_data
- 입력: user_id (string)
- 출력: dict (사용자 정보) 또는 None (실패 시)
- API 엔드포인트: https://api.example.com/users/{user_id}
- 타임아웃: 10초
- 재시도: 3회 (실패 시)
- 에러 로깅 포함

타입 힌트와 docstring을 포함해줘.`,
        explanation: '구체적인 요구사항, 에러 처리, 문서화까지 명시했습니다.',
      },
      {
        title: '코드 리뷰 요청',
        goodPrompt: `다음 Python 코드를 리뷰해줘:

\`\`\`python
def get_users():
    users = []
    for i in range(1000):
        user = db.query(f"SELECT * FROM users WHERE id = {i}")
        users.append(user)
    return users
\`\`\`

보안, 성능, 가독성 관점에서 문제점을 찾고,
개선된 코드를 보여줘.`,
        explanation: 'SQL 인젝션, N+1 쿼리 등의 문제를 찾도록 요청합니다.',
      },
    ],
    tips: [
      '함수의 시그니처(입력/출력 타입)를 명확히 지정하세요',
      '예외 상황과 처리 방법을 명시하세요',
      '코드 스타일 가이드가 있다면 언급하세요',
      '단위 테스트를 함께 요청하면 품질이 높아집니다',
    ],
    commonMistakes: [
      '모호한 요청 ("좋은 코드 짜줘")',
      '에러 처리를 요청하지 않음',
      '기존 코드와의 호환성을 고려하지 않음',
      '테스트 없이 코드만 요청',
    ],
    relatedTechniques: ['mod-level3-03', 'mod-level3-06'],
    realWorldUseCases: [
      {
        title: '반복 작업 자동화',
        description: 'CRUD API 엔드포인트 코드 생성',
        industry: '소프트웨어 개발',
      },
      {
        title: '코드 마이그레이션',
        description: '레거시 코드를 현대적 패턴으로 변환',
        industry: '소프트웨어 유지보수',
      },
    ],
  },
  exercises: [
    {
      id: 'ex-mod4-1-01',
      type: ExerciseType.PROJECT,
      instruction: `
**실전 프로젝트**: REST API 엔드포인트 생성

다음 요구사항을 충족하는 코드를 생성하는 프롬프트를 작성하세요.

**요구사항**:
- 언어: Python (FastAPI 또는 Flask)
- 기능: 사용자 CRUD API
  - GET /users - 전체 사용자 목록
  - GET /users/{id} - 특정 사용자 조회
  - POST /users - 사용자 생성
  - PUT /users/{id} - 사용자 수정
  - DELETE /users/{id} - 사용자 삭제
- 포함해야 할 것:
  - 입력 검증
  - 에러 처리
  - 타입 힌트
  - 간단한 인메모리 데이터 저장

프롬프트를 작성하고 AI에게 전달하세요.
생성된 코드가 요구사항을 충족하는지 확인하세요.
      `.trim(),
      hints: [
        '프레임워크를 명확히 선택하세요 (FastAPI 추천)',
        '각 엔드포인트의 입출력을 명시하세요',
        '에러 응답 형식도 지정하세요',
        'Pydantic 모델 사용을 요청하면 좋습니다',
      ],
      evaluationCriteria: [
        '모든 CRUD 엔드포인트가 포함되었는가',
        '입력 검증이 구현되었는가',
        '에러 처리가 적절한가',
        '코드가 실행 가능한가',
      ],
    },
  ],
};
