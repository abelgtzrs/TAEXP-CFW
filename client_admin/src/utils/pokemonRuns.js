const pad = (n) => String(n).padStart(2, "0");

export const formatPlayTime = (seconds) =>
  `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;

export const hpColor = (hp, maxHp) => {
  if (hp * 5 <= maxHp) return "#ef4444";
  if (hp * 2 <= maxHp) return "#facc15";
  return "#4ade80";
};

export const GENDER_SYMBOLS = { male: "♂", female: "♀" };
