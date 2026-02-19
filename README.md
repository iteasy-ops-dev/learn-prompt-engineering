# Prompt Engineering Learning Application

로컬 Ollama API를 활용한 프롬프트 엔지니어링 학습 웹 애플리케이션

## Overview

이 프로젝트는 프롬프트 엔지니어링을 처음 배우는 사람들을 위한 교육용 웹 애플리케이션입니다. 로컬에서 실행되는 Ollama LLM과 연동하여 실습 중심의 학습 경험을 제공합니다.

### Features

- **사용자 인증**: 간단한 로컬 인증 시스템 (비밀번호 불필요)
- **Ollama API 연동**: 로컬 LLM과의 실시간 통신 및 스트리밍 응답
- **학습 기록 관리**: 프롬프트와 응답 기록 저장, 검색, 관리
- **단계별 학습 모듈**: 기초부터 고급까지 체계적인 커리큘럼
- **힌트 시스템**: 단계별 힌트와 가이드 제공
- **진행률 추적**: 학습 진행 상황 시각화

## Prerequisites

- **Node.js**: v18.0.0 이상
- **Ollama**: 로컬에 설치 및 실행 필요

### Ollama 설치

```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows
# https://ollama.com/download 에서 다운로드
```

### 모델 설치

```bash
# 추천 모델
ollama pull llama2

# 또는 다른 모델
ollama pull mistral
ollama pull codellama
```

## Installation

```bash
# 저장소 클론
git clone <repository-url>
cd leaning-prompt-engineering

# 의존성 설치
npm install

# Ollama 서버 시작 (별도 터미널)
ollama serve
```

## Usage

### Development

```bash
# 개발 서버 시작
npm run dev

# 테스트 실행
npm test

# 테스트 워치 모드
npm run test:watch

# 타입 체크
npm run typecheck
```

### Production

```bash
# 빌드
npm run build

# 프리뷰
npm run preview
```

## Project Structure

```
leaning-prompt-engineering/
├── src/
│   ├── auth/           # 사용자 인증 시스템
│   │   ├── types.ts
│   │   ├── authService.ts
│   │   └── authMiddleware.ts
│   ├── ollama/         # Ollama API 클라이언트
│   │   ├── types.ts
│   │   ├── ollamaClient.ts
│   │   ├── connectionUtils.ts
│   │   ├── errorHandling.ts
│   │   └── responseCache.ts
│   ├── learning/       # 학습 기록 CRUD
│   │   ├── types.ts
│   │   ├── repository.ts
│   │   └── localStorageRepository.ts
│   ├── module/         # 프롬프트 학습 모듈
│   │   ├── types.ts
│   │   ├── templateSystem.ts
│   │   ├── progressService.ts
│   │   ├── evaluationService.ts
│   │   └── hintService.ts
│   ├── ui/             # UI 컴포넌트
│   │   ├── designSystem.ts
│   │   ├── layout.ts
│   │   ├── promptInput.ts
│   │   ├── responseDisplay.ts
│   │   ├── progress.ts
│   │   ├── toast.ts
│   │   ├── a11y.ts
│   │   ├── errorBoundary.ts
│   │   └── loading.ts
│   └── utils/          # 유틸리티
│       ├── bundleOptimization.ts
│       └── renderingOptimization.ts
├── tests/              # 테스트 파일
├── specs/              # 기능 명세서
└── docs/               # 문서
```

## Learning Curriculum

### Level 1: 기초
1. 프롬프트란? - LLM과 대화하는 방법
2. 좋은 프롬프트의 조건 - 명확성, 구체성
3. 기본 지시형 프롬프트 - "~해줘" 형태

### Level 2: 구조화
4. 역할 부여하기 - "너는 ~이다"
5. 컨텍스트 제공하기 - 배경 정보 포함
6. 출력 형식 지정하기 - JSON, 마크다운 등

### Level 3: 고급 기법
7. Few-shot 프롬프팅 - 예시 제공
8. Chain of Thought - 단계별 사고
9. 프롬프트 체이닝 - 연속 프롬프트

### Level 4: 실전
10. 에러 핸들링 - 잘못된 응답 대처
11. 프롬프트 최적화 - 반복 개선
12. 종합 프로젝트 - 실제 활용

## API Reference

### AuthService

```typescript
interface AuthService {
  login(username: string): Promise<User>;
  logout(): Promise<void>;
  getCurrentUser(): User | null;
  isAuthenticated(): boolean;
}
```

### OllamaClient

```typescript
interface OllamaClient {
  checkConnection(): Promise<boolean>;
  listModels(): Promise<string[]>;
  generate(request: GenerateRequest): Promise<GenerateResponse>;
  generateStream(
    request: GenerateRequest,
    onToken: (token: string) => void,
    onComplete: (response: GenerateResponse) => void
  ): Promise<void>;
  abort(): void;
}
```

### LearningRecordRepository

```typescript
interface LearningRecordRepository {
  create(record: CreateRecordInput): Promise<LearningRecord>;
  findById(id: string): Promise<LearningRecord | null>;
  findByUserId(userId: string, options?: QueryOptions): Promise<LearningRecord[]>;
  update(id: string, updates: Partial<LearningRecord>): Promise<LearningRecord>;
  delete(id: string): Promise<void>;
}
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_OLLAMA_URL` | Ollama 서버 URL | `http://localhost:11434` |
| `VITE_DEFAULT_MODEL` | 기본 LLM 모델 | `llama2` |

### Ollama Settings

```typescript
// 연결 설정
const OLLAMA_CONFIG = {
  baseUrl: 'http://localhost:11434',
  connectionTimeout: 10000,  // 10초
  responseTimeout: 120000,   // 2분
  maxRetries: 3
};
```

## Testing

```bash
# 전체 테스트
npm test

# 특정 파일 테스트
npm test -- auth

# 커버리지 리포트
npm run test:coverage
```

### Test Categories

- **Unit Tests**: 개별 모듈 테스트
- **Integration Tests**: 모듈 간 통합 테스트
- **E2E Tests**: 사용자 시나리오 테스트

## Troubleshooting

### Ollama 연결 오류

```
에러: "Ollama 서버에 연결할 수 없습니다"
```

해결 방법:
1. Ollama가 실행 중인지 확인: `ollama serve`
2. 포트가 사용 중인지 확인: `lsof -i :11434`
3. 방화벽 설정 확인

### 모델을 찾을 수 없음

```
에러: "요청한 모델을 찾을 수 없습니다"
```

해결 방법:
1. 설치된 모델 확인: `ollama list`
2. 모델 다운로드: `ollama pull <model-name>`

### 응답 시간 초과

```
에러: "응답 시간이 초과되었습니다"
```

해결 방법:
1. 프롬프트 길이 줄이기
2. 더 빠른 모델 사용 (예: mistral)
3. GPU 가속 확인

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Convention

- `feat:` 새로운 기능
- `fix:` 버그 수정
- `docs:` 문서 변경
- `test:` 테스트 추가/수정
- `refactor:` 코드 리팩토링

## License

MIT License - see [LICENSE](LICENSE) for details.

## Acknowledgments

- [Ollama](https://ollama.com) - Local LLM runtime
- [Vitest](https://vitest.dev) - Testing framework
- [Vite](https://vitejs.dev) - Build tool
