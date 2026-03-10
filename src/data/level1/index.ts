/**
 * Level 1 모듈 barrel file
 */
import type { LearningModule } from '../../module/types';

export { module1_1_whatIsPrompt } from './mod-1-01-whatIsPrompt';
export { module1_2_understandingLLM } from './mod-1-02-understandingLLM';
export { module1_3_fourElements } from './mod-1-03-fourElements';
export { module1_4_clarity } from './mod-1-04-clarity';
export { module1_5_outputFormat } from './mod-1-05-outputFormat';
export { module1_6_basicInstruction } from './mod-1-06-basicInstruction';

import { module1_1_whatIsPrompt } from './mod-1-01-whatIsPrompt';
import { module1_2_understandingLLM } from './mod-1-02-understandingLLM';
import { module1_3_fourElements } from './mod-1-03-fourElements';
import { module1_4_clarity } from './mod-1-04-clarity';
import { module1_5_outputFormat } from './mod-1-05-outputFormat';
import { module1_6_basicInstruction } from './mod-1-06-basicInstruction';

export const level1Modules: LearningModule[] = [
  module1_1_whatIsPrompt,
  module1_2_understandingLLM,
  module1_3_fourElements,
  module1_4_clarity,
  module1_5_outputFormat,
  module1_6_basicInstruction,
];
