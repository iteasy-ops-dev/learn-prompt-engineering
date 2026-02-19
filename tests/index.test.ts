import { describe, it, expect } from 'vitest';
import { APP_NAME, APP_VERSION, getAppInfo } from '../src/index';

describe('App Info', () => {
  it('should have correct app name', () => {
    expect(APP_NAME).toBe('leaning-prompt-engineering');
  });

  it('should have correct app version', () => {
    expect(APP_VERSION).toBe('0.1.0');
  });

  it('should return app info object', () => {
    const info = getAppInfo();
    expect(info).toEqual({
      name: 'leaning-prompt-engineering',
      version: '0.1.0',
    });
  });
});
