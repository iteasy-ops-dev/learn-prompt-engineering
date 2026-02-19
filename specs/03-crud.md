# 03. 학습 기록 CRUD 명세서

## 개요
사용자의 프롬프트 학습 기록을 관리하는 CRUD 기능

## 데이터 모델

### 학습 기록
```typescript
interface LearningRecord {
  id: string;
  userId: string;

  // 학습 내용
  prompt: string;           // 사용자가 입력한 프롬프트
  response: string;         // LLM 응답
  model: string;            // 사용한 모델

  // 학습 메타데이터
  lessonId?: string;        // 연결된 학습 모듈 ID
  category: LearningCategory;
  tags: string[];

  // 평가
  rating?: number;          // 1-5 자기 평가
  notes?: string;           // 메모

  // 타임스탬프
  createdAt: Date;
  updatedAt: Date;
}

enum LearningCategory {
  BASIC = 'basic',           // 기본 프롬프트
  INSTRUCTION = 'instruction', // 지시형 프롬프트
  FEW_SHOT = 'few_shot',     // Few-shot 프롬프트
  COT = 'cot',               // Chain of Thought
  ROLEPLAY = 'roleplay',     // 역할극 프롬프트
  CUSTOM = 'custom',         // 자유 연습
}
```

## 요구사항

### 기능적 요구사항

#### Create (생성)
- 새 학습 기록 생성
- 자동 ID 생성 (UUID)
- 타임스탬프 자동 설정

#### Read (조회)
- 단일 기록 조회 (ID로)
- 전체 목록 조회 (사용자별)
- 필터링 (카테고리, 날짜, 태그)
- 검색 (프롬프트 내용)
- 페이지네이션

#### Update (수정)
- 기록 수정 (rating, notes, tags)
- updatedAt 자동 갱신

#### Delete (삭제)
- 단일 삭제
- 다중 삭제
- 삭제 확인 프롬프트

### 비기능적 요구사항
- 오프라인 지원 (IndexedDB 활용)
- 빠른 검색 (< 100ms)
- 데이터 무결성 보장

## 저장소 인터페이스

```typescript
interface LearningRecordRepository {
  // Create
  create(record: Omit<LearningRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<LearningRecord>;

  // Read
  findById(id: string): Promise<LearningRecord | null>;
  findByUserId(userId: string, options?: QueryOptions): Promise<LearningRecord[]>;
  search(userId: string, query: string): Promise<LearningRecord[]>;
  count(userId: string): Promise<number>;

  // Update
  update(id: string, updates: Partial<LearningRecord>): Promise<LearningRecord>;

  // Delete
  delete(id: string): Promise<void>;
  deleteMany(ids: string[]): Promise<void>;
}

interface QueryOptions {
  category?: LearningCategory;
  tags?: string[];
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'updatedAt' | 'rating';
  sortOrder?: 'asc' | 'desc';
}
```

## 저장소 구현

### 1단계: localStorage (MVP)
- JSON 직렬화
- 간단한 구현
- 용량 제한 (~5MB)

### 2단계: IndexedDB (확장)
- 대용량 저장
- 인덱싱 지원
- 비동기 처리

## UI 요구사항

### 기록 목록
- 카드 또는 테이블 형태
- 정렬/필터 옵션
- 검색 바
- 무한 스크롤 또는 페이지네이션

### 기록 상세
- 프롬프트/응답 전체 표시
- 평가 (별점)
- 태그 관리
- 수정/삭제 버튼

### 기록 작성
- 프롬프트 입력 후 저장
- 자동 저장 (드래프트)

## 테스트 시나리오

1. 생성 → ID 및 타임스탬프 포함 반환
2. 조회 → 올바른 데이터 반환
3. 검색 → 프롬프트 내용 기반 필터
4. 수정 → updatedAt 갱신
5. 삭제 → 데이터 제거 확인
6. 필터링 → 카테고리/날짜별 필터

## 구현 순서
1. LearningRecord 인터페이스 정의
2. localStorage 기반 Repository 구현
3. CRUD 서비스 레이어 구현
4. 테스트 작성
5. UI 컴포넌트 연동
6. (선택) IndexedDB 마이그레이션
