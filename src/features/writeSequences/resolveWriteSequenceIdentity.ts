import type { BindingExpression } from '@ankhorage/contracts';

import {
  resolveRuntimeBindingExpressionSync,
  type RuntimeBindingResolutionContext,
} from '../../runtimeBindings.js';

/*** Resolves an authored sequence identity, which must be a non-empty string. */
export function resolveWriteSequenceIdentity(
  expression: BindingExpression | undefined,
  context: RuntimeBindingResolutionContext,
): string | undefined {
  if (expression === undefined) return undefined;
  const value = resolveRuntimeBindingExpressionSync(expression, context);
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
