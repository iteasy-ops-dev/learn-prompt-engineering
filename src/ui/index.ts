/**
 * UI 모듈 - 디자인 시스템 및 컴포넌트
 *
 * @module ui
 */

// 디자인 시스템
export {
  // 색상
  colors,
  primaryColors,
  statusColors,
  neutralColors,
  backgroundColors,

  // 타이포그래피
  typography,
  fontFamily,
  fontSize,
  lineHeight,
  fontWeight,

  // 간격
  spacing,

  // 브레이크포인트
  breakpoints,

  // 트랜지션
  transitions,

  // 그림자
  shadows,

  // 테두리 반경
  borderRadius,

  // 레이아웃
  layout,

  // 컴포넌트 기본값
  componentDefaults,

  // 접근성
  focusRing,
  a11y,

  // 유틸리티 함수
  getCssVariable,
  generateCssVariables,
  getResponsiveValue,

  // 전체 토큰
  designTokens,
} from './designSystem';

// 레이아웃 컴포넌트
export {
  // 헤더
  createHeaderConfig,

  // 사이드바
  createSidebarConfig,
  getSidebarState,

  // 메인 콘텐츠
  createMainContentConfig,
  calculateContentWidth,

  // 푸터
  createFooterConfig,

  // 페이지 레이아웃
  createPageLayoutConfig,
  getLayoutStyles,

  // 그리드
  createGridConfig,

  // 컨테이너
  createContainerConfig,
} from './layout';

// 디자인 시스템 타입 내보내기
export type {
  Colors,
  Typography,
  Spacing,
  Breakpoints,
  BreakpointKey,
  Transitions,
  Shadows,
  BorderRadius,
  Layout,
  ComponentDefaults,
  FocusRing,
  A11y,
  DesignTokens,
} from './designSystem';

// 레이아웃 타입 내보내기
export type {
  NavItem,
  LogoConfig,
  UserConfig,
  LinkConfig,
  ResponsivePadding,
  ResponsiveColumns,
  ResponsiveBreakpoints,
  HeaderConfig,
  HeaderOptions,
  SidebarConfig,
  SidebarOptions,
  SidebarState,
  SidebarStateOptions,
  MainContentConfig,
  MainContentOptions,
  ContentWidthOptions,
  FooterConfig,
  FooterOptions,
  PageLayoutConfig,
  PageLayoutOptions,
  LayoutStyles,
  LayoutStylesOptions,
  GridConfig,
  GridOptions,
  ContainerSize,
  ContainerConfig,
  ContainerOptions,
} from './layout';

// 프롬프트 입력 컴포넌트
export {
  createPromptInputConfig,
  createPromptInputState,
  updatePromptInputState,
  getCharacterCount,
  validatePromptInput,
  getSubmitShortcutLabel,
  detectPlatform,
  getPromptInputAriaLabel,
  getPromptInputAriaDescribedBy,
  getPromptInputStyleClasses,
  isSubmitShortcut,
  formatCharacterCount,
  calculateTextareaHeight,
} from './promptInput';

// 프롬프트 입력 타입 내보내기
export type {
  PromptInputConfig,
  PromptInputConfigOptions,
  PromptInputState,
  PromptInputStateOptions,
  PromptInputStateUpdate,
  CharacterCountInfo,
  PromptInputValidation,
  PlatformType,
  PromptInputStyleClasses,
  PromptInputEventHandlers,
} from './promptInput';

// 응답 표시 컴포넌트
export {
  createResponseDisplayConfig,
  createResponseDisplayState,
  updateResponseDisplayState,
  getResponseMetadata,
  formatDuration,
  extractCodeBlocks,
  getResponseDisplayAriaLabel,
  getResponseDisplayAriaDescribedBy,
  getResponseDisplayStyleClasses,
  getEmptyStateMessage,
  copyToClipboard,
  formatMetadataDisplay,
  isResponseEmpty,
  getContainerStyle,
} from './responseDisplay';

// 응답 표시 타입 내보내기
export type {
  ResponseDisplayConfig,
  ResponseDisplayConfigOptions,
  ResponseDisplayState,
  ResponseDisplayStateOptions,
  ResponseDisplayStateUpdate,
  ResponseMetadata,
  CodeBlock,
  EmptyStateMessage,
  CopyResult,
  ResponseDisplayStyleClasses,
  ResponseDisplayEventHandlers,
} from './responseDisplay';

// 진행률 컴포넌트
export {
  createProgressConfig,
  createProgressState,
  updateProgressState,
  calculatePercentage,
  getProgressAriaLabel,
  getProgressAriaDescribedBy,
  getProgressStyleClasses,
  formatProgressLabel,
  getProgressStatusMessage,
  getProgressColor,
  getProgressBarStyle,
  getProgressTrackStyle,
} from './progress';

// 진행률 타입 내보내기
export type {
  ProgressStatus,
  ProgressVariant,
  ProgressSize,
  ProgressConfig,
  ProgressConfigOptions,
  ProgressState,
  ProgressStateOptions,
  ProgressStateUpdate,
  ProgressLabelOptions,
  ProgressStyleClasses,
} from './progress';

// 피드백/알림 (Toast) 컴포넌트
export {
  createToastConfig,
  createToastState,
  updateToastState,
  createToastManager,
  addToast,
  removeToast,
  clearAllToasts,
  getToastAriaLabel,
  getToastAriaLive,
  getToastStyleClasses,
  getToastIconName,
  getToastColor,
  getToastPosition,
  isToastVisible,
  shouldAutoHide,
  calculateAutoHideDuration,
  getToastContainerStyle,
  getToastItemStyle,
} from './toast';

// Toast 타입 내보내기
export type {
  ToastType,
  ToastPosition,
  ToastStackDirection,
  ToastAction,
  ToastConfig,
  ToastConfigOptions,
  ToastState,
  ToastStateOptions,
  ToastStateUpdate,
  ToastManagerState,
  ToastStyleClasses,
} from './toast';

// 접근성 검증 유틸리티
export {
  // 색상 대비
  hexToRgb,
  calculateRelativeLuminance,
  calculateContrastRatio,
  validateColorContrast,
  WCAG_AA_NORMAL_TEXT_CONTRAST,
  WCAG_AA_LARGE_TEXT_CONTRAST,
  WCAG_AAA_NORMAL_TEXT_CONTRAST,
  WCAG_AAA_LARGE_TEXT_CONTRAST,
  // ARIA 검증
  isValidAriaRole,
  isValidAriaLive,
  validateAriaAttributes,
  VALID_ARIA_ROLES,
  VALID_ARIA_LIVE_VALUES,
  // 터치 타겟
  validateTouchTargetSize,
  MINIMUM_TOUCH_TARGET_SIZE,
  // 포커스
  createFocusIndicatorStyle,
  isFocusableElement,
  DEFAULT_FOCUS_INDICATOR,
  // 폼 접근성
  createFormFieldAriaProps,
  createFormLabelProps,
  // 종합 검증
  validateComponentA11y,
  // 헬퍼
  getScreenReaderOnlyStyle,
  getSkipLinkStyle,
  prefersReducedMotion,
  prefersDarkMode,
} from './a11y';

// 접근성 타입 내보내기
export type {
  A11yValidationResult,
  A11yError,
  A11yWarning,
  A11yCheck,
  A11yErrorCode,
  ContrastResult,
  AriaValidationResult,
  TouchTargetResult,
  FocusIndicatorConfig,
  FormFieldA11yConfig,
  ComponentA11yConfig,
} from './a11y';

// 에러 바운더리
export {
  // 설정
  createErrorBoundaryConfig,
  createFallbackUIConfig,
  // 상태 관리
  createErrorBoundaryState,
  captureError,
  resetError,
  dismissError,
  // 에러 정보
  createErrorInfo,
  // 분류
  classifyError,
  getErrorSeverity,
  determineRecoveryStrategy,
  // 복구
  isRecoverable,
  shouldRetry,
  shouldReportError,
  getRecoveryActions,
  // UI
  getFallbackUIConfig,
  getErrorTitle,
  getErrorDescription,
  // 로깅
  createErrorLogEntry,
  getErrorHistory,
  clearErrorHistory,
  formatErrorForLogging,
  formatErrorStack,
  // 접근성
  getErrorAriaLabel,
  getErrorAriaLive,
  // 스타일
  getErrorContainerStyle,
  getErrorTitleStyle,
  getErrorDescriptionStyle,
  getRecoveryButtonStyle,
} from './errorBoundary';

// 에러 바운더리 타입 내보내기
export type {
  ErrorSeverity,
  ErrorType,
  ErrorRecoveryStrategy,
  ErrorInfo,
  ErrorClassification,
  RecoveryAction,
  ErrorBoundaryConfig,
  ErrorBoundaryConfigOptions,
  ErrorBoundaryState,
  FallbackUIConfig,
  FallbackUIConfigOptions,
  ErrorLogEntry,
  ResetOptions,
} from './errorBoundary';

// 로딩 상태 처리 컴포넌트
export {
  // 설정
  createLoadingConfig,
  DEFAULT_LOADING_CONFIG,

  // 상태 관리
  createLoadingState,
  updateLoadingState,
  startLoading,
  stopLoading,
  setLoadingProgress,
  setLoadingError,
  clearLoadingError,

  // 유틸리티
  calculateDelayedVisibility,
  getLoadingMessage,
  estimateRemainingTime,
  formatRemainingTime,
  canShowLoading,
  getDefaultMessageForType,
  getLoadingStatusSummary,

  // 스타일
  getLoadingStyleClasses,
  getSpinnerStyle,
  getLoadingProgressBarStyle,
  getSkeletonStyle,
  getLoadingProgressTrackStyle,
  getStreamingIndicatorStyle,
  getLoadingKeyframes,

  // 접근성
  getLoadingAriaLabel,
  getLoadingAriaLive,
  getLoadingAriaValueNow,
  getLoadingAriaProps,
} from './loading';

// 로딩 타입 내보내기
export type {
  LoadingType,
  LoadingSize,
  LoadingConfig,
  LoadingConfigOptions,
  LoadingState,
  LoadingStateOptions,
  LoadingStateUpdate,
  LoadingStyleClasses,
  LoadingEventHandlers,
} from './loading';

// Ollama 설정 컴포넌트
export {
  initializeSettingsUI,
  updateUIFromSettings,
  updateModelDropdown,
  toggleSettingsPanel,
  isSettingsPanelVisible,
  getSettingsPanelStyles,
  getSettingsPanelHTML,
  getOllamaSettings,
  updateOllamaSettings,
  getAvailableModels,
  SETTINGS_LIMITS,
  formatSettingValue,
} from './ollamaSettings';

// Ollama 설정 타입 내보내기
export type {
  OllamaSettingsUIElements,
  OnSettingsChangeCallback,
} from './ollamaSettings';
