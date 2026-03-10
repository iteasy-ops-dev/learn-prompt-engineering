/**
 * 이벤트 핸들러 및 프롬프트 전송 로직
 */

import { state, type AppState } from './state';
import { elements } from './domElements';
import { escapeHtml, parseMarkdown } from './markdown';
import { llmClient, progressService, getUserId } from './services';
import { checkConnection } from './connection';
import { navigateTo } from './navigation';
import {
  updateDashboard,
  renderSidebar,
  renderPractice,
  showFeedback,
  switchTab,
  updateOllamaSettingsUI,
} from './renderers';
import { getModuleById } from '../data';
import type { GenerateResponse, GenerateOptions } from '../ollama/types';
import {
  initializeOllamaSettings,
  getOllamaSettings,
  updateOllamaSettings,
  resetOllamaSettings,
  setAvailableModels,
  formatSettingValue,
} from '../config/ollamaSettingsState';

// ===== Prompt Submission =====

export async function submitPrompt(): Promise<void> {
  const prompt = elements.promptInput.value.trim();
  if (!prompt || state.isStreaming) return;

  // Check connection
  const connected = await checkConnection();
  if (!connected) return;

  state.isStreaming = true;
  state.currentResponse = '';
  elements.submitPrompt.setAttribute('disabled', 'true');
  elements.submitPrompt.innerHTML = '<span class="loading-spinner"></span>';
  elements.responseText.innerHTML = '';
  elements.responseText.classList.add('response-streaming');

  try {
    // Get settings
    const settings = getOllamaSettings();
    const model = settings.model || import.meta.env.VITE_OPENAI_DEFAULT_MODEL || 'gpt-4o-mini';

    // Build generation options
    const options: GenerateOptions = {
      temperature: settings.temperature,
      top_p: settings.top_p,
    };

    // Stream response
    await llmClient.generateStream(
      { model, prompt, options },
      (token: string) => {
        state.currentResponse += token;
        elements.responseText.textContent = state.currentResponse;
      },
      (_response: GenerateResponse) => {
        finishStreaming();
      }
    );
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
    elements.responseText.innerHTML = `<span style="color: var(--error);">오류: ${escapeHtml(errorMsg)}</span>`;
    finishStreaming();
  }
}

function finishStreaming(): void {
  state.isStreaming = false;
  elements.submitPrompt.removeAttribute('disabled');
  elements.submitPrompt.innerHTML = '<span>전송</span>';
  elements.responseText.classList.remove('response-streaming');

  if (state.currentResponse) {
    // 스트리밍 완료 후 마크다운 렌더링 적용
    elements.responseText.innerHTML = parseMarkdown(state.currentResponse);
    elements.copyResponse.style.display = 'block';
    elements.evaluationForm.style.display = 'block';

    // Record attempt
    recordAttempt();
  }
}

async function recordAttempt(): Promise<void> {
  const userId = getUserId();
  const module = getModuleById(state.currentModuleId || '');
  if (!module) return;

  const exercise = module.exercises[state.currentExerciseIndex];
  if (!exercise) return;

  try {
    await progressService.recordAttempt(
      userId,
      module.id,
      exercise.id,
      {
        prompt: elements.promptInput.value,
        response: state.currentResponse,
      }
    );

    await renderSidebar();
    await updateDashboard();
  } catch (error) {
    console.error('Failed to record attempt:', error);
  }
}

// ===== Exercise Completion =====

export async function completeExercise(): Promise<void> {
  if (state.selfScore === null) {
    showFeedback('warning', '응답을 평가해주세요. (점수를 선택한 후 완료 버튼을 눌러주세요)');
    return;
  }

  const userId = getUserId();
  const module = getModuleById(state.currentModuleId || '');
  if (!module) return;

  const exercise = module.exercises[state.currentExerciseIndex];
  if (!exercise) return;

  // Record final attempt with score
  if (state.selfScore !== null) {
    try {
      await progressService.recordAttempt(
        userId,
        module.id,
        exercise.id,
        {
          prompt: elements.promptInput.value,
          response: state.currentResponse,
          selfScore: state.selfScore,
        }
      );

      await progressService.completeExercise(userId, module.id, exercise.id);
    } catch (error) {
      console.error('Failed to complete exercise:', error);
    }
  }

  // Check if all exercises are completed
  const progress = await progressService.getProgress(userId, module.id);
  const allCompleted = progress?.exerciseProgress.every(ep => ep.completed);

  if (allCompleted) {
    await progressService.completeModule(userId, module.id);
    showFeedback('success', '🎉 축하합니다! 모듈을 완료했습니다!');
  } else {
    showFeedback('info', '✅ 연습을 완료했습니다. 다음 연습으로 이동합니다.');

    // Move to next exercise
    setTimeout(() => {
      renderPractice(module, state.currentExerciseIndex + 1);
    }, 1500);
  }

  await renderSidebar();
  await updateDashboard();
}

// ===== Settings UI =====

export async function initializeOllamaSettingsUI(): Promise<void> {
  // Initialize settings state
  initializeOllamaSettings();

  try {
    // Fetch available models from OpenAI
    const models = await llmClient.listModels();
    setAvailableModels(models);

    // Update model dropdown
    elements.ollamaModelSelect.innerHTML = '';

    if (models.length === 0) {
      const option = document.createElement('option');
      option.value = import.meta.env.VITE_OPENAI_DEFAULT_MODEL || 'gpt-4o-mini';
      option.textContent = import.meta.env.VITE_OPENAI_DEFAULT_MODEL || 'gpt-4o-mini';
      elements.ollamaModelSelect.appendChild(option);
    } else {
      models.forEach((model) => {
        const option = document.createElement('option');
        option.value = model;
        option.textContent = model;
        elements.ollamaModelSelect.appendChild(option);
      });
    }

    // Update UI from settings
    updateOllamaSettingsUI();
  } catch (error) {
    console.error('Failed to initialize settings:', error);
    // Fallback: add default model option
    elements.ollamaModelSelect.innerHTML = '';
    const option = document.createElement('option');
    option.value = import.meta.env.VITE_OPENAI_DEFAULT_MODEL || 'gpt-4o-mini';
    option.textContent = import.meta.env.VITE_OPENAI_DEFAULT_MODEL || 'gpt-4o-mini';
    elements.ollamaModelSelect.appendChild(option);
  }
}

// ===== Event Listeners =====

export function setupEventListeners(): void {
  // Navigation tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const view = tab.getAttribute('data-nav') as AppState['currentView'];
      if (view) {
        navigateTo(view);
      }
    });
  });

  // Logo
  document.querySelector('.logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo('dashboard');
  });

  // Back button
  elements.backToModules.addEventListener('click', () => {
    navigateTo('modules');
  });

  // Tab buttons
  document.querySelectorAll('.tab-button').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      if (tabId) {
        switchTab(tabId);
      }
    });
  });

  // Prompt input
  elements.promptInput.addEventListener('input', () => {
    const count = elements.promptInput.value.length;
    elements.promptCharCount.textContent = count.toString();
  });

  elements.promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitPrompt();
    }
  });

  // Submit prompt button
  elements.submitPrompt.addEventListener('click', () => {
    submitPrompt();
  });

  // Hint toggle
  elements.hintToggle.addEventListener('click', () => {
    const isVisible = elements.hintContent.classList.toggle('visible');
    elements.hintToggleText.textContent = isVisible ? '접기' : '펼치기';
  });

  // Copy response
  elements.copyResponse.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(state.currentResponse);
      elements.copyResponse.textContent = '복사됨!';
      setTimeout(() => {
        elements.copyResponse.textContent = '복사';
      }, 2000);
    } catch {
      console.error('Failed to copy');
    }
  });

  // Rating buttons
  elements.ratingGroup.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('rating-btn')) {
      state.selfScore = parseInt(target.getAttribute('data-score') || '0');

      elements.ratingGroup.querySelectorAll('.rating-btn').forEach(btn => {
        btn.classList.remove('selected');
      });
      target.classList.add('selected');
    }
  });

  // Complete exercise button
  elements.completeExercise.addEventListener('click', () => {
    completeExercise();
  });

  // Settings Toggle
  elements.ollamaSettingsToggle.addEventListener('click', () => {
    const isVisible = elements.ollamaSettingsPanel.classList.toggle('visible');
    elements.ollamaSettingsToggle.classList.toggle('active', isVisible);
  });

  // Model Select
  elements.ollamaModelSelect.addEventListener('change', () => {
    updateOllamaSettings({ model: elements.ollamaModelSelect.value });
  });

  // Temperature Slider
  elements.ollamaTemperatureSlider.addEventListener('input', () => {
    const value = parseFloat(elements.ollamaTemperatureSlider.value);
    elements.ollamaTemperatureValue.textContent = formatSettingValue(value, 1);
    updateOllamaSettings({ temperature: value });
  });

  // Top-p Slider
  elements.ollamaTopPSlider.addEventListener('input', () => {
    const value = parseFloat(elements.ollamaTopPSlider.value);
    elements.ollamaTopPValue.textContent = formatSettingValue(value, 2);
    updateOllamaSettings({ top_p: value });
  });

  // Top-k Input
  elements.ollamaTopKInput.addEventListener('input', () => {
    const value = parseInt(elements.ollamaTopKInput.value, 10);
    if (!isNaN(value)) {
      const settings = updateOllamaSettings({ top_k: value });
      elements.ollamaTopKInput.value = String(settings.top_k);
    }
  });

  // Settings Reset
  elements.ollamaSettingsReset.addEventListener('click', () => {
    resetOllamaSettings();
    updateOllamaSettingsUI();
  });
}
