import { byId } from "../content/inventory.ts";

export type List = "saved" | "compare";
export const key = (type: List) => `autopista:${type}:v1`;
export function validIds(raw: string | null, type: List): string[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(data)
      ? [...new Set<string>(data.filter(byId))].slice(0, type === "compare" ? 3 : 7)
      : [];
  } catch {
    return [];
  }
}
export function toggleIds(ids: string[], type: List, id: string) {
  if (!byId(id)) return ids;
  if (ids.includes(id)) return ids.filter((item) => item !== id);
  if (type === "compare" && ids.length >= 3) return ids;
  return [...ids, id];
}
