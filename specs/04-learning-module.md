# 04. 프롬프트 학습 모듈 명세서

## 개요
단계별 프롬프트 엔지니어링 학습을 제공하는 교육 모듈

## 학습 커리큘럼

### Level 1: 기초
1. **프롬프트란?** - LLM과 대화하는 방법
2. **좋은 프롬프트의 조건** - 명확성, 구체성
3. **기본 지시형 프롬프트** - "~해줘" 형태

### Level 2: 구조화
4. **역할 부여하기** - "너는 ~이다"
5. **컨텍스트 제공하기** - 배경 정보 포함
6. **출력 형식 지정하기** - JSON, 마크다운 등

### Level 3: 고급 기법
7. **Few-shot 프롬프팅** - 예시 제공
8. **Chain of Thought** - 단계별 사고
9. **프롬프트 체이닝** - 연속 프롬프트

### Level 4: 실전
10. **에러 핸들링** - 잘못된 응답 대처
11. **프롬프트 최적화** - 반복 개선
12. **종합 프로젝트** - 실제 활용

## 데이터 모델

```typescript
interface LearningModule {
  id: string;
  level: number;
  order: number;
  title: string;
  description: string;

  // 학습 내용
  content: ModuleContent;

  // 실습
  exercises: Exercise[];

  // 진행 상태
  estimatedMinutes: number;
}

interface ModuleContent {
  explanation: string;      // 개념 설명 (마크다운)
  examples: Example[];      // 예시
  tips: string[];          // 팁
  commonMistakes: string[]; // 흔한 실수
}

interface Example {
  title: string;
  badPrompt?: string;       // 안 좋은 예
  goodPrompt: string;       // 좋은 예
  explanation: string;      // 설명
  expectedOutput?: string;  // 기대 출력
}

interface Exercise {
  id: string;
  type: ExerciseType;
  instruction: string;      // 연습 지시
  hints: string[];          // 단계별 힌트
  templatePrompt?: string;  // 템플릿 (빈칸 채우기)
  evaluationCriteria: string[]; // 평가 기준
}

enum ExerciseType {
  FREE_FORM = 'free_form',       // 자유 작성
  FILL_BLANK = 'fill_blank',     // 빈칸 채우기
  IMPROVE = 'improve',           // 개선하기
  COMPARE = 'compare',           // 비교하기
}
```

## 학습 진행 상태

```typescript
interface UserProgress {
  userId: string;
  moduleId: string;

  status: ProgressStatus;
  startedAt: Date;
  completedAt?: Date;

  exerciseProgress: ExerciseProgress[];

  // 통계
  attempts: number;
  bestScore?: number;
}

enum ProgressStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

interface ExerciseProgress {
  exerciseId: string;
  attempts: UserAttempt[];
  completed: boolean;
}

interface UserAttempt {
  prompt: string;
  response: string;
  timestamp: Date;
  selfScore?: number;
}
```

## 기능 요구사항

### 학습 모듈 표시
- 레벨별 모듈 목록
- 잠금/해제 상태 표시
- 진행률 표시

### 학습 진행
- 개념 설명 보기
- 예시 확인
- 실습 수행

### 힌트 시스템
- 단계별 힌트 제공
- 힌트 사용 횟수 제한 (선택)
- 힌트 본 후에도 완료 가능

### 평가 시스템
- 자기 평가 (1-5점)
- 체크리스트 기반 평가
- AI 기반 피드백 (선택)

## UI 요구사항

### 학습 목록 화면
- 레벨별 그룹핑
- 각 모듈 카드 (제목, 설명, 진행률)
- 현재 진행 중 모듈 강조

### 학습 화면
- 탭 구조: 설명 | 예시 | 실습
- 프로그레스 바
- 이전/다음 버튼

### 실습 화면
- 지시 사항 표시
- 프롬프트 입력 영역
- LLM 응답 영역
- 힌트 버튼
- 완료/다음 버튼

### 피드백 화면
- 자기 평가 입력
- 체크리스트
- 메모 작성
- 결과 저장

## 게이미피케이션 (선택)

- 레벨 시스템
- 배지/성취
- 스트릭 (연속 학습)
- 진행률 통계

## 테스트 시나리오

1. 모듈 목록 조회 → 레벨별 정렬
2. 모듈 시작 → 진행 상태 생성
3. 실습 제출 → 기록 저장
4. 힌트 요청 → 단계별 힌트 반환
5. 모듈 완료 → 다음 모듈 해제

## 구현 순서
1. 학습 모듈 데이터 구조 정의
2. 샘플 학습 콘텐츠 작성 (2-3개)
3. 진행 상태 관리 구현
4. 힌트 시스템 구현
5. 테스트 작성
6. UI 컴포넌트 구현
7. 전체 커리큘럼 콘텐츠 작성
