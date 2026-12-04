import { formatValidationSummary, validateCatalog } from '../src/engine.mjs';

try {
  console.log(formatValidationSummary(validateCatalog()));
} catch (error) {
  console.error('Validation failed. ' + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
}
