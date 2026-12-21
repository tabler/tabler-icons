import { generateMotion } from '../../.build/motion/generate.mjs';
import { generateSources } from '../../.build/package-recipe.mjs';
import descriptor from './package.recipe.mjs';

generateSources(descriptor);

generateMotion(descriptor.name);
