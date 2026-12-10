import { autoMap, importFields, type ColumnMapping } from "./importing";
export interface MappingResult {
  mapping: ColumnMapping | null;
  hasSaved: boolean;
}
export function validateMapping(headers: string[], mapping: ColumnMapping) {
  if (
    headers.length < 1 ||
    headers.length > 60 ||
    new Set(headers).size !== headers.length
  )
    throw new Error("Use unique column headings.");
  if (!mapping.name || !mapping.adults)
    throw new Error("Match the family name and adult count.");
  for (const field of importFields)
    if (mapping[field] && !headers.includes(mapping[field]))
      throw new Error("A mapped column is missing. Review the column matches.");
}
export function confidentMapping(headers: string[]) {
  const mapping = autoMap(headers);
  if (!mapping.name || !mapping.adults) return false;
  for (const field of importFields) {
    const candidates = headers.filter((header) => autoMap([header])[field]);
    if (candidates.length > 1) return false;
  }
  return true;
}
