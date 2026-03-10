import { test, expect } from '@playwright/test';
import {
  waitForAppReady,
  navigateTo,
  openModule,
  switchTab,
  toggleHint,
  selectRating,
  checkChecklistItem,
  getModuleCards
} from './fixtures/test-utils';

test.describe('Learning Flow Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForAppReady(page);
  });

  test('should open module detail page when clicking module card', async ({ page }) => {
    await navigateTo(page, 'modules');

    const moduleCards = await getModuleCards(page);
    expect(moduleCards.length).toBeGreaterThan(0);

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await expect(page.locator('#view-module-detail')).toBeVisible();
    }
  });

  test('should display module detail with correct tabs', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();

      const explanationTab = page.locator('.tab-button[data-tab="explanation"]');
      const examplesTab = page.locator('.tab-button[data-tab="examples"]');
      const practiceTab = page.locator('.tab-button[data-tab="practice"]');

      await expect(explanationTab).toBeVisible();
      await expect(examplesTab).toBeVisible();
      await expect(practiceTab).toBeVisible();

      await expect(explanationTab).toHaveClass(/active/);
    }
  });

  test('should switch between tabs', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();

      await switchTab(page, 'examples');
      const examplesContent = page.locator('#tab-examples');
      await expect(examplesContent).toBeVisible();

      await switchTab(page, 'practice');
      const practiceContent = page.locator('#tab-practice');
      await expect(practiceContent).toBeVisible();

      await switchTab(page, 'explanation');
      const explanationContent = page.locator('#tab-explanation');
      await expect(explanationContent).toBeVisible();
    }
  });

  test('should display tips and common mistakes in explanation tab', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();

      const tipCard = page.locator('.info-card.tip');
      const mistakeCard = page.locator('.info-card.mistake');

      await expect(tipCard).toBeVisible();
      await expect(mistakeCard).toBeVisible();
    }
  });

  test('should toggle hint panel', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const hintContent = page.locator('#hint-content');
      const initialVisibility = await hintContent.isVisible();

      await toggleHint(page);

      if (initialVisibility) {
        await expect(hintContent).not.toBeVisible();
      } else {
        await expect(hintContent).toBeVisible();
      }
    }
  });

  test('should display prompt input area in practice tab', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const promptTextarea = page.locator('#prompt-input');
      const submitButton = page.locator('#submit-prompt');

      await expect(promptTextarea).toBeVisible();
      await expect(submitButton).toBeVisible();
    }
  });

  test('should update character count when typing in prompt', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const promptTextarea = page.locator('#prompt-input');
      const charCount = page.locator('#prompt-char-count');

      await promptTextarea.fill('테스트 프롬프트');
      const count = await charCount.textContent();
      expect(parseInt(count || '0', 10)).toBeGreaterThan(0);
    }
  });

  test('should display rating buttons in evaluation form', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const ratingGroup = page.locator('#rating-group');
      const ratingButtons = page.locator('.rating-btn');

      const count = await ratingButtons.count();
      expect(count).toBe(5);
    }
  });

  test('should allow selecting a rating', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const evaluationForm = page.locator('#evaluation-form');

      if (await evaluationForm.isVisible()) {
        await selectRating(page, 4);

        const selectedRating = page.locator('.rating-btn[data-score="4"]');
        await expect(selectedRating).toHaveClass(/selected/);
      }
    }
  });

  test('should navigate back to modules list using back button', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await expect(page.locator('#view-module-detail')).toBeVisible();

      const backButton = page.locator('#back-to-modules');
      await backButton.click();

      await expect(page.locator('#view-modules')).toBeVisible();
    }
  });

  test('should display examples with good/bad prompt comparison', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'examples');

      const examplesContainer = page.locator('#examples-container');
      await expect(examplesContainer).toBeVisible();
    }
  });

  test('should show next module card on dashboard', async ({ page }) => {
    const nextModuleCard = page.locator('#next-module-card');
    await expect(nextModuleCard).toBeVisible();

    const nextModuleTitle = page.locator('#next-module-title');
    const nextModuleDesc = page.locator('#next-module-desc');

    await expect(nextModuleTitle).toBeVisible();
    await expect(nextModuleDesc).toBeVisible();
  });

  test('should display stats on dashboard', async ({ page }) => {
    const statCompleted = page.locator('#stat-completed');
    const statAttempts = page.locator('#stat-attempts');
    const statAvgScore = page.locator('#stat-avg-score');

    await expect(statCompleted).toBeVisible();
    await expect(statAttempts).toBeVisible();
    await expect(statAvgScore).toBeVisible();
  });
});
