# 05. UI/UX 가이드라인 명세서

## 핵심 가치
**초보자 친화적 인터페이스**

## 디자인 원칙

### 1. 명확성 (Clarity)
- 한 눈에 이해되는 인터페이스
- 명확한 라벨과 설명
- 일관된 용어 사용

### 2. 안내 (Guidance)
- 다음 단계가 명확함
- 도움말과 힌트 제공
- 에러 시 해결 방법 안내

### 3. 격려 (Encouragement)
- 긍정적인 피드백
- 진행 상황 가시화
- 실패해도 다시 시도 유도

### 4. 단순함 (Simplicity)
- 필수 요소만 표시
- 점진적 공개 (Progressive Disclosure)
- 인지 부하 최소화

## 색상 시스템

```css
/* Primary Colors */
--primary: #3B82F6;        /* 메인 파란색 */
--primary-hover: #2563EB;
--primary-light: #DBEAFE;

/* Status Colors */
--success: #10B981;        /* 성공, 완료 */
--warning: #F59E0B;        /* 경고, 진행중 */
--error: #EF4444;          /* 에러 */
--info: #6366F1;           /* 정보 */

/* Neutral Colors */
--gray-50: #F9FAFB;
--gray-100: #F3F4F6;
--gray-200: #E5E7EB;
--gray-500: #6B7280;
--gray-700: #374151;
--gray-900: #111827;

/* Background */
--bg-primary: #FFFFFF;
--bg-secondary: #F9FAFB;
--bg-code: #1F2937;
```

## 타이포그래피

```css
/* Font Family */
--font-sans: 'Pretendard', -apple-system, sans-serif;
--font-mono: 'JetBrains Mono', monospace;

/* Font Sizes */
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */

/* Line Height */
--leading-tight: 1.25;
--leading-normal: 1.5;
--leading-relaxed: 1.75;
```

## 간격 시스템

```css
/* Spacing Scale */
--space-1: 0.25rem;  /* 4px */
--space-2: 0.5rem;   /* 8px */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-6: 1.5rem;   /* 24px */
--space-8: 2rem;     /* 32px */
--space-12: 3rem;    /* 48px */
```

## 핵심 컴포넌트

### 1. 레이아웃

#### 헤더
- 로고 (좌측)
- 네비게이션 (중앙)
- 사용자 정보 + 로그아웃 (우측)
- 높이: 64px

#### 사이드바 (선택)
- 학습 진행률
- 빠른 네비게이션
- 접기/펼치기 가능
- 너비: 280px

#### 메인 콘텐츠
- 최대 너비: 1200px
- 중앙 정렬
- 반응형 패딩

### 2. 카드

```tsx
interface CardProps {
  title: string;
  description?: string;
  status?: 'default' | 'active' | 'completed' | 'locked';
  progress?: number;
  onClick?: () => void;
}
```

- 둥근 모서리: 12px
- 그림자: 미묘한 그림자
- 호버 효과: 살짝 올라옴

### 3. 프롬프트 입력

```tsx
interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
}
```

- 멀티라인 텍스트 영역
- 문자 수 표시
- 단축키 안내 (Cmd/Ctrl + Enter)
- 로딩 상태 표시

### 4. 응답 표시

```tsx
interface ResponseDisplayProps {
  content: string;
  isStreaming?: boolean;
  model?: string;
  duration?: number;
}
```

- 마크다운 렌더링
- 코드 블록 하이라이팅
- 복사 버튼
- 스트리밍 시 타이핑 효과

### 5. 피드백/알림

```tsx
interface ToastProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  action?: { label: string; onClick: () => void };
  duration?: number;
}
```

- 우측 하단 표시
- 자동 사라짐 (5초)
- 닫기 버튼

### 6. 학습 진행률

```tsx
interface ProgressProps {
  current: number;
  total: number;
  label?: string;
}
```

- 프로그레스 바
- 퍼센트 표시
- 애니메이션 효과

## 접근성 (A11y)

### 필수 요구사항
- WCAG 2.1 AA 준수
- 키보드 네비게이션 완벽 지원
- 스크린 리더 호환
- 색맹 고려 (색상만으로 정보 전달 금지)

### 체크리스트
- [ ] 모든 이미지에 alt 텍스트
- [ ] 폼 요소에 label 연결
- [ ] 충분한 색상 대비 (4.5:1 이상)
- [ ] 포커스 상태 명확히 표시
- [ ] 논리적인 탭 순서
- [ ] 적절한 heading 구조

## 반응형 디자인

### 브레이크포인트
```css
--screen-sm: 640px;
--screen-md: 768px;
--screen-lg: 1024px;
--screen-xl: 1280px;
```

### 모바일 최적화
- 터치 타겟: 최소 44px
- 가로 스크롤 없음
- 모바일에서 사이드바 숨김

## 애니메이션

### 원칙
- 빠르고 자연스러운 전환
- 과도한 애니메이션 지양
- 사용자 선호도 존중 (prefers-reduced-motion)

### 기본 트랜지션
```css
--transition-fast: 150ms ease;
--transition-base: 200ms ease;
--transition-slow: 300ms ease;
```

## 에러 상태

### 에러 메시지 작성 원칙
1. 무엇이 잘못됐는지 설명
2. 왜 발생했는지 (가능하면)
3. 어떻게 해결하는지 안내

### 예시
```
❌ "오류가 발생했습니다"
✅ "Ollama 서버에 연결할 수 없습니다.
    터미널에서 'ollama serve' 명령어로 서버를 시작해주세요."
```

## 로딩 상태

### 유형
1. **스피너**: 짧은 대기 (< 1초)
2. **프로그레스 바**: 진행률 알 수 있을 때
3. **스켈레톤**: 콘텐츠 로딩 시
4. **스트리밍**: LLM 응답 실시간 표시

### 원칙
- 100ms 이내는 로딩 표시 안함
- 대기 시간 예상 가능하면 알려주기
- 취소 옵션 제공

## 빈 상태 (Empty State)

### 구성요소
- 관련 일러스트/아이콘
- 설명 텍스트
- 행동 유도 버튼

### 예시
```
📚 아직 학습 기록이 없습니다
첫 번째 프롬프트를 작성해보세요!

[학습 시작하기]
```

## 테스트 시나리오

1. 시각적 회귀 테스트 (스크린샷 비교)
2. 접근성 자동 테스트 (axe-core)
3. 반응형 레이아웃 테스트
4. 키보드 네비게이션 테스트
5. 다크 모드 테스트 (미래)

## 구현 순서
1. CSS 변수 및 기본 스타일 설정
2. 레이아웃 컴포넌트 구현
3. 기본 UI 컴포넌트 구현
4. 프롬프트/응답 컴포넌트 구현
5. 학습 관련 컴포넌트 구현
6. 접근성 검증
7. 반응형 최적화
