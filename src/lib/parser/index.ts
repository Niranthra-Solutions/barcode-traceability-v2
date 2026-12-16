/* eslint-disable @typescript-eslint/no-redundant-type-constituents */

export type FilterOperator =
  | "ilike"
  | "notIlike"
  | "startsWith"
  | "endsWith"
  | "eq"
  | "notEq"
  | "isNull"
  | "isNotNull";

export function parseFilterInput(
  input: string,
): { operator: FilterOperator; value?: string } | undefined {
  const match = input.match(
    /^(.*)~(ilike|notIlike|startsWith|endsWith|eq|notEq|isNull|isNotNull)$/,
  );
  if (!match) return undefined;

  const [, value, operator] = match;
  return {
    operator: operator as FilterOperator,
    value: value ?? undefined, // Handle cases where value might be empty
  };
}

export function parseSelectableFilterInput(
  input: string,
): { filterOperator: string; filterValue: string } | undefined {
  const match = input.match(/^(.*)~(eq|notEq|isNull|isNotNull)$/);
  if (!match) return undefined;

  const [, filterValue, filterOperator] = match;

  return {
    filterOperator: filterOperator ? filterOperator.trim() : "eq",
    filterValue: filterValue!.trim(),
  };
}
