/**
 * Level 3 모듈 barrel file
 */
import type { LearningModule } from '../../module/types';

export { module3_1_chainOfThought } from './mod-3-01-chainOfThought';
export { module3_2_selfConsistency } from './mod-3-02-selfConsistency';
export { module3_3_promptChaining } from './mod-3-03-promptChaining';
export { module3_4_knowledgeGeneration } from './mod-3-04-knowledgeGeneration';
export { module3_5_treeOfThoughts } from './mod-3-05-treeOfThoughts';
export { module3_6_react } from './mod-3-06-react';

import { module3_1_chainOfThought } from './mod-3-01-chainOfThought';
import { module3_2_selfConsistency } from './mod-3-02-selfConsistency';
import { module3_3_promptChaining } from './mod-3-03-promptChaining';
import { module3_4_knowledgeGeneration } from './mod-3-04-knowledgeGeneration';
import { module3_5_treeOfThoughts } from './mod-3-05-treeOfThoughts';
import { module3_6_react } from './mod-3-06-react';

export const level3Modules: LearningModule[] = [
  module3_1_chainOfThought,
  module3_2_selfConsistency,
  module3_3_promptChaining,
  module3_4_knowledgeGeneration,
  module3_5_treeOfThoughts,
  module3_6_react,
];
