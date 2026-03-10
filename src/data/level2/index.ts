/**
 * Level 2 모듈 barrel file
 */
import type { LearningModule } from '../../module/types';

export { module2_1_roleAssignment } from './mod-2-01-roleAssignment';
export { module2_2_providingContext } from './mod-2-02-providingContext';
export { module2_3_zeroShot } from './mod-2-03-zeroShot';
export { module2_4_fewShot } from './mod-2-04-fewShot';
export { module2_5_templates } from './mod-2-05-templates';

import { module2_1_roleAssignment } from './mod-2-01-roleAssignment';
import { module2_2_providingContext } from './mod-2-02-providingContext';
import { module2_3_zeroShot } from './mod-2-03-zeroShot';
import { module2_4_fewShot } from './mod-2-04-fewShot';
import { module2_5_templates } from './mod-2-05-templates';

export const level2Modules: LearningModule[] = [
  module2_1_roleAssignment,
  module2_2_providingContext,
  module2_3_zeroShot,
  module2_4_fewShot,
  module2_5_templates,
];
