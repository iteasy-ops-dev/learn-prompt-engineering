/**
 * Level 4 모듈 barrel file
 */
import type { LearningModule } from '../../module/types';

export { module4_1_codeGeneration } from './mod-4-01-codeGeneration';
export { module4_2_dataAnalysis } from './mod-4-02-dataAnalysis';
export { module4_3_documentAutomation } from './mod-4-03-documentAutomation';
export { module4_4_creativeWriting } from './mod-4-04-creativeWriting';
export { module4_5_comprehensiveProject } from './mod-4-05-comprehensiveProject';

import { module4_1_codeGeneration } from './mod-4-01-codeGeneration';
import { module4_2_dataAnalysis } from './mod-4-02-dataAnalysis';
import { module4_3_documentAutomation } from './mod-4-03-documentAutomation';
import { module4_4_creativeWriting } from './mod-4-04-creativeWriting';
import { module4_5_comprehensiveProject } from './mod-4-05-comprehensiveProject';

export const level4Modules: LearningModule[] = [
  module4_1_codeGeneration,
  module4_2_dataAnalysis,
  module4_3_documentAutomation,
  module4_4_creativeWriting,
  module4_5_comprehensiveProject,
];
