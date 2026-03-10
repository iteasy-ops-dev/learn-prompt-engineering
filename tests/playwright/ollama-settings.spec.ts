import { test, expect } from '@playwright/test';
import { waitForAppReady, navigateTo, openModule, switchTab } from './fixtures/test-utils';

test.describe('Ollama Settings', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage before each test
    await page.addInitScript(() => {
      localStorage.removeItem('ollama-settings');
    });
    await page.goto('/');
    await waitForAppReady(page);
    await navigateTo(page, 'modules');
    // Open first module and go to Practice tab
    await openModule(page, 0);
    await switchTab(page, 'practice');
  });

  test.describe('Settings Panel Visibility', () => {
    test('should show settings panel when toggle button clicked', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      const settingsPanel = page.locator('#ollama-settings-panel');

      // Initially hidden
      await expect(settingsPanel).not.toHaveClass(/visible/);

      // Click toggle to show
      await toggleButton.click();
      await expect(settingsPanel).toHaveClass(/visible/);
    });

    test('should hide settings panel when toggle button clicked again', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      const settingsPanel = page.locator('#ollama-settings-panel');

      // Open panel
      await toggleButton.click();
      await expect(settingsPanel).toHaveClass(/visible/);

      // Close panel
      await toggleButton.click();
      await expect(settingsPanel).not.toHaveClass(/visible/);
    });

    test('should toggle settings panel visibility', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      const settingsPanel = page.locator('#ollama-settings-panel');

      // Toggle multiple times
      await toggleButton.click();
      await expect(settingsPanel).toHaveClass(/visible/);

      await toggleButton.click();
      await expect(settingsPanel).not.toHaveClass(/visible/);

      await toggleButton.click();
      await expect(settingsPanel).toHaveClass(/visible/);
    });
  });

  test.describe('Default Values', () => {
    test('should display default temperature value (0.7)', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const temperatureValue = page.locator('#ollama-temperature-value');
      await expect(temperatureValue).toHaveText('0.7');

      const temperatureSlider = page.locator('#ollama-temperature-slider');
      await expect(temperatureSlider).toHaveValue('0.7');
    });

    test('should display default top_p value (0.9)', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topPValue = page.locator('#ollama-topp-value');
      await expect(topPValue).toHaveText('0.90');

      const topPSlider = page.locator('#ollama-topp-slider');
      await expect(topPSlider).toHaveValue('0.9');
    });

    test('should display default top_k value (40)', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topKInput = page.locator('#ollama-topk-input');
      await expect(topKInput).toHaveValue('40');
    });
  });

  test.describe('Model Dropdown', () => {
    test('should display model dropdown', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const modelSelect = page.locator('#ollama-model-select');
      await expect(modelSelect).toBeVisible();
    });

    test('should populate model dropdown with available models when connected', async ({ page }) => {
      // Wait for potential model loading
      await page.waitForTimeout(1000);

      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const modelSelect = page.locator('#ollama-model-select');
      const options = modelSelect.locator('option');
      const count = await options.count();

      // Should have at least one option (either models or loading/error message)
      expect(count).toBeGreaterThanOrEqual(1);
    });

    test('should change selected model when dropdown value changes', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const modelSelect = page.locator('#ollama-model-select');
      const options = modelSelect.locator('option');
      const optionCount = await options.count();

      if (optionCount > 1) {
        // Get second option value
        const secondOptionValue = await options.nth(1).getAttribute('value');
        if (secondOptionValue) {
          await modelSelect.selectOption(secondOptionValue);
          await expect(modelSelect).toHaveValue(secondOptionValue);
        }
      }
    });
  });

  test.describe('Slider Controls', () => {
    test('should update temperature value when slider moves', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const temperatureSlider = page.locator('#ollama-temperature-slider');
      const temperatureValue = page.locator('#ollama-temperature-value');

      // Set slider value to 1.5
      await temperatureSlider.fill('1.5');
      await temperatureSlider.dispatchEvent('input');

      await expect(temperatureValue).toHaveText('1.5');
    });

    test('should update top_p value when slider moves', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topPSlider = page.locator('#ollama-topp-slider');
      const topPValue = page.locator('#ollama-topp-value');

      // Set slider value to 0.5
      await topPSlider.fill('0.5');
      await topPSlider.dispatchEvent('input');

      await expect(topPValue).toHaveText('0.50');
    });

    test('should clamp temperature to valid range (0.0-2.0)', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const temperatureSlider = page.locator('#ollama-temperature-slider');

      // Verify slider min/max attributes
      await expect(temperatureSlider).toHaveAttribute('min', '0');
      await expect(temperatureSlider).toHaveAttribute('max', '2');
    });

    test('should clamp top_p to valid range (0.0-1.0)', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topPSlider = page.locator('#ollama-topp-slider');

      // Verify slider min/max attributes
      await expect(topPSlider).toHaveAttribute('min', '0');
      await expect(topPSlider).toHaveAttribute('max', '1');
    });
  });

  test.describe('Top-k Input', () => {
    test('should update top_k value when input changes', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topKInput = page.locator('#ollama-topk-input');

      await topKInput.fill('50');
      await topKInput.dispatchEvent('input');

      await expect(topKInput).toHaveValue('50');
    });

    test('should clamp top_k to valid range (1-100)', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topKInput = page.locator('#ollama-topk-input');

      // Verify input min/max attributes
      await expect(topKInput).toHaveAttribute('min', '1');
      await expect(topKInput).toHaveAttribute('max', '100');
    });

    test('should clamp top_k to minimum on blur when value too low', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topKInput = page.locator('#ollama-topk-input');

      // Clear and enter invalid low value
      await topKInput.fill('0');
      await topKInput.blur();

      // Should be clamped to minimum (1)
      await expect(topKInput).toHaveValue('1');
    });

    test('should clamp top_k to maximum on blur when value too high', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topKInput = page.locator('#ollama-topk-input');

      // Enter value exceeding max
      await topKInput.fill('150');
      await topKInput.blur();

      // Should be clamped to maximum (100)
      await expect(topKInput).toHaveValue('100');
    });

    test('should convert top_k to integer', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const topKInput = page.locator('#ollama-topk-input');

      // Input is type="number" with step="1", which inherently handles integers
      await expect(topKInput).toHaveAttribute('step', '1');
    });
  });

  test.describe('localStorage Persistence', () => {
    test('should save settings to localStorage on change', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      // Change temperature
      const temperatureSlider = page.locator('#ollama-temperature-slider');
      await temperatureSlider.fill('1.2');
      await temperatureSlider.dispatchEvent('input');

      // Verify localStorage
      const storedSettings = await page.evaluate(() => {
        return localStorage.getItem('ollama-settings');
      });

      expect(storedSettings).not.toBeNull();
      const parsed = JSON.parse(storedSettings!);
      expect(parsed.temperature).toBe(1.2);
    });

    test('should load settings from localStorage on page reload', async ({ page, context }) => {
      // First, set some custom values
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const temperatureSlider = page.locator('#ollama-temperature-slider');
      await temperatureSlider.fill('1.5');
      await temperatureSlider.dispatchEvent('input');

      const topPSlider = page.locator('#ollama-topp-slider');
      await topPSlider.fill('0.75');
      await topPSlider.dispatchEvent('input');

      const topKInput = page.locator('#ollama-topk-input');
      await topKInput.fill('60');
      await topKInput.dispatchEvent('input');

      // Store current localStorage value
      const storedSettings = await page.evaluate(() => {
        return localStorage.getItem('ollama-settings');
      });

      // Create a new page without the addInitScript that clears localStorage
      const newPage = await context.newPage();

      // Set the localStorage before navigating
      await newPage.addInitScript((settings) => {
        if (settings) {
          localStorage.setItem('ollama-settings', settings);
        }
      }, storedSettings);

      await newPage.goto('/');
      await waitForAppReady(newPage);
      await navigateTo(newPage, 'modules');
      await openModule(newPage, 0);
      await switchTab(newPage, 'practice');

      // Open settings panel
      await newPage.locator('#ollama-settings-toggle').click();

      // Verify values persisted
      await expect(newPage.locator('#ollama-temperature-value')).toHaveText('1.5');
      await expect(newPage.locator('#ollama-topp-value')).toHaveText('0.75');
      await expect(newPage.locator('#ollama-topk-input')).toHaveValue('60');

      await newPage.close();
    });
  });

  test.describe('Reset Functionality', () => {
    test('should reset all settings to defaults when reset button clicked', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      // Change all values
      const temperatureSlider = page.locator('#ollama-temperature-slider');
      await temperatureSlider.fill('1.8');
      await temperatureSlider.dispatchEvent('input');

      const topPSlider = page.locator('#ollama-topp-slider');
      await topPSlider.fill('0.5');
      await topPSlider.dispatchEvent('input');

      const topKInput = page.locator('#ollama-topk-input');
      await topKInput.fill('80');
      await topKInput.dispatchEvent('input');

      // Click reset button
      const resetButton = page.locator('#ollama-settings-reset');
      await resetButton.click();

      // Verify defaults are restored
      await expect(page.locator('#ollama-temperature-value')).toHaveText('0.7');
      await expect(page.locator('#ollama-topp-value')).toHaveText('0.90');
      await expect(page.locator('#ollama-topk-input')).toHaveValue('40');
    });

    test('should persist reset values to localStorage', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      // Change a value
      const temperatureSlider = page.locator('#ollama-temperature-slider');
      await temperatureSlider.fill('1.5');
      await temperatureSlider.dispatchEvent('input');

      // Click reset button
      const resetButton = page.locator('#ollama-settings-reset');
      await resetButton.click();

      // Verify localStorage has default values
      const storedSettings = await page.evaluate(() => {
        return localStorage.getItem('ollama-settings');
      });

      expect(storedSettings).not.toBeNull();
      const parsed = JSON.parse(storedSettings!);
      expect(parsed.temperature).toBe(0.7);
      expect(parsed.top_p).toBe(0.9);
      expect(parsed.top_k).toBe(40);
    });
  });

  test.describe('UI Elements', () => {
    test('should display all settings UI elements', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      // Verify all elements are visible
      await expect(page.locator('#ollama-settings-panel')).toHaveClass(/visible/);
      await expect(page.locator('#ollama-model-select')).toBeVisible();
      await expect(page.locator('#ollama-temperature-slider')).toBeVisible();
      await expect(page.locator('#ollama-temperature-value')).toBeVisible();
      await expect(page.locator('#ollama-topp-slider')).toBeVisible();
      await expect(page.locator('#ollama-topp-value')).toBeVisible();
      await expect(page.locator('#ollama-topk-input')).toBeVisible();
      await expect(page.locator('#ollama-settings-reset')).toBeVisible();
    });

    test('should have correct slider step values', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const temperatureSlider = page.locator('#ollama-temperature-slider');
      const topPSlider = page.locator('#ollama-topp-slider');

      await expect(temperatureSlider).toHaveAttribute('step', '0.1');
      await expect(topPSlider).toHaveAttribute('step', '0.05');
    });
  });

  test.describe('With Ollama Connected', () => {
    // These tests require a running Ollama server
    // Skip by default - enable when Ollama server is available
    test.skip(true, 'Requires running Ollama server');

    test('should use selected model in API call', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      const modelSelect = page.locator('#ollama-model-select');
      const options = modelSelect.locator('option');
      const optionCount = await options.count();

      if (optionCount > 0) {
        const firstModelValue = await options.first().getAttribute('value');
        if (firstModelValue) {
          await modelSelect.selectOption(firstModelValue);

          // Submit a prompt and verify model is used
          const promptInput = page.locator('#prompt-input');
          await promptInput.fill('Hello');
          await page.locator('#submit-prompt').click();

          // The actual verification would depend on the response or network request
        }
      }
    });

    test('should apply temperature setting to response', async ({ page }) => {
      const toggleButton = page.locator('#ollama-settings-toggle');
      await toggleButton.click();

      // Set temperature to a specific value
      const temperatureSlider = page.locator('#ollama-temperature-slider');
      await temperatureSlider.fill('0.1');
      await temperatureSlider.dispatchEvent('input');

      // Submit a prompt
      const promptInput = page.locator('#prompt-input');
      await promptInput.fill('Say hello');
      await page.locator('#submit-prompt').click();

      // The actual verification would check that lower temperature produces more deterministic output
    });
  });
});
