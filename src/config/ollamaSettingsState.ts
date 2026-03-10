/**
 * Ollama 설정 상태 관리 모듈
 * @description 사용자 설정(모델, temperature, top_p, top_k)을 관리하고 localStorage에 저장
 */

// ============================================================================
// 타입 정의 (Type Definitions)
// ============================================================================

/**
 * Ollama 생성 설정 인터페이스
 */
export interface OllamaSettingsConfig {
  /** 선택된 모델 이름 */
  model: string;
  /** 온도 (창의성 조절, 0.0-2.0) */
  temperature: number;
  /** Top-p 샘플링 (0.0-1.0) */
  top_p: number;
  /** Top-k 샘플링 (1-100) */
  top_k: number;
}

/**
 * 설정 옵션 인터페이스 (부분 업데이트용)
 */
export interface OllamaSettingsOptions {
  model?: string;
  temperature?: number;
  top_p?: number;
  top_k?: number;
}

/**
 * 설정 유효성 검사 결과
 */
export interface OllamaSettingsValidation {
  isValid: boolean;
  errors: string[];
}

// ============================================================================
// 상수 정의 (Constants)
// ============================================================================

/** localStorage 키 */
const STORAGE_KEY = 'ollama-settings';

/** 설정 제한 값 */
export const SETTINGS_LIMITS = {
  temperature: { min: 0.0, max: 2.0, step: 0.1 },
  top_p: { min: 0.0, max: 1.0, step: 0.05 },
  top_k: { min: 1, max: 100, step: 1 },
} as const;

/** 기본 설정 값 */
export const DEFAULT_OLLAMA_SETTINGS: OllamaSettingsConfig = {
  model: 'gpt-4o-mini',
  temperature: 0.7,
  top_p: 0.9,
  top_k: 40,
};

// ============================================================================
// 상태 관리 (State Management)
// ============================================================================

/** 현재 설정 상태 (메모리) */
let currentSettings: OllamaSettingsConfig = { ...DEFAULT_OLLAMA_SETTINGS };

/** 사용 가능한 모델 목록 */
let availableModels: string[] = [];

/**
 * 설정 생성
 * @param options - 설정 옵션
 * @returns 완성된 설정 객체
 */
export function createOllamaSettingsConfig(
  options: OllamaSettingsOptions = {}
): OllamaSettingsConfig {
  return {
    model: options.model ?? DEFAULT_OLLAMA_SETTINGS.model,
    temperature: options.temperature ?? DEFAULT_OLLAMA_SETTINGS.temperature,
    top_p: options.top_p ?? DEFAULT_OLLAMA_SETTINGS.top_p,
    top_k: options.top_k ?? DEFAULT_OLLAMA_SETTINGS.top_k,
  };
}

/**
 * 현재 설정 가져오기
 * @returns 현재 설정 객체
 */
export function getOllamaSettings(): OllamaSettingsConfig {
  return { ...currentSettings };
}

/**
 * 설정 업데이트
 * @param options - 업데이트할 설정 옵션
 * @returns 업데이트된 설정 객체
 */
export function updateOllamaSettings(
  options: OllamaSettingsOptions
): OllamaSettingsConfig {
  const validation = validateOllamaSettings({
    ...currentSettings,
    ...options,
  });

  if (!validation.isValid) {
    console.warn('[OllamaSettings] Invalid settings:', validation.errors);
    // 유효하지 않은 값은 무시하고 유효한 값만 적용
    const validOptions: OllamaSettingsOptions = {};

    if (options.model !== undefined) {
      validOptions.model = options.model;
    }

    if (options.temperature !== undefined) {
      const temp = clampValue(
        options.temperature,
        SETTINGS_LIMITS.temperature.min,
        SETTINGS_LIMITS.temperature.max
      );
      validOptions.temperature = temp;
    }

    if (options.top_p !== undefined) {
      const topP = clampValue(
        options.top_p,
        SETTINGS_LIMITS.top_p.min,
        SETTINGS_LIMITS.top_p.max
      );
      validOptions.top_p = topP;
    }

    if (options.top_k !== undefined) {
      const topK = Math.round(clampValue(
        options.top_k,
        SETTINGS_LIMITS.top_k.min,
        SETTINGS_LIMITS.top_k.max
      ));
      validOptions.top_k = topK;
    }

    options = validOptions;
  }

  currentSettings = {
    ...currentSettings,
    ...options,
  };

  saveToStorage(currentSettings);
  return { ...currentSettings };
}

/**
 * 설정 초기화 (기본값으로)
 * @returns 초기화된 설정 객체
 */
export function resetOllamaSettings(): OllamaSettingsConfig {
  currentSettings = {
    ...DEFAULT_OLLAMA_SETTINGS,
    model: availableModels[0] || '',
  };
  saveToStorage(currentSettings);
  return { ...currentSettings };
}

// ============================================================================
// 모델 관리 (Model Management)
// ============================================================================

/**
 * 사용 가능한 모델 목록 설정
 * @param models - 모델 이름 배열
 */
export function setAvailableModels(models: string[]): void {
  availableModels = [...models];

  // 현재 선택된 모델이 없거나 목록에 없으면 첫 번째 모델 선택
  if (!currentSettings.model || !models.includes(currentSettings.model)) {
    if (models.length > 0) {
      currentSettings.model = models[0];
      saveToStorage(currentSettings);
    }
  }
}

/**
 * 사용 가능한 모델 목록 가져오기
 * @returns 모델 이름 배열
 */
export function getAvailableModels(): string[] {
  return [...availableModels];
}

// ============================================================================
// localStorage 관리 (Storage Management)
// ============================================================================

/**
 * localStorage에서 설정 로드
 * @returns 로드된 설정 또는 null
 */
export function loadFromStorage(): OllamaSettingsConfig | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return null;
    }

    const parsed = JSON.parse(stored) as unknown;
    if (!isOllamaSettingsConfig(parsed)) {
      console.warn('[OllamaSettings] Invalid stored settings, using defaults');
      return null;
    }

    return parsed;
  } catch (error) {
    console.error('[OllamaSettings] Failed to load settings:', error);
    return null;
  }
}

/**
 * localStorage에 설정 저장
 * @param settings - 저장할 설정
 */
export function saveToStorage(settings: OllamaSettingsConfig): void {
  try {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('[OllamaSettings] Failed to save settings:', error);
  }
}

/**
 * localStorage에서 설정 삭제
 */
export function clearStorage(): void {
  try {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('[OllamaSettings] Failed to clear settings:', error);
  }
}

/**
 * 설정 초기화 (앱 시작 시 호출)
 * localStorage에서 저장된 설정을 로드하거나 기본값 사용
 */
export function initializeOllamaSettings(): OllamaSettingsConfig {
  const stored = loadFromStorage();

  if (stored) {
    currentSettings = stored;
  } else {
    currentSettings = { ...DEFAULT_OLLAMA_SETTINGS };
  }

  return { ...currentSettings };
}

// ============================================================================
// 유효성 검사 (Validation)
// ============================================================================

/**
 * 설정 유효성 검사
 * @param settings - 검사할 설정
 * @returns 유효성 검사 결과
 */
export function validateOllamaSettings(
  settings: OllamaSettingsConfig
): OllamaSettingsValidation {
  const errors: string[] = [];

  // temperature 검사
  if (
    settings.temperature < SETTINGS_LIMITS.temperature.min ||
    settings.temperature > SETTINGS_LIMITS.temperature.max
  ) {
    errors.push(
      `temperature는 ${SETTINGS_LIMITS.temperature.min}~${SETTINGS_LIMITS.temperature.max} 사이여야 합니다.`
    );
  }

  // top_p 검사
  if (
    settings.top_p < SETTINGS_LIMITS.top_p.min ||
    settings.top_p > SETTINGS_LIMITS.top_p.max
  ) {
    errors.push(
      `top_p는 ${SETTINGS_LIMITS.top_p.min}~${SETTINGS_LIMITS.top_p.max} 사이여야 합니다.`
    );
  }

  // top_k 검사
  if (
    settings.top_k < SETTINGS_LIMITS.top_k.min ||
    settings.top_k > SETTINGS_LIMITS.top_k.max
  ) {
    errors.push(
      `top_k는 ${SETTINGS_LIMITS.top_k.min}~${SETTINGS_LIMITS.top_k.max} 사이여야 합니다.`
    );
  }

  // top_k 정수 검사
  if (!Number.isInteger(settings.top_k)) {
    errors.push('top_k는 정수여야 합니다.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * 타입 가드: OllamaSettingsConfig
 * @param obj - 검사할 객체
 * @returns 타입 일치 여부
 */
export function isOllamaSettingsConfig(obj: unknown): obj is OllamaSettingsConfig {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return false;
  }

  const candidate = obj as Record<string, unknown>;

  return (
    typeof candidate.model === 'string' &&
    typeof candidate.temperature === 'number' &&
    typeof candidate.top_p === 'number' &&
    typeof candidate.top_k === 'number'
  );
}

// ============================================================================
// 유틸리티 함수 (Utilities)
// ============================================================================

/**
 * 값을 범위 내로 제한
 * @param value - 원본 값
 * @param min - 최소값
 * @param max - 최대값
 * @returns 제한된 값
 */
function clampValue(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * 설정값 포맷팅 (UI 표시용)
 * @param value - 값
 * @param decimals - 소수점 자릿수
 * @returns 포맷팅된 문자열
 */
export function formatSettingValue(value: number, decimals: number = 2): string {
  return value.toFixed(decimals);
}
