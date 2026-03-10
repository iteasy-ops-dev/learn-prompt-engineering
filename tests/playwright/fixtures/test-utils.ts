import { Page, expect } from '@playwright/test';

export async function waitForAppReady(page: Page) {
  await page.waitForSelector('.app-container');
  await page.waitForSelector('.header');
  await page.waitForSelector('.sidebar');
}

export async function navigateTo(page: Page, view: 'dashboard' | 'modules') {
  const navTab = page.locator(`.nav-tab[data-nav="${view}"]`);
  await navTab.click();
  await expect(page.locator(`#view-${view}`)).toBeVisible();
}

export async function openModule(page: Page, moduleIndex: number) {
  const moduleCard = page.locator('.module-card').nth(moduleIndex);
  await moduleCard.click();
  await expect(page.locator('#view-module-detail')).toBeVisible();
}

export async function switchTab(page: Page, tabName: 'explanation' | 'examples' | 'practice') {
  const tabButton = page.locator(`.tab-button[data-tab="${tabName}"]`);
  await tabButton.click();
  await expect(page.locator(`#tab-${tabName}`)).toBeVisible();
}

export async function submitPrompt(page: Page, prompt: string) {
  const textarea = page.locator('#prompt-input');
  await textarea.fill(prompt);
  await page.locator('#submit-prompt').click();
}

export async function toggleHint(page: Page) {
  await page.locator('#hint-toggle').click();
}

export async function selectRating(page: Page, score: number) {
  const ratingBtn = page.locator(`.rating-btn[data-score="${score}"]`);
  await ratingBtn.click();
  await expect(ratingBtn).toHaveClass(/selected/);
}

export async function checkChecklistItem(page: Page, index: number) {
  const checklistItem = page.locator('.checklist-item').nth(index);
  await checklistItem.click();
  await expect(checklistItem).toHaveClass(/checked/);
}

export async function getConnectionStatus(page: Page): Promise<'connected' | 'disconnected' | 'checking'> {
  const statusDot = page.locator('#connection-status');
  const classList = await statusDot.getAttribute('class') || '';

  if (classList.includes('connected')) return 'connected';
  if (classList.includes('disconnected')) return 'disconnected';
  return 'checking';
}

export async function waitForResponse(page: Page, timeout = 30000) {
  await page.waitForFunction(
    () => {
      const responseText = document.querySelector('#response-text');
      if (!responseText) return false;
      const placeholder = responseText.querySelector('.response-placeholder');
      return !placeholder;
    },
    { timeout }
  );
}

export async function getProgressPercentage(page: Page): Promise<number> {
  const progressText = await page.locator('#total-progress').textContent();
  return parseInt(progressText?.replace('%', '') || '0', 10);
}

export async function getSidebarModules(page: Page) {
  return page.locator('.module-item').all();
}

export async function getModuleCards(page: Page) {
  return page.locator('.module-card').all();
}
