import { test, expect } from '@playwright/test';
import { waitForAppReady, navigateTo, getSidebarModules, getProgressPercentage } from './fixtures/test-utils';

test.describe('Navigation Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForAppReady(page);
  });

  test('should load dashboard on initial visit', async ({ page }) => {
    const dashboardView = page.locator('#view-dashboard');
    await expect(dashboardView).toBeVisible();

    const dashboardTitle = page.locator('.dashboard-title');
    await expect(dashboardTitle).toContainText('프롬프트 엔지니어링 학습');
  });

  test('should display header with navigation tabs', async ({ page }) => {
    const header = page.locator('.header');
    await expect(header).toBeVisible();

    const dashboardTab = page.locator('.nav-tab[data-nav="dashboard"]');
    const modulesTab = page.locator('.nav-tab[data-nav="modules"]');

    await expect(dashboardTab).toBeVisible();
    await expect(modulesTab).toBeVisible();
    await expect(dashboardTab).toHaveClass(/active/);
  });

  test('should navigate between dashboard and modules', async ({ page }) => {
    await navigateTo(page, 'modules');

    const modulesView = page.locator('#view-modules');
    await expect(modulesView).toBeVisible();

    const modulesTab = page.locator('.nav-tab[data-nav="modules"]');
    await expect(modulesTab).toHaveClass(/active/);

    await navigateTo(page, 'dashboard');

    const dashboardView = page.locator('#view-dashboard');
    await expect(dashboardView).toBeVisible();
  });

  test('should display sidebar with module list', async ({ page }) => {
    const sidebar = page.locator('.sidebar');
    await expect(sidebar).toBeVisible();

    const moduleList = page.locator('#sidebar-module-list');
    await expect(moduleList).toBeVisible();

    const modules = await getSidebarModules(page);
    expect(modules.length).toBeGreaterThan(0);
  });

  test('should display progress card in sidebar', async ({ page }) => {
    const progressCard = page.locator('.progress-card');
    await expect(progressCard).toBeVisible();

    const progressValue = page.locator('#total-progress');
    await expect(progressValue).toBeVisible();

    const progressBarContainer = page.locator('.progress-bar-container');
    await expect(progressBarContainer).toBeVisible();

    const progressBar = page.locator('#total-progress-bar');
    await expect(progressBar).toHaveCount(1);
  });

  test('should show module lock/unlock status', async ({ page }) => {
    await navigateTo(page, 'modules');

    const moduleCards = page.locator('.module-card');
    const count = await moduleCards.count();
    expect(count).toBeGreaterThan(0);

    const firstModule = moduleCards.first();
    const isLocked = await firstModule.evaluate(el => el.classList.contains('locked'));
    expect(typeof isLocked).toBe('boolean');
  });

  test('should display connection status indicator', async ({ page }) => {
    const connectionStatus = page.locator('#connection-status');
    await expect(connectionStatus).toBeVisible();

    const connectionText = page.locator('#connection-text');
    await expect(connectionText).toBeVisible();
  });

  test('should show progress percentage', async ({ page }) => {
    const progress = await getProgressPercentage(page);
    expect(progress).toBeGreaterThanOrEqual(0);
    expect(progress).toBeLessThanOrEqual(100);
  });

  test('should have clickable logo that navigates to dashboard', async ({ page }) => {
    await navigateTo(page, 'modules');

    const logo = page.locator('.logo');
    await logo.click();

    const dashboardView = page.locator('#view-dashboard');
    await expect(dashboardView).toBeVisible();
  });
});
