#!/bin/bash
#===============================================================================
# Ralph Loop - 자율 코딩 에이전트 루프 스크립트
#===============================================================================
# 사용법: ./loop.sh [최대_반복_횟수]
# 예시: ./loop.sh 20
#===============================================================================

set -e

#-------------------------------------------------------------------------------
# 설정 (Configuration)
#-------------------------------------------------------------------------------
# Claude CLI 경로 - 환경에 맞게 수정하세요
CLAUDE_CMD="${CLAUDE_CMD:-/Users/banhun/.claude/local/claude}"

# 테스트 명령 - 언어에 맞게 수정하세요
# Go:        TEST_CMD="go test ./..."
# Python:    TEST_CMD="pytest -v"
# TypeScript: TEST_CMD="npm test"
# Rust:      TEST_CMD="cargo test"
TEST_CMD="${TEST_CMD:-echo 'No test command configured'}"

# 루프 설정
MAX_ITERATIONS=${1:-15}
ITERATION=0
CONSECUTIVE_FAILURES=0
MAX_CONSECUTIVE_FAILURES=3

# 로그 설정
LOG_DIR=".ralph"
LOG_FILE="$LOG_DIR/activity.log"

#-------------------------------------------------------------------------------
# 색상 정의
#-------------------------------------------------------------------------------
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

#-------------------------------------------------------------------------------
# 초기화
#-------------------------------------------------------------------------------
mkdir -p "$LOG_DIR"

log() {
    local level=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "[$timestamp] [$level] $message" | tee -a "$LOG_FILE"
}

#-------------------------------------------------------------------------------
# 배너
#-------------------------------------------------------------------------------
echo -e "${CYAN}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║              🤖 RALPH METHODOLOGY - Autonomous Loop           ║"
echo "║                   \"멍청하지만 끈질기게\"                        ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

log "INFO" "=== Ralph Loop Started (Max iterations: $MAX_ITERATIONS) ==="
log "INFO" "Test command: $TEST_CMD"

#-------------------------------------------------------------------------------
# 프롬프트 구성 함수
#-------------------------------------------------------------------------------
build_prompt() {
    echo "아래 컨텍스트를 읽고 지시에 따라 작업을 수행하세요."
    echo ""
    echo "=============================================="
    echo "## PROMPT.md (에이전트 헌법)"
    echo "=============================================="
    cat PROMPT.md 2>/dev/null || echo "(PROMPT.md 없음)"

    echo ""
    echo "=============================================="
    echo "## AGENTS.md (학습된 교훈)"
    echo "=============================================="
    cat AGENTS.md 2>/dev/null || echo "(AGENTS.md 없음)"

    echo ""
    echo "=============================================="
    echo "## specs/ (요구사항 명세)"
    echo "=============================================="
    for spec_file in specs/*.md; do
        if [ -f "$spec_file" ]; then
            echo "--- $spec_file ---"
            cat "$spec_file"
            echo ""
        fi
    done

    echo ""
    echo "=============================================="
    echo "## IMPLEMENTATION_PLAN.md (현재 작업 목록)"
    echo "=============================================="
    cat IMPLEMENTATION_PLAN.md 2>/dev/null || echo "(IMPLEMENTATION_PLAN.md 없음)"

    echo ""
    echo "=============================================="
    echo "## 지시사항"
    echo "=============================================="
    cat << 'INSTRUCTIONS'
1. IMPLEMENTATION_PLAN.md에서 첫 번째 `[ ]` 작업을 찾아 수행하세요
2. 테스트를 먼저 작성하고, 구현한 뒤, 테스트로 검증하세요
3. 테스트가 통과하면:
   - IMPLEMENTATION_PLAN.md에서 해당 작업을 `[x]`로 표시
   - 변경 사항을 git commit (메시지: feat: 또는 fix:)
4. 오류가 발생하면 AGENTS.md에 교훈을 기록하세요
5. 모든 작업이 완료되면 IMPLEMENTATION_PLAN.md 맨 아래에 `ALL_TASKS_COMPLETE`를 추가하세요

⚠️ 중요: 한 번에 하나의 작업만 수행하세요!
INSTRUCTIONS
}

#-------------------------------------------------------------------------------
# 메인 루프
#-------------------------------------------------------------------------------
while [ $ITERATION -lt $MAX_ITERATIONS ]; do
    ITERATION=$((ITERATION + 1))

    echo ""
    echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${YELLOW}  🔄 Loop Iteration: $ITERATION / $MAX_ITERATIONS${NC}"
    echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

    log "INFO" "=== Loop Iteration $ITERATION ==="

    # 완료 조건 확인 (줄 시작의 마커만 감지)
    if grep -q "^ALL_TASKS_COMPLETE" IMPLEMENTATION_PLAN.md 2>/dev/null; then
        echo -e "${GREEN}✅ 모든 작업이 완료되었습니다!${NC}"
        log "INFO" "All tasks completed. Exiting loop."
        break
    fi

    # 현재 미완료 작업 표시
    echo -e "${BLUE}📋 현재 미완료 작업:${NC}"
    grep -n "\[ \]" IMPLEMENTATION_PLAN.md 2>/dev/null | head -3 || echo "  (없음)"
    echo ""

    # Ralph 실행 (Claude CLI 호출)
    log "INFO" "Invoking Claude agent..."

    PROMPT=$(build_prompt)
    ITERATION_LOG="$LOG_DIR/iteration_${ITERATION}.log"

    # Claude 실행 - 핵심!
    # -p: print mode (헤드리스)
    # --dangerously-skip-permissions: 권한 확인 스킵
    if echo "$PROMPT" | "$CLAUDE_CMD" -p --dangerously-skip-permissions > "$ITERATION_LOG" 2>&1; then
        echo -e "${GREEN}✅ Claude 실행 완료${NC}"
        log "INFO" "Claude execution completed successfully"
        CONSECUTIVE_FAILURES=0

        # 테스트 실행 (TEST_CMD가 설정된 경우)
        if [ "$TEST_CMD" != "echo 'No test command configured'" ]; then
            echo -e "${BLUE}🧪 테스트 실행 중...${NC}"
            if eval "$TEST_CMD" >> "$ITERATION_LOG" 2>&1; then
                echo -e "${GREEN}✅ 테스트 통과${NC}"
                log "INFO" "Tests passed"
            else
                echo -e "${YELLOW}⚠️ 테스트 실패${NC}"
                log "WARN" "Tests failed"
            fi
        fi
    else
        echo -e "${RED}❌ Claude 실행 실패${NC}"
        log "ERROR" "Claude execution failed"
        CONSECUTIVE_FAILURES=$((CONSECUTIVE_FAILURES + 1))

        # 회로 차단기 (Circuit Breaker)
        if [ $CONSECUTIVE_FAILURES -ge $MAX_CONSECUTIVE_FAILURES ]; then
            echo -e "${RED}🚨 연속 실패 횟수 초과 ($MAX_CONSECUTIVE_FAILURES회). 루프 중단.${NC}"
            log "ERROR" "Circuit breaker triggered. Too many consecutive failures."
            break
        fi
    fi

    # Git 상태 확인
    if [ -n "$(git status --porcelain 2>/dev/null)" ]; then
        echo -e "${BLUE}📝 변경된 파일:${NC}"
        git status --short
    fi

    # 백오프 (API 속도 제한 방지)
    echo -e "${BLUE}⏳ 다음 루프까지 대기 중... (3초)${NC}"
    sleep 3
done

#-------------------------------------------------------------------------------
# 최종 보고서
#-------------------------------------------------------------------------------
echo ""
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  📊 최종 보고서${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
echo -e "  총 반복 횟수: $ITERATION"
echo -e "  완료된 작업: $(grep -c "\[x\]" IMPLEMENTATION_PLAN.md 2>/dev/null || echo 0)"
echo -e "  미완료 작업: $(grep -c "\[ \]" IMPLEMENTATION_PLAN.md 2>/dev/null || echo 0)"
echo ""

# Git 로그 (최근 커밋)
echo -e "${BLUE}📜 최근 커밋:${NC}"
git --no-pager log --oneline -5 2>/dev/null || echo "  (커밋 없음)"

log "INFO" "=== Ralph Loop Ended (Total iterations: $ITERATION) ==="
