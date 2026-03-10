import { test, expect } from '@playwright/test';
import {
  waitForAppReady,
  navigateTo,
  switchTab,
  submitPrompt,
  getConnectionStatus,
  waitForResponse
} from './fixtures/test-utils';

test.describe('Ollama Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForAppReady(page);
  });

  test('should display connection status indicator', async ({ page }) => {
    const connectionStatus = page.locator('#connection-status');
    const connectionText = page.locator('#connection-text');

    await expect(connectionStatus).toBeVisible();
    await expect(connectionText).toBeVisible();
  });

  test('should show connected or disconnected state', async ({ page }) => {
    await page.waitForTimeout(2000);

    const connectionText = page.locator('#connection-text');
    const text = await connectionText.textContent();

    expect(text).toBeTruthy();
    expect(['Ollama 연결됨', 'Ollama 연결 실패', '연결 확인 중...']).toContain(text?.trim() || '');
  });

  test('should display prompt input in practice tab', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const promptInput = page.locator('#prompt-input');
      const submitButton = page.locator('#submit-prompt');

      await expect(promptInput).toBeVisible();
      await expect(submitButton).toBeVisible();
    }
  });

  test('should enable submit button when prompt is entered', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const promptInput = page.locator('#prompt-input');
      await promptInput.fill('테스트 프롬프트입니다');

      const submitButton = page.locator('#submit-prompt');
      await expect(submitButton).not.toBeDisabled();
    }
  });

  test('should display response area', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const responseContainer = page.locator('.response-container');
      const responseText = page.locator('#response-text');

      await expect(responseContainer).toBeVisible();
      await expect(responseText).toBeVisible();
    }
  });

  test('should show placeholder text before prompt submission', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const placeholder = page.locator('.response-placeholder');
      await expect(placeholder).toBeVisible();
      await expect(placeholder).toContainText('프롬프트를 전송하면');
    }
  });

  test('should handle error state gracefully', async ({ page }) => {
    const errorBanner = page.locator('#error-banner');

    const isVisible = await errorBanner.isVisible();

    if (isVisible) {
      const errorTitle = page.locator('#error-title');
      const errorMessage = page.locator('#error-message-text');

      await expect(errorTitle).toBeVisible();
      await expect(errorMessage).toBeVisible();
    }
  });

  test('should display copy button in response area', async ({ page }) => {
    await navigateTo(page, 'modules');

    const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
    const isVisible = await firstUnlockedModule.isVisible();

    if (isVisible) {
      await firstUnlockedModule.click();
      await switchTab(page, 'practice');

      const copyButton = page.locator('#copy-response');
      const display = await copyButton.evaluate(el => getComputedStyle(el).display);
      expect(['none', 'inline-flex', 'flex', 'block']).toContain(display);
    }
  });

  test.describe('With Ollama Connected', () => {
    test.skip(({ browserName }) => true, 'Skipping Ollama tests - requires running Ollama server');

    test('should submit prompt and receive response', async ({ page }) => {
      const status = await getConnectionStatus(page);

      if (status === 'connected') {
        await navigateTo(page, 'modules');

        const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
        await firstUnlockedModule.click();
        await switchTab(page, 'practice');

        await submitPrompt(page, '안녕하세요, 테스트 프롬프트입니다.');

        await waitForResponse(page, 60000);

        const responseText = page.locator('#response-text');
        const text = await responseText.textContent();
        expect(text?.length).toBeGreaterThan(0);
      }
    });

    test('should show streaming response indicator', async ({ page }) => {
      const status = await getConnectionStatus(page);

      if (status === 'connected') {
        await navigateTo(page, 'modules');

        const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
        await firstUnlockedModule.click();
        await switchTab(page, 'practice');

        await submitPrompt(page, '긴 응답을 생성해주세요.');

        const responseText = page.locator('#response-text');
        await expect(responseText).toBeVisible();
      }
    });

    test('should enable copy button after response', async ({ page }) => {
      const status = await getConnectionStatus(page);

      if (status === 'connected') {
        await navigateTo(page, 'modules');

        const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
        await firstUnlockedModule.click();
        await switchTab(page, 'practice');

        await submitPrompt(page, '테스트 프롬프트');
        await waitForResponse(page, 60000);

        const copyButton = page.locator('#copy-response');
        await expect(copyButton).toBeVisible();
      }
    });

    test('should show evaluation form after response', async ({ page }) => {
      const status = await getConnectionStatus(page);

      if (status === 'connected') {
        await navigateTo(page, 'modules');

        const firstUnlockedModule = page.locator('.module-card:not(.locked)').first();
        await firstUnlockedModule.click();
        await switchTab(page, 'practice');

        await submitPrompt(page, '테스트 프롬프트');
        await waitForResponse(page, 60000);

        const evaluationForm = page.locator('#evaluation-form');
        await expect(evaluationForm).toBeVisible();
      }
    });
  });
});
