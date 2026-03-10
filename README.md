# Prompt Engineering Learning Application

OpenAI API를 활용한 프롬프트 엔지니어링 학습 웹 애플리케이션

## Overview

이 프로젝트는 프롬프트 엔지니어링을 처음 배우는 사람들을 위한 교육용 웹 애플리케이션입니다. OpenAI API와 연동하여 실습 중심의 학습 경험을 제공합니다.

### Features

- **OpenAI API 연동**: GPT 모델과의 실시간 스트리밍 응답
- **단계별 학습 모듈**: 기초부터 고급까지 22개 모듈, 체계적인 커리큘럼
- **실습 중심**: 각 모듈마다 연습 과제와 자기 평가 시스템
- **학습 기록 관리**: 프롬프트와 응답 기록 저장 (localStorage 기반)
- **힌트 시스템**: 단계별 힌트와 가이드 제공
- **진행률 추적**: 학습 진행 상황 시각화
- **마크다운 렌더링**: AI 응답 및 과제 설명의 마크다운 지원

## Prerequisites

- **Node.js**: v18.0.0 이상
- **OpenAI API Key**: [OpenAI Platform](https://platform.openai.com/)에서 발급

## Installation

```bash
# 저장소 클론
git clone https://github.com/iteasy-ops-dev/learn-prompt-engineering.git
cd learn-prompt-engineering

# 의존성 설치
npm install

# OpenAI API 키 설정
echo "VITE_OPENAI_API_KEY=your-api-key-here" > .env.development.local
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

### Docker

```bash
# docker compose로 실행 (API 키를 .env 파일에 설정)
echo "VITE_OPENAI_API_KEY=your-api-key-here" > .env
docker compose up -d

# 또는 직접 빌드
docker build --build-arg VITE_OPENAI_API_KEY=your-api-key-here -t prompt-lab .
docker run -p 8080:80 prompt-lab
```

브라우저에서 `http://localhost:8080` 으로 접속합니다.

## Project Structure

```
learn-prompt-engineering/
├── src/
│   ├── app/            # 앱 코어 (상태, 서비스, 렌더링, 핸들러)
│   │   ├── state.ts
│   │   ├── services.ts
│   │   ├── handlers.ts
│   │   ├── renderers.ts
│   │   ├── connection.ts
│   │   ├── navigation.ts
│   │   ├── domElements.ts
│   │   ├── markdown.ts
│   │   └── storage.ts
│   ├── auth/           # 사용자 인증 시스템
│   ├── openai/         # OpenAI API 클라이언트
│   │   └── openaiClient.ts
│   ├── ollama/         # LLM 인터페이스 타입 정의
│   │   └── types.ts
│   ├── data/           # 학습 모듈 데이터 (Level 1~4)
│   ├── learning/       # 학습 기록 CRUD
│   ├── module/         # 프롬프트 학습 모듈 서비스
│   ├── config/         # 설정 관리
│   ├── ui/             # UI 컴포넌트
│   └── utils/          # 유틸리티
├── tests/              # 테스트 파일
├── index.html          # 메인 HTML (SPA)
├── vite.config.ts      # Vite 개발 설정
└── vite.config.production.ts  # 프로덕션 빌드 설정
```

## Learning Curriculum

### Level 1: 기초 (6개 모듈)
1. 프롬프트란?
2. LLM 이해하기
3. 프롬프트의 4가지 요소
4. 명확하게 작성하기
5. 출력 형식 지정하기
6. 기본 지시형 프롬프트

### Level 2: 구조화 (5개 모듈)
7. 역할 부여하기
8. 맥락 제공하기
9. Zero-shot 프롬프팅
10. Few-shot 프롬프팅
11. 프롬프트 템플릿

### Level 3: 고급 기법 (6개 모듈)
12. Chain-of-Thought (CoT)
13. Self-Consistency
14. 프롬프트 체이닝
15. 지식 생성 프롬프팅
16. Tree of Thoughts (ToT)
17. ReAct 패턴

### Level 4: 실전 (5개 모듈)
18. 코드 생성하기
19. 데이터 분석 요청
20. 문서 작성 자동화
21. 창의적 글쓰기
22. 종합 프로젝트

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_OPENAI_API_KEY` | OpenAI API 키 | (필수) |
| `VITE_OPENAI_DEFAULT_MODEL` | 기본 GPT 모델 | `gpt-4o-mini` |
| `VITE_OPENAI_RESPONSE_TIMEOUT` | 응답 타임아웃 (ms) | `120000` |
| `VITE_OPENAI_MAX_RETRIES` | 최대 재시도 횟수 | `3` |

### 환경 파일 우선순위 (Vite)

```
.env.development.local  ← API 키 (gitignore됨, 최우선)
.env.development        ← 기본 개발 설정
.env.production         ← 프로덕션 설정
.env.example            ← 예시 (참고용)
```

### OpenAI 연결 구조

개발 환경에서는 Vite 프록시를 통해 CORS를 우회합니다:

```
브라우저 → /api/openai/* → Vite Proxy → https://api.openai.com/v1/*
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

### OpenAI 연결 오류

```
에러: "OpenAI 연결 안됨"
```

해결 방법:
1. `.env.development.local`에 API 키가 올바르게 설정되어 있는지 확인
2. API 키가 유효하고 잔액이 남아있는지 [OpenAI Dashboard](https://platform.openai.com/)에서 확인
3. 개발 서버 재시작: `npm run dev`

### 응답 시간 초과

```
에러: "응답 시간이 초과되었습니다"
```

해결 방법:
1. 프롬프트 길이 줄이기
2. `VITE_OPENAI_RESPONSE_TIMEOUT` 값 증가
3. 네트워크 연결 확인

## Data Storage

학습 진행 상태는 **브라우저 localStorage**에 저장됩니다:

- `user_progress`: 모듈별 진행 상태, 연습 시도 기록
- `learning_records`: 프롬프트/응답 전체 이력

> **참고**: 브라우저 캐시 삭제 시 진행 상태가 초기화됩니다. 기기 간 동기화는 지원되지 않습니다.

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

- [OpenAI](https://openai.com) - GPT API
- [Vite](https://vitejs.dev) - Build tool
- [Vitest](https://vitest.dev) - Testing framework
