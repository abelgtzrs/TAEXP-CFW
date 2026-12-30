import api from "./api";
import { emitToast } from "../utils/toastBus";

// Fired on window after any streak change, so the sidebar and the dashboard stay in sync.
export const STREAK_EVENT = "streak:updated";

export async function getStreakStatus() {
  const res = await api.get("/users/me/streak/status");
  return res.data?.data || {};
}

// Count today's login. Shows the badge toast and refreshes the signed-in user when a badge is awarded.
export async function tickStreak(setUser) {
  const res = await api.post("/users/me/streak/tick");
  const data = res.data?.data || {};
  window.dispatchEvent(new CustomEvent(STREAK_EVENT, { detail: data }));

  const badge = data.awardedBadge;
  if (badge && (badge.name || badge.badgeId)) {
    const serverBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").split("/api")[0];
    const img = badge.spriteSmallUrl || badge.imageUrl || "";
    emitToast({
      title: "Badge Unlocked!",
      message: badge.name || badge.badgeId,
      imageUrl: img.startsWith("http") ? img : img ? `${serverBaseUrl}${img}` : undefined,
      tag: "BADGE",
    });
    // Keep auth context in sync so Profile shows newly obtained badges immediately.
    try {
      const meRes = await api.get("/auth/me");
      setUser?.(meRes.data?.data || null);
    } catch (syncErr) {
      console.warn("Failed to sync user after badge award:", syncErr);
    }
  }
  return data;
}
