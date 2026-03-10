/**
 * UI 렌더링 함수 모듈
 * 대시보드, 사이드바, 모듈 목록, 모듈 상세, 예시, 실습, 힌트, 평가 기준 렌더링
 */

import { state } from './state';
import { elements } from './domElements';
import { escapeHtml, parseMarkdown } from './markdown';
import { progressService, hintService, getUserId } from './services';
import {
  allModules,
  getModulesByLevel,
  getModuleById,
  levelInfo,
  modulePrerequisites,
} from '../data';
import type { LearningModule } from '../module/types';
import {
  getOllamaSettings,
  formatSettingValue,
} from '../config/ollamaSettingsState';

// ===== Dashboard =====

export async function updateDashboard(): Promise<void> {
  const userId = getUserId();
  const stats = await progressService.getStatistics(userId);

  elements.statCompleted.textContent = stats.totalModulesCompleted.toString();
  elements.statAttempts.textContent = stats.totalAttempts.toString();
  elements.statAvgScore.textContent = stats.averageScore > 0
    ? stats.averageScore.toFixed(1)
    : '-';

  // Find next recommended module
  const nextModule = await findNextModule();
  if (nextModule) {
    elements.nextModuleTitle.textContent = nextModule.title;
    elements.nextModuleDesc.textContent = nextModule.description;
    elements.nextModuleCard.onclick = () => {
      // Lazy import to avoid circular dependency
      import('./navigation').then(({ navigateTo }) => navigateTo('module-detail', nextModule.id));
    };
  } else {
    elements.nextModuleTitle.textContent = '모든 모듈 완료!';
    elements.nextModuleDesc.textContent = '축하합니다. 모든 학습을 완료했습니다.';
    elements.nextModuleCard.onclick = null;
  }
}

export async function findNextModule(): Promise<LearningModule | null> {
  const userId = getUserId();
  for (const module of allModules) {
    const progress = await progressService.getProgress(userId, module.id);
    if (!progress || progress.status !== 'completed') {
      const prerequisites = modulePrerequisites[module.id] || [];
      const isLocked = await progressService.isModuleLocked(userId, module.id, prerequisites);
      if (!isLocked) {
        return module;
      }
    }
  }
  return null;
}

// ===== Sidebar =====

export async function renderSidebar(): Promise<void> {
  const userId = getUserId();
  const allProgress = await progressService.getAllProgress(userId);

  // Calculate total progress
  const completedCount = allProgress.filter(p => p.status === 'completed').length;
  const totalCount = allModules.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  elements.totalProgress.textContent = `${progressPercent}%`;
  elements.totalProgressBar.style.width = `${progressPercent}%`;

  // Render module list
  let html = '';
  for (const module of allModules) {
    const progress = await progressService.getProgress(userId, module.id);
    const prerequisites = modulePrerequisites[module.id] || [];
    const isLocked = await progressService.isModuleLocked(userId, module.id, prerequisites);
    const isCompleted = progress?.status === 'completed';

    const statusIcon = isLocked ? '🔒' : isCompleted ? '✅' : '📚';
    const classes = [
      'module-item',
      isLocked ? 'locked' : '',
      isCompleted ? 'completed' : '',
      state.currentModuleId === module.id ? 'active' : '',
    ].filter(Boolean).join(' ');

    html += `
      <li class="${classes}" data-module-id="${module.id}">
        <div class="module-icon">${statusIcon}</div>
        <div class="module-info">
          <div class="module-title">${escapeHtml(module.title)}</div>
          <div class="module-meta">Level ${module.level} • ${module.estimatedMinutes}분</div>
        </div>
      </li>
    `;
  }

  elements.sidebarModuleList.innerHTML = html;

  // Add click handlers
  elements.sidebarModuleList.querySelectorAll('.module-item').forEach(item => {
    item.addEventListener('click', async () => {
      const moduleId = item.getAttribute('data-module-id');
      if (!moduleId) return;

      const prerequisites = modulePrerequisites[moduleId] || [];
      const isLocked = await progressService.isModuleLocked(userId, moduleId, prerequisites);
      if (isLocked) return;

      const { navigateTo } = await import('./navigation');
      navigateTo('module-detail', moduleId);
    });
  });
}

// ===== Module List =====

export async function renderModuleList(): Promise<void> {
  const userId = getUserId();
  const modulesByLevel = getModulesByLevel();
  let html = '';

  for (const [level, modules] of modulesByLevel) {
    const info = levelInfo[level] || { title: `Level ${level}`, description: '' };

    html += `
      <div class="level-section">
        <div class="level-header">
          <span class="level-badge level-${level}">${info.title}</span>
          <span class="level-title">${info.description}</span>
        </div>
        <div class="modules-grid">
    `;

    for (const module of modules) {
      const progress = await progressService.getProgress(userId, module.id);
      const prerequisites = modulePrerequisites[module.id] || [];
      const isLocked = await progressService.isModuleLocked(userId, module.id, prerequisites);
      const isCompleted = progress?.status === 'completed';
      const progressPercent = progress
        ? await progressService.getModuleProgress(userId, module.id)
        : 0;

      const statusIcon = isLocked ? '🔒' : isCompleted ? '✅' : '';
      const classes = [
        'module-card',
        isLocked ? 'locked' : '',
        isCompleted ? 'completed' : '',
      ].filter(Boolean).join(' ');

      html += `
        <div class="${classes}" data-module-id="${module.id}">
          <div class="module-card-header">
            <div class="module-card-number">${module.order}</div>
            <div class="module-card-status">${statusIcon}</div>
          </div>
          <h3 class="module-card-title">${escapeHtml(module.title)}</h3>
          <p class="module-card-desc">${escapeHtml(module.description)}</p>
          <div class="module-card-footer">
            <span class="module-card-time">⏱ ${module.estimatedMinutes}분</span>
            <div class="module-card-progress">
              <div class="module-card-progress-bar" style="width: ${progressPercent}%"></div>
            </div>
          </div>
        </div>
      `;
    }

    html += '</div></div>';
  }

  elements.moduleLevels.innerHTML = html;

  // Add click handlers
  elements.moduleLevels.querySelectorAll('.module-card').forEach(card => {
    card.addEventListener('click', async () => {
      if (card.classList.contains('locked')) return;

      const moduleId = card.getAttribute('data-module-id');
      if (moduleId) {
        const { navigateTo } = await import('./navigation');
        navigateTo('module-detail', moduleId);
      }
    });
  });
}

// ===== Module Detail =====

export async function renderModuleDetail(moduleId: string): Promise<void> {
  const userId = getUserId();
  const module = getModuleById(moduleId);
  if (!module) return;

  // Start module progress if not started
  let progress = await progressService.getProgress(userId, moduleId);
  if (!progress) {
    progress = await progressService.startModule(userId, module);
    await hintService.registerModule(module);
  }

  // Update header
  elements.moduleDetailTitle.textContent = module.title;
  elements.moduleDetailLevel.textContent = `Level ${module.level}`;
  elements.moduleDetailTime.textContent = `${module.estimatedMinutes}분`;

  // Render explanation tab
  elements.explanationContent.innerHTML = parseMarkdown(module.content.explanation);

  // Render tips
  elements.tipsList.innerHTML = module.content.tips
    .map(tip => `<li>${escapeHtml(tip)}</li>`)
    .join('');

  // Render common mistakes
  elements.mistakesList.innerHTML = module.content.commonMistakes
    .map(mistake => `<li>${escapeHtml(mistake)}</li>`)
    .join('');

  // Render examples tab
  renderExamples(module);

  // Render practice tab
  renderPractice(module);

  // Reset to explanation tab
  switchTab('explanation');

  // Update sidebar
  await renderSidebar();
}

export function renderExamples(module: LearningModule): void {
  let html = '';

  for (const example of module.content.examples) {
    html += `
      <div class="example-card">
        <div class="example-header">${escapeHtml(example.title)}</div>
        <div class="example-body">
          <div class="example-prompts">
            ${example.badPrompt ? `
              <div class="example-prompt bad">
                <div class="example-prompt-label">❌ 나쁜 예</div>
                <div>${escapeHtml(example.badPrompt)}</div>
              </div>
            ` : ''}
            <div class="example-prompt good">
              <div class="example-prompt-label">✅ 좋은 예</div>
              <div>${escapeHtml(example.goodPrompt)}</div>
            </div>
          </div>
          <div class="example-explanation">
            💡 ${escapeHtml(example.explanation)}
          </div>
        </div>
      </div>
    `;
  }

  elements.examplesContainer.innerHTML = html;
}

export function renderPractice(module: LearningModule, exerciseIndex?: number): void {
  if (module.exercises.length === 0) return;

  state.currentExerciseIndex = exerciseIndex ?? 0;
  state.currentResponse = '';
  state.selfScore = null;
  state.checkedCriteria = new Set();
  state.revealedHints = 0;

  const exercise = module.exercises[state.currentExerciseIndex];

  // Render instruction
  elements.practiceInstruction.innerHTML = parseMarkdown(exercise.instruction);

  // Reset prompt input
  elements.promptInput.value = '';
  elements.promptCharCount.textContent = '0';

  // Reset response
  elements.responseText.innerHTML =
    '<span class="response-placeholder">프롬프트를 전송하면 AI 응답이 여기에 표시됩니다.</span>';
  elements.copyResponse.style.display = 'none';

  // Render hints
  renderHints(exercise.hints);

  // Render evaluation criteria
  renderEvaluationCriteria(exercise.evaluationCriteria);

  // Hide evaluation form
  elements.evaluationForm.style.display = 'none';
  elements.feedbackMessage.classList.remove('visible');
}

export function renderHints(hints: string[]): void {
  let html = '';

  for (let i = 0; i < hints.length; i++) {
    if (i < state.revealedHints) {
      html += `<div class="hint-item">${escapeHtml(hints[i])}</div>`;
    } else {
      html += `<div class="hint-item locked" data-hint-index="${i}">힌트 ${i + 1}을 보려면 클릭하세요</div>`;
    }
  }

  elements.hintContent.innerHTML = html;

  // Add click handlers for locked hints
  elements.hintContent.querySelectorAll('.hint-item.locked').forEach(item => {
    item.addEventListener('click', () => {
      const index = parseInt(item.getAttribute('data-hint-index') || '0');
      state.revealedHints = index + 1;

      const module = getModuleById(state.currentModuleId || '');
      if (module?.exercises[state.currentExerciseIndex]) {
        renderHints(module.exercises[state.currentExerciseIndex].hints);
      }
    });
  });
}

export function renderEvaluationCriteria(criteria: string[]): void {
  let html = '';

  for (let i = 0; i < criteria.length; i++) {
    const id = `criterion-${i}`;
    const isChecked = state.checkedCriteria.has(id);

    html += `
      <div class="checklist-item ${isChecked ? 'checked' : ''}" data-criterion-id="${id}">
        <div class="checklist-checkbox">${isChecked ? '✓' : ''}</div>
        <span class="checklist-label">${escapeHtml(criteria[i])}</span>
      </div>
    `;
  }

  elements.checklistGroup.innerHTML = html;

  // Add click handlers
  elements.checklistGroup.querySelectorAll('.checklist-item').forEach(item => {
    item.addEventListener('click', () => {
      const id = item.getAttribute('data-criterion-id');
      if (!id) return;

      if (state.checkedCriteria.has(id)) {
        state.checkedCriteria.delete(id);
      } else {
        state.checkedCriteria.add(id);
      }

      const module = getModuleById(state.currentModuleId || '');
      if (module?.exercises[state.currentExerciseIndex]) {
        renderEvaluationCriteria(module.exercises[state.currentExerciseIndex].evaluationCriteria);
      }
    });
  });
}

export function switchTab(tabId: string): void {
  // Update tab buttons
  document.querySelectorAll('.tab-button').forEach(btn => {
    btn.classList.remove('active');
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    }
  });

  // Update tab content
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });

  const tabContent = document.getElementById(`tab-${tabId}`);
  if (tabContent) {
    tabContent.classList.add('active');
  }
}

export function showFeedback(type: 'success' | 'warning' | 'info', message: string): void {
  elements.feedbackMessage.className = `feedback-message visible ${type}`;
  elements.feedbackMessage.textContent = message;
}

// ===== Ollama Settings UI =====

export function updateOllamaSettingsUI(): void {
  const settings = getOllamaSettings();

  // Update model select
  if (elements.ollamaModelSelect.value !== settings.model) {
    elements.ollamaModelSelect.value = settings.model;
  }

  // Update temperature
  elements.ollamaTemperatureSlider.value = String(settings.temperature);
  elements.ollamaTemperatureValue.textContent = formatSettingValue(settings.temperature, 1);

  // Update top-p
  elements.ollamaTopPSlider.value = String(settings.top_p);
  elements.ollamaTopPValue.textContent = formatSettingValue(settings.top_p, 2);

  // Update top-k
  elements.ollamaTopKInput.value = String(settings.top_k);
}
