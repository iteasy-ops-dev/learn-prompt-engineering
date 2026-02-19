# 02. Ollama API 연동 명세서

## 개요
로컬 Ollama 서버와 통신하여 LLM 응답을 받아오는 API 클라이언트

## Ollama API 기본 정보

### 엔드포인트
- **Base URL**: `http://localhost:11434`
- **Generate**: `POST /api/generate`
- **Chat**: `POST /api/chat`
- **Tags (모델 목록)**: `GET /api/tags`

### 지원 모델 (예시)
- llama2
- mistral
- codellama
- gemma

## 요구사항

### 기능적 요구사항

#### 1. 연결 테스트
- Ollama 서버 접속 가능 여부 확인
- 사용 가능한 모델 목록 조회

#### 2. 텍스트 생성
```typescript
interface GenerateRequest {
  model: string;
  prompt: string;
  stream?: boolean;
  options?: {
    temperature?: number;
    top_p?: number;
    max_tokens?: number;
  };
}

interface GenerateResponse {
  model: string;
  response: string;
  done: boolean;
  context?: number[];
  total_duration?: number;
  load_duration?: number;
  eval_count?: number;
  eval_duration?: number;
}
```

#### 3. 스트리밍 응답
- 실시간 토큰 출력
- 진행 상태 표시
- 중단 기능

### 비기능적 요구사항
- 연결 타임아웃: 10초
- 응답 타임아웃: 120초 (긴 응답 허용)
- 재연결 로직 (3회 재시도)
- 친절한 에러 메시지

## API 클라이언트 인터페이스

```typescript
interface OllamaClient {
  // 연결 확인
  checkConnection(): Promise<boolean>;

  // 모델 목록
  listModels(): Promise<string[]>;

  // 텍스트 생성 (일반)
  generate(request: GenerateRequest): Promise<GenerateResponse>;

  // 텍스트 생성 (스트리밍)
  generateStream(
    request: GenerateRequest,
    onToken: (token: string) => void,
    onComplete: (response: GenerateResponse) => void
  ): Promise<void>;

  // 요청 중단
  abort(): void;
}
```

## 에러 처리

```typescript
enum OllamaErrorCode {
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  MODEL_NOT_FOUND = 'MODEL_NOT_FOUND',
  TIMEOUT = 'TIMEOUT',
  INVALID_REQUEST = 'INVALID_REQUEST',
  SERVER_ERROR = 'SERVER_ERROR',
}

interface OllamaError {
  code: OllamaErrorCode;
  message: string;
  details?: string;
}
```

### 에러 메시지 (사용자 친화적)
| 에러 | 메시지 |
|------|--------|
| CONNECTION_FAILED | "Ollama 서버에 연결할 수 없습니다. Ollama가 실행 중인지 확인해주세요." |
| MODEL_NOT_FOUND | "요청한 모델을 찾을 수 없습니다. 설치된 모델을 확인해주세요." |
| TIMEOUT | "응답 시간이 초과되었습니다. 다시 시도해주세요." |

## UI 요구사항

### 연결 상태 표시
- 초록: 연결됨
- 빨강: 연결 끊김
- 노랑: 연결 중

### 모델 선택
- 드롭다운으로 사용 가능한 모델 표시
- 현재 선택된 모델 표시

### 생성 중 상태
- 스피너 또는 프로그레스 바
- 실시간 텍스트 출력
- 중단 버튼

## 테스트 시나리오

1. 서버 연결 확인 → 성공/실패 처리
2. 모델 목록 조회 → 배열 반환
3. 텍스트 생성 → 응답 반환
4. 스트리밍 생성 → 토큰별 콜백 호출
5. 타임아웃 → 적절한 에러 반환
6. 요청 중단 → 즉시 중단

## 구현 순서
1. OllamaClient 인터페이스 정의
2. fetch 기반 HTTP 클라이언트 구현
3. 에러 핸들링 구현
4. 스트리밍 응답 처리 구현
5. 테스트 작성 (모킹 사용)
6. UI 연동
