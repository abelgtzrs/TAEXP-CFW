import { useState } from "react";
import { getAssetUrl } from "../../services/api";

// Whole-number scaling keeps the pixels sharp. The largest sprites may run past a small box.
export default function Sprite({ mon, box }) {
  const [size, setSize] = useState(null);
  const fit = ({ currentTarget: { naturalWidth: w, naturalHeight: h } }) => {
    const scale = Math.max(1, Math.min(3, Math.floor(box / Math.max(w, h))));
    setSize({ width: w * scale, height: h * scale });
  };
  return (
    <img
      src={getAssetUrl(mon.sprite)}
      alt=""
      onLoad={fit}
      className="max-w-none flex-none"
      style={{
        ...size,
        visibility: size ? "visible" : "hidden",
        imageRendering: "pixelated",
        ...(mon.hp === 0 && { filter: "grayscale(1)", opacity: 0.45 }),
      }}
    />
  );
}
