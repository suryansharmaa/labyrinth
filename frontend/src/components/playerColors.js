const PALETTE = [
  { bg: "rgba(212, 255, 0, 0.10)", fg: "#d4ff00", border: "rgba(212, 255, 0, 0.28)" },
  { bg: "rgba(125, 211, 252, 0.10)", fg: "#7dd3fc", border: "rgba(125, 211, 252, 0.28)" },
  { bg: "rgba(255, 77, 148, 0.10)", fg: "#ff4d94", border: "rgba(255, 77, 148, 0.28)" },
  { bg: "rgba(251, 191, 36, 0.10)", fg: "#fbbf24", border: "rgba(251, 191, 36, 0.28)" },
  { bg: "rgba(192, 132, 252, 0.10)", fg: "#c084fc", border: "rgba(192, 132, 252, 0.28)" },
  { bg: "rgba(52, 211, 153, 0.10)", fg: "#34d399", border: "rgba(52, 211, 153, 0.28)" },
];

export function getPlayerColor(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

export function getInitials(name = "") {
  const cleaned = name.trim();
  if (!cleaned) return "??";
  const parts = cleaned.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
