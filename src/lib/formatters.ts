/** Normalize building display name, e.g. "nhà D11" -> "Nhà D11". */
export function formatBuildingName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned.charAt(0).toLocaleUpperCase("vi-VN") + cleaned.slice(1);
}
