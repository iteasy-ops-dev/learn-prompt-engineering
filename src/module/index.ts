/**
 * 학습 모듈 내보내기
 * @spec specs/04-learning-module.md
 */

export {
  // Enums
  ExerciseType,
  ProgressStatus,
  // Interfaces (types only)
  type LearningModule,
  type ModuleContent,
  type Example,
  type Exercise,
  type UserProgress,
  type ExerciseProgress,
  type UserAttempt,
  // Input types
  type CreateLearningModuleInput,
  type CreateUserProgressInput,
  type UpdateUserProgressInput,
  // Type guards
  isLearningModule,
  isUserProgress,
  isValidExerciseType,
  isValidProgressStatus,
  // ID generators
  createModuleId,
  createExerciseId,
  createProgressId,
} from './types';
