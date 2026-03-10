/**
 * 뷰 네비게이션 및 라우팅
 */

import { state, type AppState } from './state';
import { elements } from './domElements';
import { updateDashboard, renderModuleList, renderModuleDetail } from './renderers';

/**
 * 지정된 뷰로 이동
 */
export function navigateTo(view: AppState['currentView'], moduleId?: string): void {
  state.currentView = view;

  // Hide all views
  elements.viewDashboard.classList.remove('active');
  elements.viewModules.classList.remove('active');
  elements.viewModuleDetail.classList.remove('active');

  // Update nav tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.remove('active');
    if (tab.getAttribute('data-nav') === view) {
      tab.classList.add('active');
    }
  });

  // Show requested view
  switch (view) {
    case 'dashboard':
      elements.viewDashboard.classList.add('active');
      updateDashboard();
      break;
    case 'modules':
      elements.viewModules.classList.add('active');
      renderModuleList();
      break;
    case 'module-detail':
      if (moduleId) {
        state.currentModuleId = moduleId;
        elements.viewModuleDetail.classList.add('active');
        renderModuleDetail(moduleId);
      }
      break;
  }

  // Update sidebar active state
  updateSidebarActiveState();
}

/**
 * 사이드바 활성 모듈 표시 업데이트
 */
export function updateSidebarActiveState(): void {
  const items = elements.sidebarModuleList.querySelectorAll('.module-item');
  items.forEach(item => {
    item.classList.remove('active');
    if (item.getAttribute('data-module-id') === state.currentModuleId) {
      item.classList.add('active');
    }
  });
}
