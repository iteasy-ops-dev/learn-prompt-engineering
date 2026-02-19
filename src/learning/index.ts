/**
 * 학습 기록 모듈 - 공개 API
 * @spec specs/03-crud.md
 */

export {
  LearningCategory,
  isLearningRecord,
  isValidRating,
  createLearningRecordId,
} from './types';

export type {
  LearningRecord,
  QueryOptions,
  CreateLearningRecordInput,
  UpdateLearningRecordInput,
} from './types';

export { createInMemoryRepository } from './repository';

export type { LearningRecordRepository } from './repository';

export { createLocalStorageRepository } from './localStorageRepository';

export type { StorageInterface } from './localStorageRepository';
