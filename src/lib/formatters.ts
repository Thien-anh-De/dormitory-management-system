import type { PublicRoom } from "@/lib/types";

export type RoomVisualStatus = "LOCKED" | "OVER" | "FULL" | "AVAILABLE";

/** Normalize building display name, e.g. "nhà D11" -> "Nhà D11". */
export function formatBuildingName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned.charAt(0).toLocaleUpperCase("vi-VN") + cleaned.slice(1);
}

/** Determine a room's canonical visual status considering building lock & maintenance. */
export function getRoomVisualStatus(
  room: Pick<PublicRoom, "is_locked" | "capacity" | "current_count">,
  buildingLocked: boolean
): RoomVisualStatus {
  if (buildingLocked || room.is_locked || room.capacity === 0) return "LOCKED";
  if (room.current_count > room.capacity) return "OVER";
  if (room.current_count === room.capacity) return "FULL";
  return "AVAILABLE";
}

/** Format VND currency number cleanly. */
export function formatPriceVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount);
}
