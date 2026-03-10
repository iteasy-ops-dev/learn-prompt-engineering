/**
 * 모듈 헬퍼 함수들
 */
import type { LearningModule } from '../../module/types';
import { level1Modules } from '../level1';
import { level2Modules } from '../level2';
import { level3Modules } from '../level3';
import { level4Modules } from '../level4';

// 전체 모듈 배열 (순환 참조 방지를 위해 여기서 직접 구성)
const _allModules: LearningModule[] = [
  ...level1Modules,
  ...level2Modules,
  ...level3Modules,
  ...level4Modules,
];

/**
 * 레벨별 모듈 그룹핑
 */
export function getModulesByLevel(): Map<number, LearningModule[]> {
  const grouped = new Map<number, LearningModule[]>();

  for (const module of _allModules) {
    const level = module.level;
    if (!grouped.has(level)) {
      grouped.set(level, []);
    }
    grouped.get(level)!.push(module);
  }

  // 각 레벨 내에서 order로 정렬
  for (const modules of grouped.values()) {
    modules.sort((a, b) => a.order - b.order);
  }

  return grouped;
}

/**
 * 모듈 ID로 모듈 찾기
 */
export function getModuleById(moduleId: string): LearningModule | undefined {
  return _allModules.find(m => m.id === moduleId);
}
