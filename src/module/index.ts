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
  type QuizQuestion,
  type KeyPoint,
  type RealWorldUseCase,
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

export {
  // Template types
  type TemplateVariable,
  type PromptTemplate,
  type TemplateSegment,
  type ParsedTemplate,
  type TemplateValidationResult,
  type FillTemplateOptions,
  type CreatePromptTemplateInput,
  type ExtractVariablesOptions,
  // Template error
  TemplateValidationError,
  // Template functions
  isValidVariableName,
  createTemplateId,
  createPromptTemplate,
  extractVariables,
  parseTemplate,
  fillTemplate,
  validateTemplate,
  validateVariableValue,
  generateExamplePrompt,
} from './templateSystem';

export {
  // Progress service types
  type StorageInterface,
  type AttemptInput,
  type UserStatistics,
  type ProgressService,
  // Progress service factory
  createProgressService,
} from './progressService';

export {
  // Evaluation types
  type EvaluationCriterion,
  type SelfEvaluationInput,
  type SelfEvaluation,
  type ChecklistEvaluationInput,
  type ChecklistEvaluation,
  type CombinedEvaluationInput,
  type CombinedEvaluation,
  type EvaluationGrade,
  type EvaluationScore,
  type EvaluationResult,
  type ChecklistFeedback,
  type EvaluationService,
  // Evaluation service factory
  createEvaluationService,
} from './evaluationService';

export {
  // Hint/Guide types
  GuideType,
  HintErrorCode,
  HintServiceError,
  type HintResult,
  type HintUsage,
  type GuideContent,
  type HintService,
  // Hint service factory
  createHintService,
} from './hintService';
