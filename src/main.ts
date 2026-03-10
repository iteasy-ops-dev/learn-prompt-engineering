/**
 * 메인 애플리케이션 진입점
 * Prompt Engineering Learning App
 */

import { hintService } from './app/services';
import { checkConnection } from './app/connection';
import { renderSidebar, updateDashboard } from './app/renderers';
import { setupEventListeners, initializeOllamaSettingsUI } from './app/handlers';
import { allModules } from './data';

/**
 * 앱 초기화
 */
async function init(): Promise<void> {
  // Register all modules with hint service
  for (const module of allModules) {
    await hintService.registerModule(module);
  }

  // Setup event listeners
  setupEventListeners();

  // Check connection
  await checkConnection();

  // Initialize Ollama settings UI
  await initializeOllamaSettingsUI();

  // Render initial state
  await renderSidebar();
  await updateDashboard();

  // Periodic connection check
  setInterval(checkConnection, 30000);
}

// Start app
init().catch(console.error);
