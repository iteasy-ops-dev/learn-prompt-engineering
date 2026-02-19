#!/bin/bash
#===============================================================================
# Deploy Script - 프로덕션 배포 자동화 스크립트
#===============================================================================
# 사용법: ./scripts/deploy.sh [옵션]
# 옵션:
#   --help, -h      도움말 표시
#   --version, -v   버전 정보 표시
#   --preview       배포 전 미리보기만 실행
#   --skip-tests    테스트 건너뛰기 (권장하지 않음)
#   --clean         빌드 전 clean 실행
#   --verbose       상세 로그 출력
#===============================================================================

set -e

#-------------------------------------------------------------------------------
# 설정 (Configuration)
#-------------------------------------------------------------------------------
SCRIPT_VERSION="1.0.0"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$PROJECT_ROOT/dist"
LOG_DIR="$PROJECT_ROOT/.deploy"
LOG_FILE="$LOG_DIR/deploy_$(date +%Y%m%d_%H%M%S).log"

# 기본 옵션
SKIP_TESTS=false
CLEAN_BUILD=false
PREVIEW_ONLY=false
VERBOSE=false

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
# 유틸리티 함수
#-------------------------------------------------------------------------------
log() {
    local level=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    case $level in
        "INFO")
            echo -e "${BLUE}[$timestamp]${NC} ${GREEN}[INFO]${NC} $message"
            ;;
        "WARN")
            echo -e "${BLUE}[$timestamp]${NC} ${YELLOW}[WARN]${NC} $message"
            ;;
        "ERROR")
            echo -e "${BLUE}[$timestamp]${NC} ${RED}[ERROR]${NC} $message" >&2
            ;;
        "DEBUG")
            if [ "$VERBOSE" = true ]; then
                echo -e "${BLUE}[$timestamp]${NC} ${CYAN}[DEBUG]${NC} $message"
            fi
            ;;
    esac

    # 로그 파일에 기록
    echo "[$timestamp] [$level] $message" >> "$LOG_FILE"
}

error() {
    log "ERROR" "$1"
    exit 1
}

success() {
    echo -e "${GREEN}$1${NC}"
}

warning() {
    echo -e "${YELLOW}$1${NC}"
}

#-------------------------------------------------------------------------------
# 도움말
#-------------------------------------------------------------------------------
show_help() {
    echo ""
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}  Deploy Script v$SCRIPT_VERSION${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo ""
    echo "사용법: ./scripts/deploy.sh [옵션]"
    echo ""
    echo "옵션:"
    echo "  --help, -h      이 도움말 표시"
    echo "  --version, -v   버전 정보 표시"
    echo "  --preview       배포 전 미리보기만 실행 (빌드 + 로컬 서버)"
    echo "  --skip-tests    테스트 건너뛰기 (권장하지 않음)"
    echo "  --clean         빌드 전 clean 실행"
    echo "  --verbose       상세 로그 출력"
    echo ""
    echo "예시:"
    echo "  ./scripts/deploy.sh                # 전체 배포 프로세스 실행"
    echo "  ./scripts/deploy.sh --preview      # 미리보기만 실행"
    echo "  ./scripts/deploy.sh --clean        # clean 빌드 후 배포"
    echo ""
}

show_version() {
    echo "Deploy Script version $SCRIPT_VERSION"
}

#-------------------------------------------------------------------------------
# 인자 파싱
#-------------------------------------------------------------------------------
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            --help|-h)
                show_help
                exit 0
                ;;
            --version|-v)
                show_version
                exit 0
                ;;
            --preview)
                PREVIEW_ONLY=true
                shift
                ;;
            --skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            --clean)
                CLEAN_BUILD=true
                shift
                ;;
            --verbose)
                VERBOSE=true
                shift
                ;;
            *)
                error "알 수 없는 옵션: $1. --help 옵션으로 도움말을 확인하세요."
                ;;
        esac
    done
}

#-------------------------------------------------------------------------------
# 환경 검증
#-------------------------------------------------------------------------------
check_environment() {
    log "INFO" "환경 검증 중..."

    # Node.js 버전 확인
    if ! command -v node &> /dev/null; then
        error "Node.js가 설치되어 있지 않습니다."
    fi

    local node_version=$(node -v | cut -d'v' -f2)
    local required_version="18.0.0"

    log "DEBUG" "Node.js 버전: $node_version"

    if ! printf '%s\n%s\n' "$required_version" "$node_version" | sort -V -C; then
        error "Node.js 버전 $required_version 이상이 필요합니다. 현재: $node_version"
    fi

    # npm 확인
    if ! command -v npm &> /dev/null; then
        error "npm이 설치되어 있지 않습니다."
    fi

    # 프로젝트 디렉토리 확인
    if [ ! -f "$PROJECT_ROOT/package.json" ]; then
        error "package.json을 찾을 수 없습니다. 프로젝트 루트에서 실행해주세요."
    fi

    # NODE_ENV 설정
    export NODE_ENV=production
    log "DEBUG" "NODE_ENV: $NODE_ENV"

    success "환경 검증 완료"
}

#-------------------------------------------------------------------------------
# 의존성 설치
#-------------------------------------------------------------------------------
install_dependencies() {
    log "INFO" "의존성 확인 중..."

    if [ ! -d "$PROJECT_ROOT/node_modules" ]; then
        log "INFO" "의존성 설치 중..."
        cd "$PROJECT_ROOT" && npm ci --production=false
    else
        log "DEBUG" "node_modules 존재, 건너뛰기"
    fi

    success "의존성 준비 완료"
}

#-------------------------------------------------------------------------------
# 사전 배포 검증 (pre_deploy)
#-------------------------------------------------------------------------------
pre_deploy() {
    log "INFO" "사전 배포 검증 시작..."

    # 타입 체크
    log "INFO" "TypeScript 타입 검사 중..."
    cd "$PROJECT_ROOT" && npm run typecheck:build || error "타입 검사 실패"

    # 테스트 실행
    if [ "$SKIP_TESTS" = false ]; then
        log "INFO" "테스트 실행 중..."
        cd "$PROJECT_ROOT" && npm test || error "테스트 실패"
    else
        warning "테스트 건너뛰기 (--skip-tests 옵션 사용)"
    fi

    success "사전 검증 완료"
}

#-------------------------------------------------------------------------------
# 빌드 (build)
#-------------------------------------------------------------------------------
build() {
    log "INFO" "프로덕션 빌드 시작..."

    # Clean 빌드
    if [ "$CLEAN_BUILD" = true ]; then
        log "INFO" "clean 실행 중..."
        cd "$PROJECT_ROOT" && npm run clean
    fi

    # 프로덕션 빌드
    cd "$PROJECT_ROOT" && npm run build:prod || error "빌드 실패"

    # 빌드 결과 확인
    if [ ! -d "$BUILD_DIR" ]; then
        error "빌드 출력 디렉토리(dist)가 생성되지 않았습니다."
    fi

    success "빌드 완료"
}

#-------------------------------------------------------------------------------
# 빌드 검증 (validate)
#-------------------------------------------------------------------------------
validate() {
    log "INFO" "빌드 결과 검증 중..."

    # dist 디렉토리 확인
    if [ ! -d "$BUILD_DIR" ]; then
        error "빌드 디렉토리가 존재하지 않습니다: $BUILD_DIR"
    fi

    # 빌드 파일 수 확인
    local file_count=$(find "$BUILD_DIR" -type f | wc -l | tr -d ' ')
    log "DEBUG" "빌드 파일 수: $file_count"

    if [ "$file_count" -eq 0 ]; then
        error "빌드 출력물이 없습니다."
    fi

    # 매니페스트 파일 확인
    if [ -f "$BUILD_DIR/.vite/manifest.json" ]; then
        log "DEBUG" "매니페스트 파일 확인됨"
    fi

    # 빌드 사이즈 출력
    local total_size=$(du -sh "$BUILD_DIR" | cut -f1)
    log "INFO" "빌드 결과물 크기: $total_size"

    success "빌드 검증 완료"
}

#-------------------------------------------------------------------------------
# 미리보기
#-------------------------------------------------------------------------------
preview() {
    log "INFO" "미리보기 서버 시작..."
    echo ""
    echo -e "${CYAN}================================================${NC}"
    echo -e "${CYAN}  미리보기 서버 시작${NC}"
    echo -e "${CYAN}  URL: http://localhost:4173${NC}"
    echo -e "${CYAN}  종료: Ctrl+C${NC}"
    echo -e "${CYAN}================================================${NC}"
    echo ""

    cd "$PROJECT_ROOT" && npm run preview:prod
}

#-------------------------------------------------------------------------------
# 배포 완료 보고
#-------------------------------------------------------------------------------
deploy_complete() {
    echo ""
    echo -e "${GREEN}================================================${NC}"
    echo -e "${GREEN}  배포 준비 완료! (Deploy Complete!)${NC}"
    echo -e "${GREEN}================================================${NC}"
    echo ""
    echo "빌드 출력: $BUILD_DIR"
    echo "로그 파일: $LOG_FILE"
    echo ""
    echo "다음 단계:"
    echo "  1. npm run preview:prod  # 로컬에서 미리보기"
    echo "  2. dist 폴더를 웹 서버에 배포"
    echo ""

    log "INFO" "배포 성공적으로 완료"
}

#-------------------------------------------------------------------------------
# 메인 실행
#-------------------------------------------------------------------------------
main() {
    # 로그 디렉토리 생성
    mkdir -p "$LOG_DIR"

    echo ""
    echo -e "${CYAN}========================================${NC}"
    echo -e "${CYAN}  Deploy Script v$SCRIPT_VERSION${NC}"
    echo -e "${CYAN}  프로덕션 배포 자동화${NC}"
    echo -e "${CYAN}========================================${NC}"
    echo ""

    log "INFO" "=== 배포 프로세스 시작 ==="

    # 인자 파싱
    parse_args "$@"

    # 프로젝트 루트로 이동
    cd "$PROJECT_ROOT"

    # 1. 환경 검증
    check_environment

    # 2. 의존성 설치
    install_dependencies

    # 3. 사전 배포 검증
    pre_deploy

    # 4. 빌드
    build

    # 5. 검증
    validate

    # 6. 미리보기 또는 완료
    if [ "$PREVIEW_ONLY" = true ]; then
        preview
    else
        deploy_complete
    fi
}

# 스크립트 실행
main "$@"
