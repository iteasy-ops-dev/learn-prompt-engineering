/**
 * 안전한 DOM 요소 접근 모듈
 * 요소가 없을 경우 더미 요소를 반환하여 런타임 크래시 방지
 */

/**
 * ID로 DOM 요소를 안전하게 가져오기
 * 요소가 없으면 console.error 로그 후 더미 요소 반환
 */
function getElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    console.error(`[DOM] Element not found: #${id}`);
    return document.createElement('div') as unknown as T;
  }
  return el as T;
}

/**
 * 앱에서 사용하는 모든 DOM 요소 참조
 */
export const elements = {
  // Header
  connectionStatus: getElement('connection-status'),
  connectionText: getElement('connection-text'),

  // Sidebar
  totalProgress: getElement('total-progress'),
  totalProgressBar: getElement('total-progress-bar'),
  sidebarModuleList: getElement('sidebar-module-list'),

  // Error
  errorBanner: getElement('error-banner'),
  errorTitle: getElement('error-title'),
  errorMessageText: getElement('error-message-text'),

  // Dashboard
  viewDashboard: getElement('view-dashboard'),
  statCompleted: getElement('stat-completed'),
  statAttempts: getElement('stat-attempts'),
  statAvgScore: getElement('stat-avg-score'),
  nextModuleCard: getElement('next-module-card'),
  nextModuleTitle: getElement('next-module-title'),
  nextModuleDesc: getElement('next-module-desc'),

  // Module List
  viewModules: getElement('view-modules'),
  moduleLevels: getElement('module-levels'),

  // Module Detail
  viewModuleDetail: getElement('view-module-detail'),
  backToModules: getElement('back-to-modules'),
  moduleDetailTitle: getElement('module-detail-title'),
  moduleDetailLevel: getElement('module-detail-level'),
  moduleDetailTime: getElement('module-detail-time'),

  // Tabs
  tabExplanation: getElement('tab-explanation'),
  tabExamples: getElement('tab-examples'),
  tabPractice: getElement('tab-practice'),

  // Explanation Tab
  explanationContent: getElement('explanation-content'),
  tipsList: getElement('tips-list'),
  mistakesList: getElement('mistakes-list'),

  // Examples Tab
  examplesContainer: getElement('examples-container'),

  // Practice Tab
  practiceInstruction: getElement('practice-instruction'),
  promptInput: getElement<HTMLTextAreaElement>('prompt-input'),
  promptCharCount: getElement('prompt-char-count'),
  submitPrompt: getElement('submit-prompt'),
  hintToggle: getElement('hint-toggle'),
  hintToggleText: getElement('hint-toggle-text'),
  hintContent: getElement('hint-content'),
  responseText: getElement('response-text'),
  copyResponse: getElement('copy-response'),
  evaluationForm: getElement('evaluation-form'),
  ratingGroup: getElement('rating-group'),
  checklistGroup: getElement('checklist-group'),
  completeExercise: getElement('complete-exercise'),
  feedbackMessage: getElement('feedback-message'),

  // Ollama Settings
  ollamaSettingsToggle: getElement('ollama-settings-toggle'),
  ollamaSettingsPanel: getElement('ollama-settings-panel'),
  ollamaModelSelect: getElement<HTMLSelectElement>('ollama-model-select'),
  ollamaTemperatureSlider: getElement<HTMLInputElement>('ollama-temperature-slider'),
  ollamaTemperatureValue: getElement('ollama-temperature-value'),
  ollamaTopPSlider: getElement<HTMLInputElement>('ollama-topp-slider'),
  ollamaTopPValue: getElement('ollama-topp-value'),
  ollamaTopKInput: getElement<HTMLInputElement>('ollama-topk-input'),
  ollamaSettingsReset: getElement('ollama-settings-reset'),
};

export type AppElements = typeof elements;
