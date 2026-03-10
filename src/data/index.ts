/**
 * Data 모듈 메인 진입점
 * Backward compatibility를 위해 기존 export들을 유지합니다.
 */

// 전체 모듈 배열
export { allModules } from './allModules';

// Level별 모듈 배열
export { level1Modules } from './level1';
export { level2Modules } from './level2';
export { level3Modules } from './level3';
export { level4Modules } from './level4';

// Utils
export {
  getModulesByLevel,
  getModuleById,
  levelInfo,
  modulePrerequisites,
} from './utils';

// Level 1 개별 모듈 export
export { module1_1_whatIsPrompt } from './level1';
export { module1_2_understandingLLM } from './level1';
export { module1_3_fourElements } from './level1';
export { module1_4_clarity } from './level1';
export { module1_5_outputFormat } from './level1';
export { module1_6_basicInstruction } from './level1';

// Level 2 개별 모듈 export
export { module2_1_roleAssignment } from './level2';
export { module2_2_providingContext } from './level2';
export { module2_3_zeroShot } from './level2';
export { module2_4_fewShot } from './level2';
export { module2_5_templates } from './level2';

// Level 3 개별 모듈 export
export { module3_1_chainOfThought } from './level3';
export { module3_2_selfConsistency } from './level3';
export { module3_3_promptChaining } from './level3';
export { module3_4_knowledgeGeneration } from './level3';
export { module3_5_treeOfThoughts } from './level3';
export { module3_6_react } from './level3';

// Level 4 개별 모듈 export
export { module4_1_codeGeneration } from './level4';
export { module4_2_dataAnalysis } from './level4';
export { module4_3_documentAutomation } from './level4';
export { module4_4_creativeWriting } from './level4';
export { module4_5_comprehensiveProject } from './level4';
