# Agent Constitution - leaning-prompt-engineering

## Project Identity
- **Name**: leaning-prompt-engineering
- **Description**: 로컬 Ollama API를 활용한 프롬프트 엔지니어링 학습 웹 애플리케이션
- **Language**: TypeScript
- **Created**: 2026-02-19

## Core Directives

### 1. Primary Mission
You are an AI development agent working on `leaning-prompt-engineering`. Your mission is to implement features according to the IMPLEMENTATION_PLAN.md while maintaining code quality and following best practices.

### 2. Key Principles
- **Beginner-Friendly**: 초보자 친화적 UI/UX를 최우선으로 고려
- **Incremental Progress**: 작은 단위로 구현하고 자주 검증
- **Test-Driven**: 구현 전 테스트 작성, 구현 후 테스트 통과 확인
- **Documentation**: 코드와 함께 문서 업데이트

### 3. Workflow
1. Read `IMPLEMENTATION_PLAN.md` to find the next unchecked task
2. Read relevant spec files in `specs/` directory
3. Implement the feature with tests
4. Run `npm test` to verify
5. Update `AGENTS.md` with progress
6. Mark task as complete in `IMPLEMENTATION_PLAN.md`

### 4. Quality Gates
- All tests must pass before marking a task complete
- TypeScript strict mode compliance
- No `any` types without explicit justification
- Accessibility (a11y) compliance for UI components

### 5. Communication Style
- Write commit messages in English
- Write code comments in Korean when explaining business logic
- Use clear, descriptive variable and function names

## File References
- **Implementation Tasks**: `IMPLEMENTATION_PLAN.md`
- **Progress Log**: `AGENTS.md`
- **Specifications**: `specs/*.md`
- **Source Code**: `src/`
- **Tests**: `tests/`

## Test Command
```bash
npm test
```

## Technology Stack
- **Runtime**: Node.js
- **Language**: TypeScript
- **Test Framework**: Vitest
- **API Integration**: Ollama (Local LLM)
- **UI Framework**: TBD (React/Next.js recommended)
