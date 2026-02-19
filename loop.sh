#!/bin/bash

# Ralph Methodology - Autonomous Development Loop
# Project: leaning-prompt-engineering
# Created: 2026-02-19

set -e

# Configuration
PROJECT_NAME="leaning-prompt-engineering"
TEST_CMD="npm test"
MAX_ITERATIONS=${1:-5}  # Default to 5 iterations if not specified

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if we're in the right directory
check_directory() {
    if [ ! -f "PROMPT.md" ] || [ ! -f "IMPLEMENTATION_PLAN.md" ]; then
        log_error "Ralph Methodology files not found. Are you in the project root?"
        exit 1
    fi
}

# Run tests
run_tests() {
    log_info "Running tests..."
    if $TEST_CMD; then
        log_success "All tests passed!"
        return 0
    else
        log_error "Tests failed!"
        return 1
    fi
}

# Check for uncompleted tasks
check_tasks() {
    local uncompleted=$(grep -c "^\- \[ \]" IMPLEMENTATION_PLAN.md 2>/dev/null || echo "0")
    echo "$uncompleted"
}

# Get next task
get_next_task() {
    grep -m 1 "^\- \[ \]" IMPLEMENTATION_PLAN.md 2>/dev/null | sed 's/^- \[ \] //' || echo "No tasks remaining"
}

# Main loop
main() {
    log_info "Starting Ralph Methodology Loop for $PROJECT_NAME"
    log_info "Maximum iterations: $MAX_ITERATIONS"
    echo ""

    check_directory

    local iteration=1
    local remaining_tasks=$(check_tasks)

    log_info "Remaining tasks: $remaining_tasks"
    echo ""

    while [ $iteration -le $MAX_ITERATIONS ] && [ "$remaining_tasks" -gt 0 ]; do
        echo "========================================"
        log_info "Iteration $iteration of $MAX_ITERATIONS"
        echo "========================================"

        # Get next task
        local next_task=$(get_next_task)
        log_info "Next task: $next_task"

        # Run tests first
        if run_tests; then
            log_success "Ready for next development cycle"
        else
            log_warning "Fix failing tests before continuing"
            log_info "Run '$TEST_CMD' to see test failures"
            exit 1
        fi

        echo ""
        log_info "Development cycle $iteration complete"
        log_info "Invoke Claude Code to work on: $next_task"
        echo ""

        # Update counters
        remaining_tasks=$(check_tasks)
        ((iteration++))

        # Pause between iterations
        if [ $iteration -le $MAX_ITERATIONS ] && [ "$remaining_tasks" -gt 0 ]; then
            log_info "Remaining tasks: $remaining_tasks"
            log_info "Continuing to next iteration in 2 seconds..."
            sleep 2
        fi
    done

    echo ""
    echo "========================================"
    if [ "$remaining_tasks" -eq 0 ]; then
        log_success "All tasks completed!"
    else
        log_info "Loop completed. Remaining tasks: $remaining_tasks"
    fi
    echo "========================================"
}

# Help message
show_help() {
    echo "Ralph Methodology - Autonomous Development Loop"
    echo ""
    echo "Usage: ./loop.sh [iterations]"
    echo ""
    echo "Arguments:"
    echo "  iterations    Number of development cycles to run (default: 5)"
    echo ""
    echo "Examples:"
    echo "  ./loop.sh        # Run 5 iterations"
    echo "  ./loop.sh 1      # Run 1 iteration"
    echo "  ./loop.sh 10     # Run 10 iterations"
    echo ""
    echo "Files:"
    echo "  PROMPT.md              - Agent constitution"
    echo "  AGENTS.md              - Learning log"
    echo "  IMPLEMENTATION_PLAN.md - Task list"
    echo ""
}

# Handle arguments
case "$1" in
    -h|--help)
        show_help
        exit 0
        ;;
    *)
        main
        ;;
esac
