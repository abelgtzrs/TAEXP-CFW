// Simple silhouettes, one per Gym.
const SHAPES = {
  Boulder: { color: "#a8a29e", d: "M8 2h8l6 6v8l-6 6H8l-6-6V8z" },
  Cascade: { color: "#38bdf8", d: "M12 1.5c4 5.5 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7.5 7-13z" },
  Thunder: { color: "#fbbf24", d: "M12 1l3 5.8 6.5-.3L18 12l3.5 5.5-6.5-.3L12 23l-3-5.8-6.5.3L6 12 2.5 6.5l6.5.3z" },
  Rainbow: {
    color: "#34d399",
    d: "M12 1.5a4 4 0 0 1 3.8 5.2 4 4 0 0 1 3.8 7 4 4 0 0 1-5 5.3 4 4 0 0 1-5.2 0 4 4 0 0 1-5-5.3 4 4 0 0 1 3.8-7A4 4 0 0 1 12 1.5z",
  },
  Soul: { color: "#f472b6", d: "M12 21.5C5 16 2 12.5 2 8.5A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.5c0 4-3 7.5-10 13z" },
  Marsh: { color: "#eab308", d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" },
  Volcano: { color: "#f87171", d: "M12 1c1 4 6 6 6 12.5a6 6 0 0 1-12 1c0-2 .5-3 1.5-4.5.5 1.5 1 2 2 2.5C9 8.5 10 4.5 12 1z" },
  Earth: { color: "#4ade80", d: "M12 1.5c5 4 7.5 7 7.5 11 0 3.5-2.5 6-6.5 6.5V23h-2v-4c-4-.5-6.5-3-6.5-6.5 0-4 2.5-7 7.5-11z" },
};

export default function KantoBadge({ name, earned, size = 36 }) {
  const { color, d } = SHAPES[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={`${name} Badge${earned ? "" : ", not earned"}`}>
      <path
        d={d}
        fillRule="evenodd"
        fill={earned ? color : "transparent"}
        stroke={earned ? "#000" : "#6f6e69"}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}
