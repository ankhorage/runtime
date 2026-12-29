import type {
  DataOperationConfig,
  DataOperationFailureDetailField,
  DataOperationFailureDetailOutcomeArrayField,
  DataOperationFailureOutcome,
} from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import type { RuntimeOperationFailureDetail } from '../../runtimeBindings.js';

/***
 * Projects only declared, typed details from an exact API failure response.
 *
 * A host transport supplies the invoked operation, response status and parsed body. The returned
 * value belongs only on a failed Runtime capability result; it never contains the body, a server
 * message or an undeclared field.
 */
export function projectRuntimeOperationFailureDetail(args: {
  readonly body: unknown;
  readonly operation: DataOperationConfig;
  readonly status: number;
}): RuntimeOperationFailureDetail | undefined {
  const declaration = args.operation.failureDetail;
  if (declaration === undefined) return undefined;

  const code = readDataPath(args.body, declaration.codePath);
  if (typeof code !== 'string') return undefined;
  const matchingCase = declaration.cases.find(
    (candidate) => candidate.status === args.status && candidate.code === code,
  );
  if (matchingCase === undefined) return undefined;

  const detail = Object.fromEntries(
    matchingCase.details.flatMap((field) => {
      const value = readDataPath(args.body, field.path);
      const projected = projectFailureDetailValue(field, value);
      return projected === undefined ? [] : [[field.name, projected]];
    }),
  );
  return Object.keys(detail).length === 0 ? undefined : detail;
}

/*** Reads a dot-separated declaration path without traversing inherited or special properties. */
function readDataPath(body: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, segment) => {
    if (!isRecord(value) || !isSafePathSegment(segment) || !Object.hasOwn(value, segment))
      return undefined;
    return Object.getOwnPropertyDescriptor(value, segment)?.value;
  }, body);
}

/*** Rejects prototype-mutating names even when an unvalidated caller supplies the declaration. */
function isSafePathSegment(segment: string): boolean {
  return segment !== '__proto__' && segment !== 'constructor' && segment !== 'prototype';
}

/*** Preserves a field only when its response value has the exact declared safe type. */
function projectFailureDetailValue(
  field: DataOperationFailureDetailField,
  value: unknown,
): number | readonly DataOperationFailureOutcome[] | readonly number[] | string | undefined {
  if (field.type === 'integer') return isInteger(value) ? value : undefined;
  if (field.type === 'integer-array') return isIntegerArray(value) ? value : undefined;
  if (field.type === 'outcome-array') return projectOutcomeArray(field, value);
  return typeof value === 'string' && field.codes.includes(value) ? value : undefined;
}

/*** Copy only validated outcome fields from a bounded response array. */
function projectOutcomeArray(
  field: DataOperationFailureDetailOutcomeArrayField,
  value: unknown,
): readonly DataOperationFailureOutcome[] | undefined {
  if (!Array.isArray(value) || value.length > field.maxItems) return undefined;
  const outcomes = Array.from(value, (item: unknown) => {
    const rowIndex = readDataPath(item, 'rowIndex');
    const status = readDataPath(item, 'status');
    const code = readDataPath(item, 'code');
    if (
      !isInteger(rowIndex) ||
      !Number.isSafeInteger(rowIndex) ||
      rowIndex < 0 ||
      typeof status !== 'string' ||
      !field.statuses.includes(status) ||
      (code !== undefined && (typeof code !== 'string' || !field.codes.includes(code)))
    )
      return undefined;
    return code === undefined ? { rowIndex, status } : { rowIndex, status, code };
  });
  if (outcomes.some((item) => item === undefined)) return undefined;
  const valid = outcomes.filter((item): item is DataOperationFailureOutcome => item !== undefined);
  return new Set(valid.map((item) => item.rowIndex)).size === valid.length ? valid : undefined;
}

/*** Narrows a JSON number to the declared integer subset. */
function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

/*** Narrows a JSON array to a safe list of integer values. */
function isIntegerArray(value: unknown): value is readonly number[] {
  return Array.isArray(value) && value.every(isInteger);
}
