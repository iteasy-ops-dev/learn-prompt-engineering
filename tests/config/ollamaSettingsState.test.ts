/**
 * Ollama 설정 상태 관리 모듈 테스트
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createOllamaSettingsConfig,
  getOllamaSettings,
  updateOllamaSettings,
  resetOllamaSettings,
  setAvailableModels,
  getAvailableModels,
  initializeOllamaSettings,
  validateOllamaSettings,
  isOllamaSettingsConfig,
  formatSettingValue,
  SETTINGS_LIMITS,
  DEFAULT_OLLAMA_SETTINGS,
  clearStorage,
} from '../../src/config/ollamaSettingsState';

describe('Ollama Settings State', () => {
  beforeEach(() => {
    // Clear storage and reset settings before each test
    clearStorage();
    resetOllamaSettings();
  });

  describe('createOllamaSettingsConfig', () => {
    it('should create default config when no options provided', () => {
      const config = createOllamaSettingsConfig();

      expect(config.model).toBe(DEFAULT_OLLAMA_SETTINGS.model);
      expect(config.temperature).toBe(DEFAULT_OLLAMA_SETTINGS.temperature);
      expect(config.top_p).toBe(DEFAULT_OLLAMA_SETTINGS.top_p);
      expect(config.top_k).toBe(DEFAULT_OLLAMA_SETTINGS.top_k);
    });

    it('should override defaults with provided options', () => {
      const config = createOllamaSettingsConfig({
        model: 'llama3',
        temperature: 0.5,
        top_p: 0.8,
        top_k: 50,
      });

      expect(config.model).toBe('llama3');
      expect(config.temperature).toBe(0.5);
      expect(config.top_p).toBe(0.8);
      expect(config.top_k).toBe(50);
    });

    it('should use default for missing options', () => {
      const config = createOllamaSettingsConfig({
        model: 'llama3',
      });

      expect(config.model).toBe('llama3');
      expect(config.temperature).toBe(DEFAULT_OLLAMA_SETTINGS.temperature);
      expect(config.top_p).toBe(DEFAULT_OLLAMA_SETTINGS.top_p);
      expect(config.top_k).toBe(DEFAULT_OLLAMA_SETTINGS.top_k);
    });
  });

  describe('getOllamaSettings / updateOllamaSettings', () => {
    it('should return current settings', () => {
      const settings = getOllamaSettings();
      expect(settings).toBeDefined();
      expect(typeof settings.temperature).toBe('number');
      expect(typeof settings.top_p).toBe('number');
      expect(typeof settings.top_k).toBe('number');
    });

    it('should update settings', () => {
      const updated = updateOllamaSettings({
        temperature: 1.5,
        top_p: 0.5,
        top_k: 20,
      });

      expect(updated.temperature).toBe(1.5);
      expect(updated.top_p).toBe(0.5);
      expect(updated.top_k).toBe(20);

      // Verify getter returns updated values
      const current = getOllamaSettings();
      expect(current.temperature).toBe(1.5);
      expect(current.top_p).toBe(0.5);
      expect(current.top_k).toBe(20);
    });

    it('should clamp out-of-range values', () => {
      const updated = updateOllamaSettings({
        temperature: 5.0, // Max is 2.0
        top_p: -0.5, // Min is 0.0
        top_k: 200, // Max is 100
      });

      expect(updated.temperature).toBe(SETTINGS_LIMITS.temperature.max);
      expect(updated.top_p).toBe(SETTINGS_LIMITS.top_p.min);
      expect(updated.top_k).toBe(SETTINGS_LIMITS.top_k.max);
    });

    it('should round top_k to integer', () => {
      const updated = updateOllamaSettings({
        top_k: 45.7,
      });

      expect(Number.isInteger(updated.top_k)).toBe(true);
    });
  });

  describe('resetOllamaSettings', () => {
    it('should reset to default values', () => {
      // First, update some settings
      updateOllamaSettings({
        temperature: 1.5,
        top_p: 0.5,
        top_k: 20,
      });

      // Then reset
      const reset = resetOllamaSettings();

      expect(reset.temperature).toBe(DEFAULT_OLLAMA_SETTINGS.temperature);
      expect(reset.top_p).toBe(DEFAULT_OLLAMA_SETTINGS.top_p);
      expect(reset.top_k).toBe(DEFAULT_OLLAMA_SETTINGS.top_k);
    });

    it('should use first available model after reset', () => {
      setAvailableModels(['model-a', 'model-b']);
      const reset = resetOllamaSettings();

      expect(reset.model).toBe('model-a');
    });
  });

  describe('model management', () => {
    it('should set and get available models', () => {
      setAvailableModels(['llama3', 'codellama', 'mistral']);

      const models = getAvailableModels();
      expect(models).toHaveLength(3);
      expect(models).toContain('llama3');
      expect(models).toContain('codellama');
      expect(models).toContain('mistral');
    });

    it('should select first model when current model is not in list', () => {
      updateOllamaSettings({ model: 'nonexistent' });
      setAvailableModels(['llama3', 'codellama']);

      const settings = getOllamaSettings();
      expect(settings.model).toBe('llama3');
    });

    it('should keep current model if it exists in new list', () => {
      setAvailableModels(['llama3', 'codellama']);
      updateOllamaSettings({ model: 'codellama' });

      setAvailableModels(['mistral', 'codellama', 'llama3']);

      const settings = getOllamaSettings();
      expect(settings.model).toBe('codellama');
    });
  });

  describe('validateOllamaSettings', () => {
    it('should validate correct settings', () => {
      const result = validateOllamaSettings({
        model: 'llama3',
        temperature: 0.7,
        top_p: 0.9,
        top_k: 40,
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect invalid temperature', () => {
      const result = validateOllamaSettings({
        model: 'llama3',
        temperature: 3.0, // Out of range
        top_p: 0.9,
        top_k: 40,
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('temperature'))).toBe(true);
    });

    it('should detect invalid top_p', () => {
      const result = validateOllamaSettings({
        model: 'llama3',
        temperature: 0.7,
        top_p: 1.5, // Out of range
        top_k: 40,
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('top_p'))).toBe(true);
    });

    it('should detect invalid top_k', () => {
      const result = validateOllamaSettings({
        model: 'llama3',
        temperature: 0.7,
        top_p: 0.9,
        top_k: 150, // Out of range
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('top_k'))).toBe(true);
    });

    it('should detect non-integer top_k', () => {
      const result = validateOllamaSettings({
        model: 'llama3',
        temperature: 0.7,
        top_p: 0.9,
        top_k: 40.5,
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some((e) => e.includes('정수'))).toBe(true);
    });
  });

  describe('isOllamaSettingsConfig', () => {
    it('should return true for valid config', () => {
      expect(
        isOllamaSettingsConfig({
          model: 'llama3',
          temperature: 0.7,
          top_p: 0.9,
          top_k: 40,
        })
      ).toBe(true);
    });

    it('should return false for null', () => {
      expect(isOllamaSettingsConfig(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isOllamaSettingsConfig(undefined)).toBe(false);
    });

    it('should return false for non-object', () => {
      expect(isOllamaSettingsConfig('string')).toBe(false);
      expect(isOllamaSettingsConfig(123)).toBe(false);
    });

    it('should return false for missing properties', () => {
      expect(
        isOllamaSettingsConfig({
          model: 'llama3',
          temperature: 0.7,
          // Missing top_p and top_k
        })
      ).toBe(false);
    });

    it('should return false for wrong property types', () => {
      expect(
        isOllamaSettingsConfig({
          model: 123, // Should be string
          temperature: 0.7,
          top_p: 0.9,
          top_k: 40,
        })
      ).toBe(false);
    });
  });

  describe('formatSettingValue', () => {
    it('should format with default 2 decimals', () => {
      expect(formatSettingValue(0.7)).toBe('0.70');
      expect(formatSettingValue(1)).toBe('1.00');
      expect(formatSettingValue(0.123456)).toBe('0.12');
    });

    it('should format with custom decimals', () => {
      expect(formatSettingValue(0.7, 1)).toBe('0.7');
      expect(formatSettingValue(0.7, 3)).toBe('0.700');
      expect(formatSettingValue(0.123456, 4)).toBe('0.1235');
    });
  });

  describe('SETTINGS_LIMITS', () => {
    it('should have correct temperature limits', () => {
      expect(SETTINGS_LIMITS.temperature.min).toBe(0.0);
      expect(SETTINGS_LIMITS.temperature.max).toBe(2.0);
      expect(SETTINGS_LIMITS.temperature.step).toBe(0.1);
    });

    it('should have correct top_p limits', () => {
      expect(SETTINGS_LIMITS.top_p.min).toBe(0.0);
      expect(SETTINGS_LIMITS.top_p.max).toBe(1.0);
      expect(SETTINGS_LIMITS.top_p.step).toBe(0.05);
    });

    it('should have correct top_k limits', () => {
      expect(SETTINGS_LIMITS.top_k.min).toBe(1);
      expect(SETTINGS_LIMITS.top_k.max).toBe(100);
      expect(SETTINGS_LIMITS.top_k.step).toBe(1);
    });
  });

  describe('initializeOllamaSettings', () => {
    it('should return current settings after initialization', () => {
      const settings = initializeOllamaSettings();

      expect(settings).toBeDefined();
      expect(typeof settings.model).toBe('string');
      expect(typeof settings.temperature).toBe('number');
      expect(typeof settings.top_p).toBe('number');
      expect(typeof settings.top_k).toBe('number');
    });
  });
});
