import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

// Splits "$1,234.5 XP" into prefix / number / suffix; anything else is rendered untouched.
const NUMERIC = /^(\D*?)(-?\d[\d,]*(?:\.\d+)?)(\D*)$/;

function parseFigure(value) {
  const m = typeof value === "number" ? ["", "", String(value), ""] : NUMERIC.exec(String(value ?? ""));
  if (!m || !Number.isFinite(Number(m[2].replace(/,/g, "")))) return null;
  const decimals = m[2].split(".")[1]?.length || 0;
  return { prefix: m[1], suffix: m[3], target: Number(m[2].replace(/,/g, "")), decimals, grouped: m[2].includes(",") };
}

const format = (n, { prefix, suffix, decimals, grouped }) =>
  prefix +
  (grouped
    ? n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : n.toFixed(decimals)) +
  suffix;

// Tweens a figure from its previous value (0 on first mount) to the new one.
export default function CountUp({ value, duration = 0.7 }) {
  const parsed = parseFigure(value);
  const reduce = useReducedMotion();
  const from = useRef(0);
  const [shown, setShown] = useState(parsed ? parsed.target : 0);
  const target = parsed?.target;

  useEffect(() => {
    if (target === undefined) return;
    if (reduce) {
      setShown(target);
      from.current = target;
      return;
    }
    const controls = animate(from.current, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: setShown,
    });
    from.current = target;
    return () => controls.stop();
  }, [target, duration, reduce]);

  if (!parsed) return value;
  return format(parsed.decimals ? shown : Math.round(shown), parsed);
}
