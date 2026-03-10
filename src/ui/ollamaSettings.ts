/**
 * Ollama 설정 UI 컴포넌트
 * @description 모델 선택, temperature, top_p, top_k 설정을 위한 UI 컴포넌트
 */

import {
  getOllamaSettings,
  updateOllamaSettings,
  resetOllamaSettings,
  getAvailableModels,
  setAvailableModels,
  initializeOllamaSettings,
  SETTINGS_LIMITS,
  formatSettingValue,
  type OllamaSettingsConfig,
} from '../config/ollamaSettingsState';

// ============================================================================
// 타입 정의 (Type Definitions)
// ============================================================================

/**
 * 설정 UI 구성 요소 ID
 */
export interface OllamaSettingsUIElements {
  /** 설정 패널 컨테이너 */
  container: HTMLElement;
  /** 모델 선택 드롭다운 */
  modelSelect: HTMLSelectElement;
  /** Temperature 슬라이더 */
  temperatureSlider: HTMLInputElement;
  /** Temperature 값 표시 */
  temperatureValue: HTMLSpanElement;
  /** Top-p 슬라이더 */
  topPSlider: HTMLInputElement;
  /** Top-p 값 표시 */
  topPValue: HTMLSpanElement;
  /** Top-k 입력 */
  topKInput: HTMLInputElement;
  /** 초기화 버튼 */
  resetButton: HTMLButtonElement;
}

/**
 * 설정 변경 콜백
 */
export type OnSettingsChangeCallback = (settings: OllamaSettingsConfig) => void;

// ============================================================================
// UI 초기화 (UI Initialization)
// ============================================================================

/**
 * 설정 UI 초기화
 * @param elementIds - UI 요소 ID 매핑
 * @param onSettingsChange - 설정 변경 콜백
 * @returns 설정 UI 요소들
 */
export function initializeSettingsUI(
  elementIds: {
    container: string;
    modelSelect: string;
    temperatureSlider: string;
    temperatureValue: string;
    topPSlider: string;
    topPValue: string;
    topKInput: string;
    resetButton: string;
  },
  onSettingsChange?: OnSettingsChangeCallback
): OllamaSettingsUIElements | null {
  const container = document.getElementById(elementIds.container);
  const modelSelect = document.getElementById(elementIds.modelSelect) as HTMLSelectElement;
  const temperatureSlider = document.getElementById(elementIds.temperatureSlider) as HTMLInputElement;
  const temperatureValue = document.getElementById(elementIds.temperatureValue) as HTMLSpanElement;
  const topPSlider = document.getElementById(elementIds.topPSlider) as HTMLInputElement;
  const topPValue = document.getElementById(elementIds.topPValue) as HTMLSpanElement;
  const topKInput = document.getElementById(elementIds.topKInput) as HTMLInputElement;
  const resetButton = document.getElementById(elementIds.resetButton) as HTMLButtonElement;

  if (
    !container ||
    !modelSelect ||
    !temperatureSlider ||
    !temperatureValue ||
    !topPSlider ||
    !topPValue ||
    !topKInput ||
    !resetButton
  ) {
    console.warn('[OllamaSettingsUI] Some UI elements not found');
    return null;
  }

  const elements: OllamaSettingsUIElements = {
    container,
    modelSelect,
    temperatureSlider,
    temperatureValue,
    topPSlider,
    topPValue,
    topKInput,
    resetButton,
  };

  // 현재 설정 로드 및 UI 업데이트
  initializeOllamaSettings();
  updateUIFromSettings(elements);

  // 이벤트 리스너 설정
  setupEventListeners(elements, onSettingsChange);

  return elements;
}

// ============================================================================
// UI 업데이트 (UI Updates)
// ============================================================================

/**
 * 설정 값으로 UI 업데이트
 * @param elements - UI 요소들
 */
export function updateUIFromSettings(elements: OllamaSettingsUIElements): void {
  const settings = getOllamaSettings();

  // 모델 선택 업데이트
  if (elements.modelSelect.value !== settings.model) {
    elements.modelSelect.value = settings.model;
  }

  // Temperature 업데이트
  elements.temperatureSlider.value = String(settings.temperature);
  elements.temperatureValue.textContent = formatSettingValue(settings.temperature, 1);

  // Top-p 업데이트
  elements.topPSlider.value = String(settings.top_p);
  elements.topPValue.textContent = formatSettingValue(settings.top_p, 2);

  // Top-k 업데이트
  elements.topKInput.value = String(settings.top_k);
}

/**
 * 모델 목록으로 드롭다운 업데이트
 * @param elements - UI 요소들
 * @param models - 모델 이름 배열
 */
export function updateModelDropdown(
  elements: OllamaSettingsUIElements,
  models: string[]
): void {
  setAvailableModels(models);

  // 기존 옵션 제거
  elements.modelSelect.innerHTML = '';

  // 새 옵션 추가
  if (models.length === 0) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = '사용 가능한 모델 없음';
    option.disabled = true;
    elements.modelSelect.appendChild(option);
  } else {
    models.forEach((model) => {
      const option = document.createElement('option');
      option.value = model;
      option.textContent = model;
      elements.modelSelect.appendChild(option);
    });
  }

  // 현재 설정의 모델 선택
  const settings = getOllamaSettings();
  if (models.includes(settings.model)) {
    elements.modelSelect.value = settings.model;
  } else if (models.length > 0) {
    elements.modelSelect.value = models[0];
    updateOllamaSettings({ model: models[0] });
  }
}

// ============================================================================
// 이벤트 리스너 (Event Listeners)
// ============================================================================

/**
 * 이벤트 리스너 설정
 * @param elements - UI 요소들
 * @param onSettingsChange - 설정 변경 콜백
 */
function setupEventListeners(
  elements: OllamaSettingsUIElements,
  onSettingsChange?: OnSettingsChangeCallback
): void {
  // 모델 선택 변경
  elements.modelSelect.addEventListener('change', () => {
    const settings = updateOllamaSettings({ model: elements.modelSelect.value });
    onSettingsChange?.(settings);
  });

  // Temperature 슬라이더 변경
  elements.temperatureSlider.addEventListener('input', () => {
    const value = parseFloat(elements.temperatureSlider.value);
    elements.temperatureValue.textContent = formatSettingValue(value, 1);
    const settings = updateOllamaSettings({ temperature: value });
    onSettingsChange?.(settings);
  });

  // Top-p 슬라이더 변경
  elements.topPSlider.addEventListener('input', () => {
    const value = parseFloat(elements.topPSlider.value);
    elements.topPValue.textContent = formatSettingValue(value, 2);
    const settings = updateOllamaSettings({ top_p: value });
    onSettingsChange?.(settings);
  });

  // Top-k 입력 변경
  elements.topKInput.addEventListener('input', () => {
    const value = parseInt(elements.topKInput.value, 10);
    if (!isNaN(value)) {
      const settings = updateOllamaSettings({ top_k: value });
      // 제한된 값으로 UI 업데이트
      elements.topKInput.value = String(settings.top_k);
      onSettingsChange?.(settings);
    }
  });

  // Top-k 입력 blur 시 유효성 검사
  elements.topKInput.addEventListener('blur', () => {
    const value = parseInt(elements.topKInput.value, 10);
    if (isNaN(value) || value < SETTINGS_LIMITS.top_k.min) {
      elements.topKInput.value = String(SETTINGS_LIMITS.top_k.min);
      updateOllamaSettings({ top_k: SETTINGS_LIMITS.top_k.min });
    } else if (value > SETTINGS_LIMITS.top_k.max) {
      elements.topKInput.value = String(SETTINGS_LIMITS.top_k.max);
      updateOllamaSettings({ top_k: SETTINGS_LIMITS.top_k.max });
    }
  });

  // 초기화 버튼
  elements.resetButton.addEventListener('click', () => {
    const settings = resetOllamaSettings();
    updateUIFromSettings(elements);
    onSettingsChange?.(settings);
  });
}

// ============================================================================
// 설정 패널 토글 (Settings Panel Toggle)
// ============================================================================

/**
 * 설정 패널 토글
 * @param elements - UI 요소들
 * @param forceState - 강제 상태 설정 (true: 열기, false: 닫기)
 * @returns 새로운 표시 상태
 */
export function toggleSettingsPanel(
  elements: OllamaSettingsUIElements,
  forceState?: boolean
): boolean {
  const isVisible = elements.container.classList.contains('visible');
  const newState = forceState !== undefined ? forceState : !isVisible;

  if (newState) {
    elements.container.classList.add('visible');
  } else {
    elements.container.classList.remove('visible');
  }

  return newState;
}

/**
 * 설정 패널 표시 여부 확인
 * @param elements - UI 요소들
 * @returns 표시 여부
 */
export function isSettingsPanelVisible(elements: OllamaSettingsUIElements): boolean {
  return elements.container.classList.contains('visible');
}

// ============================================================================
// CSS 스타일 (CSS Styles)
// ============================================================================

/**
 * 설정 패널 CSS 스타일 생성
 * CSS 변수를 사용하여 디자인 시스템과 통합
 */
export function getSettingsPanelStyles(): string {
  return `
    .ollama-settings-panel {
      background: var(--bg-primary, #ffffff);
      border: 1px solid var(--gray-200, #e5e7eb);
      border-radius: var(--radius-lg, 0.75rem);
      padding: var(--space-4, 1rem);
      margin-bottom: var(--space-4, 1rem);
      display: none;
    }

    .ollama-settings-panel.visible {
      display: block;
    }

    .ollama-settings-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-4, 1rem);
      padding-bottom: var(--space-3, 0.75rem);
      border-bottom: 1px solid var(--gray-200, #e5e7eb);
    }

    .ollama-settings-title {
      font-size: var(--text-sm, 0.875rem);
      font-weight: 600;
      color: var(--gray-700, #374151);
      display: flex;
      align-items: center;
      gap: var(--space-2, 0.5rem);
    }

    .ollama-settings-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--space-4, 1rem);
    }

    @media (max-width: 768px) {
      .ollama-settings-grid {
        grid-template-columns: 1fr;
      }
    }

    .ollama-settings-field {
      display: flex;
      flex-direction: column;
      gap: var(--space-2, 0.5rem);
    }

    .ollama-settings-label {
      font-size: var(--text-xs, 0.75rem);
      font-weight: 500;
      color: var(--gray-600, #4b5563);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .ollama-settings-value {
      font-family: var(--font-mono, monospace);
      font-size: var(--text-xs, 0.75rem);
      color: var(--primary, #3b82f6);
      font-weight: 600;
    }

    .ollama-settings-select {
      padding: var(--space-2, 0.5rem) var(--space-3, 0.75rem);
      border: 1px solid var(--gray-300, #d1d5db);
      border-radius: var(--radius-md, 0.5rem);
      font-size: var(--text-sm, 0.875rem);
      background: var(--bg-primary, #ffffff);
      color: var(--gray-900, #111827);
      cursor: pointer;
      transition: border-color var(--transition-fast, 150ms);
    }

    .ollama-settings-select:hover {
      border-color: var(--primary, #3b82f6);
    }

    .ollama-settings-select:focus {
      outline: none;
      border-color: var(--primary, #3b82f6);
      box-shadow: 0 0 0 3px var(--primary-light, #dbeafe);
    }

    .ollama-settings-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 6px;
      background: var(--gray-200, #e5e7eb);
      border-radius: var(--radius-full, 9999px);
      outline: none;
      cursor: pointer;
    }

    .ollama-settings-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 18px;
      height: 18px;
      background: var(--primary, #3b82f6);
      border-radius: 50%;
      cursor: pointer;
      transition: background-color var(--transition-fast, 150ms);
    }

    .ollama-settings-slider::-webkit-slider-thumb:hover {
      background: var(--primary-hover, #2563eb);
    }

    .ollama-settings-slider::-moz-range-thumb {
      width: 18px;
      height: 18px;
      background: var(--primary, #3b82f6);
      border: none;
      border-radius: 50%;
      cursor: pointer;
    }

    .ollama-settings-input {
      padding: var(--space-2, 0.5rem) var(--space-3, 0.75rem);
      border: 1px solid var(--gray-300, #d1d5db);
      border-radius: var(--radius-md, 0.5rem);
      font-size: var(--text-sm, 0.875rem);
      font-family: var(--font-mono, monospace);
      width: 80px;
      text-align: center;
      transition: border-color var(--transition-fast, 150ms);
    }

    .ollama-settings-input:focus {
      outline: none;
      border-color: var(--primary, #3b82f6);
      box-shadow: 0 0 0 3px var(--primary-light, #dbeafe);
    }

    .ollama-settings-reset {
      font-size: var(--text-xs, 0.75rem);
      color: var(--gray-500, #6b7280);
      background: none;
      border: none;
      cursor: pointer;
      padding: var(--space-1, 0.25rem) var(--space-2, 0.5rem);
      border-radius: var(--radius-sm, 0.25rem);
      transition: all var(--transition-fast, 150ms);
    }

    .ollama-settings-reset:hover {
      background: var(--gray-100, #f3f4f6);
      color: var(--gray-700, #374151);
    }

    .ollama-settings-toggle {
      display: flex;
      align-items: center;
      gap: var(--space-2, 0.5rem);
      font-size: var(--text-sm, 0.875rem);
      color: var(--gray-600, #4b5563);
      background: var(--gray-100, #f3f4f6);
      border: none;
      border-radius: var(--radius-md, 0.5rem);
      padding: var(--space-2, 0.5rem) var(--space-3, 0.75rem);
      cursor: pointer;
      transition: all var(--transition-fast, 150ms);
      margin-bottom: var(--space-3, 0.75rem);
    }

    .ollama-settings-toggle:hover {
      background: var(--gray-200, #e5e7eb);
      color: var(--gray-800, #1f2937);
    }

    .ollama-settings-toggle.active {
      background: var(--primary-light, #dbeafe);
      color: var(--primary, #3b82f6);
    }
  `;
}

/**
 * 설정 패널 HTML 생성
 * @returns HTML 문자열
 */
export function getSettingsPanelHTML(): string {
  return `
    <button type="button" class="ollama-settings-toggle" id="ollama-settings-toggle">
      <span>Settings</span>
      <span id="ollama-settings-toggle-icon"></span>
    </button>
    <div class="ollama-settings-panel" id="ollama-settings-panel">
      <div class="ollama-settings-header">
        <div class="ollama-settings-title">
          <span>Ollama Settings</span>
        </div>
        <button type="button" class="ollama-settings-reset" id="ollama-settings-reset">
          Reset to defaults
        </button>
      </div>
      <div class="ollama-settings-grid">
        <div class="ollama-settings-field">
          <label class="ollama-settings-label" for="ollama-model-select">
            Model
          </label>
          <select class="ollama-settings-select" id="ollama-model-select">
            <option value="">Loading models...</option>
          </select>
        </div>
        <div class="ollama-settings-field">
          <label class="ollama-settings-label" for="ollama-topk-input">
            Top-k
          </label>
          <input
            type="number"
            class="ollama-settings-input"
            id="ollama-topk-input"
            min="${SETTINGS_LIMITS.top_k.min}"
            max="${SETTINGS_LIMITS.top_k.max}"
            step="${SETTINGS_LIMITS.top_k.step}"
          />
        </div>
        <div class="ollama-settings-field">
          <label class="ollama-settings-label" for="ollama-temperature-slider">
            Temperature
            <span class="ollama-settings-value" id="ollama-temperature-value">0.7</span>
          </label>
          <input
            type="range"
            class="ollama-settings-slider"
            id="ollama-temperature-slider"
            min="${SETTINGS_LIMITS.temperature.min}"
            max="${SETTINGS_LIMITS.temperature.max}"
            step="${SETTINGS_LIMITS.temperature.step}"
          />
        </div>
        <div class="ollama-settings-field">
          <label class="ollama-settings-label" for="ollama-topp-slider">
            Top-p
            <span class="ollama-settings-value" id="ollama-topp-value">0.90</span>
          </label>
          <input
            type="range"
            class="ollama-settings-slider"
            id="ollama-topp-slider"
            min="${SETTINGS_LIMITS.top_p.min}"
            max="${SETTINGS_LIMITS.top_p.max}"
            step="${SETTINGS_LIMITS.top_p.step}"
          />
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// 내보내기 (Exports)
// ============================================================================

export {
  getOllamaSettings,
  updateOllamaSettings,
  getAvailableModels,
  SETTINGS_LIMITS,
  formatSettingValue,
};
