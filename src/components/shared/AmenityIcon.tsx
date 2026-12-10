import {
  Archive,
  Bath,
  BedDouble,
  Flame,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Tv,
  Wifi,
  Wind,
  Zap,
} from "lucide-react";

type AmenityKey =
  | "snowflake"
  | "flame"
  | "wifi"
  | "bed"
  | "bath"
  | "wind"
  | "archive"
  | "tv"
  | "shield"
  | "zap"
  | "sparkles";

const ICON_KEY_MAP: Record<string, AmenityKey> = {
  snowflake: "snowflake",
  ac: "snowflake",
  aircon: "snowflake",
  flame: "flame",
  hotwater: "flame",
  heater: "flame",
  wifi: "wifi",
  internet: "wifi",
  bed: "bed",
  "bed-double": "bed",
  beddouble: "bed",
  bath: "bath",
  shower: "bath",
  wind: "wind",
  fan: "wind",
  archive: "archive",
  cabinet: "archive",
  tv: "tv",
  shield: "shield",
  zap: "zap",
};

function resolveAmenityKey(icon?: string | null, name?: string): AmenityKey {
  const key = (icon ?? "").trim().toLowerCase();
  if (key && ICON_KEY_MAP[key]) return ICON_KEY_MAP[key];

  const lowerName = (name ?? "").trim().toLowerCase();
  if (lowerName.includes("điều hòa") || lowerName.includes("máy lạnh")) return "snowflake";
  if (lowerName.includes("nóng lạnh") || lowerName.includes("bình nóng")) return "flame";
  if (lowerName.includes("wifi") || lowerName.includes("mạng")) return "wifi";
  if (lowerName.includes("khép kín") || lowerName.includes("tắm") || lowerName.includes("vệ sinh")) return "bath";
  if (lowerName.includes("giường")) return "bed";
  if (lowerName.includes("tủ")) return "archive";
  if (lowerName.includes("quạt")) return "wind";

  return "sparkles";
}

export function AmenityIcon({
  icon,
  name,
  className = "h-3.5 w-3.5 shrink-0",
}: {
  icon?: string | null;
  name?: string;
  className?: string;
}) {
  switch (resolveAmenityKey(icon, name)) {
    case "snowflake":
      return <Snowflake className={className} aria-hidden="true" />;
    case "flame":
      return <Flame className={className} aria-hidden="true" />;
    case "wifi":
      return <Wifi className={className} aria-hidden="true" />;
    case "bed":
      return <BedDouble className={className} aria-hidden="true" />;
    case "bath":
      return <Bath className={className} aria-hidden="true" />;
    case "wind":
      return <Wind className={className} aria-hidden="true" />;
    case "archive":
      return <Archive className={className} aria-hidden="true" />;
    case "tv":
      return <Tv className={className} aria-hidden="true" />;
    case "shield":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "zap":
      return <Zap className={className} aria-hidden="true" />;
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
