/**
 * 전체 모듈 배열
 */
import type { LearningModule } from '../module/types';

import { level1Modules } from './level1';
import { level2Modules } from './level2';
import { level3Modules } from './level3';
import { level4Modules } from './level4';

/**
 * 모든 학습 모듈을 포함하는 배열
 * Level 1-4까지 총 22개 모듈
 */
export const allModules: LearningModule[] = [
  ...level1Modules,
  ...level2Modules,
  ...level3Modules,
  ...level4Modules,
];
