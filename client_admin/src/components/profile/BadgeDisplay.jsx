import { useMemo } from "react";
import api from "../../services/api";

const COMPACT_LIMIT = 12;

// Full mode: every badge grouped by collection, unearned ones dimmed.
// Compact mode (Overview): earned badges only, with a link to the full view.
const BadgeDisplay = ({ allBadges = [], earnedBadges = [], compact = false, onShowAll }) => {
  const earnedBadgeIds = useMemo(() => {
    const ids = new Set();
    for (const b of earnedBadges || []) {
      if (b?.badgeBase?._id) { ids.add(String(b.badgeBase._id)); continue; }
      if (b?.badgeBase && typeof b.badgeBase === "string") { ids.add(b.badgeBase); continue; }
      if (b?.badgeBase && typeof b.badgeBase === "object") { ids.add(String(b.badgeBase)); continue; }
      if (b?._id) ids.add(String(b._id));
    }
    return ids;
  }, [earnedBadges]);

  const API_ORIGIN = useMemo(() => {
    try { return new URL(api.defaults.baseURL || "").origin; }
    catch { return ""; }
  }, []);

  const resolveImage = (badge) => {
    const raw = badge.spriteSmallUrl || badge.spriteLargeUrl || badge.imageUrl || "";
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    return `${API_ORIGIN}${raw.startsWith("/") ? raw : "/" + raw}`;
  };

  const groupedBadges = useMemo(() => {
    const sorted = [...allBadges].sort((a, b) => {
      const ak = a.collectionKey || a.category || "";
      const bk = b.collectionKey || b.category || "";
      if (ak !== bk) return ak.localeCompare(bk);
      return Number(a.orderInCategory || a.index || 0) - Number(b.orderInCategory || b.index || 0);
    });
    const groups = [];
    const seen = new Map();
    for (const badge of sorted) {
      const key = badge.collectionKey || badge.category || "";
      if (!seen.has(key)) { seen.set(key, []); groups.push({ key, badges: seen.get(key) }); }
      seen.get(key).push(badge);
    }
    return groups;
  }, [allBadges]);

  const totalEarned = earnedBadgeIds.size;
  const totalBadges = allBadges.length;
  const pct = totalBadges ? Math.round((totalEarned / totalBadges) * 100) : 0;

  const tile = (badge, isEarned) => {
    const src = resolveImage(badge);
    return (
      <div
        key={badge._id}
        className={`group/badge aspect-square rounded-[10px] flex items-center justify-center ${isEarned ? "pf-tile" : ""}`}
        style={isEarned ? undefined : { boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.03)" }}
        title={`${badge.name || "Badge"}${isEarned ? "" : " (not earned)"}`}
      >
        {src ? (
          <img
            src={src}
            alt={badge.name || "badge"}
            loading="lazy"
            className={`w-[68%] h-[68%] object-contain transition-transform duration-200 ${
              isEarned ? "group-hover/badge:scale-110" : "opacity-[0.12] grayscale"
            }`}
            onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
          />
        ) : (
          <div className={`w-3 h-3 rounded-full ${isEarned ? "bg-white/25" : "bg-white/[0.05]"}`} />
        )}
      </div>
    );
  };

  const header = (
    <div className="pf-panel-head">
      <h3>Badges</h3>
      <span className="text-xs text-text-secondary tabular-nums">
        {totalEarned} of {totalBadges}
      </span>
    </div>
  );

  if (!totalBadges) {
    return (
      <section className="pf-panel">
        {header}
        <p className="px-4 pb-4 pt-3 text-sm text-text-secondary">No badges exist yet.</p>
      </section>
    );
  }

  if (compact) {
    const earned = allBadges.filter((b) => earnedBadgeIds.has(String(b._id)));
    return (
      <section className="pf-panel">
        {header}
        <div className="px-4 pt-3">
          <div className="dash-meter !h-[3px]">
            <span style={{ width: `${pct}%`, background: "var(--pf-accent, var(--color-primary))" }} />
          </div>
        </div>
        <div className="p-4">
          {earned.length ? (
            <div className="grid grid-cols-6 gap-1.5">{earned.slice(0, COMPACT_LIMIT).map((b) => tile(b, true))}</div>
          ) : (
            <p className="text-sm text-text-secondary">No badges earned yet.</p>
          )}
          {onShowAll && (
            <button type="button" onClick={onShowAll} className="dash-btn mt-3 w-full !min-h-[36px]">
              {earned.length > COMPACT_LIMIT ? `See all ${earned.length} earned` : "See all badges"}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="pf-panel">
      {header}
      <div className="p-4 space-y-6">
        {groupedBadges.map(({ key, badges }) => {
          const groupEarned = badges.filter((b) => earnedBadgeIds.has(String(b._id))).length;
          const complete = groupEarned === badges.length;
          return (
            <div key={key}>
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <span className="text-[13px] font-medium text-text-main capitalize">{key ? key.replace(/_/g, " ") : "Other"}</span>
                <span className={`text-xs tabular-nums ${complete ? "text-emerald-400" : "text-text-secondary"}`}>
                  {complete ? "Complete" : `${groupEarned} of ${badges.length}`}
                </span>
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
                {badges.map((badge) => tile(badge, earnedBadgeIds.has(String(badge._id))))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default BadgeDisplay;
