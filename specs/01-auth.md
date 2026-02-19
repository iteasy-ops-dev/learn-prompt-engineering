# 01. 사용자 인증 명세서

## 개요
로컬 환경에서 동작하는 간단한 사용자 인증 시스템

## 요구사항

### 기능적 요구사항

#### 1. 사용자 모델
```typescript
interface User {
  id: string;
  username: string;
  createdAt: Date;
  lastLoginAt: Date;
}
```

#### 2. 로그인
- 사용자명 입력으로 로그인
- 비밀번호 없음 (로컬 학습 환경이므로 간소화)
- 새 사용자는 자동 생성
- 로그인 시 세션 생성

#### 3. 로그아웃
- 세션 삭제
- 로그인 화면으로 리다이렉트

#### 4. 세션 관리
```typescript
interface Session {
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}
```
- localStorage 기반 세션 저장
- 24시간 세션 유효 기간
- 자동 갱신 옵션

### 비기능적 요구사항
- 페이지 새로고침 시 세션 유지
- 빠른 인증 확인 (< 50ms)
- 사용자 친화적 에러 메시지

## API 인터페이스

```typescript
interface AuthService {
  login(username: string): Promise<User>;
  logout(): Promise<void>;
  getCurrentUser(): User | null;
  isAuthenticated(): boolean;
}
```

## 저장소

### localStorage 키
- `auth_user`: 현재 사용자 정보
- `auth_session`: 세션 정보
- `users`: 등록된 사용자 목록

## UI 요구사항

### 로그인 화면
- 사용자명 입력 필드
- 로그인 버튼
- "처음이신가요? 자동으로 계정이 생성됩니다" 안내 문구

### 로그아웃
- 네비게이션 바에 로그아웃 버튼
- 현재 사용자명 표시

## 테스트 시나리오

1. 새 사용자 로그인 → 사용자 생성 및 세션 생성
2. 기존 사용자 로그인 → lastLoginAt 업데이트
3. 로그아웃 → 세션 삭제, 인증 상태 false
4. 페이지 새로고침 → 세션 유지
5. 만료된 세션 → 자동 로그아웃

## 구현 순서
1. User, Session 인터페이스 정의
2. AuthService 구현
3. localStorage 연동
4. 테스트 작성
5. UI 컴포넌트 연동
