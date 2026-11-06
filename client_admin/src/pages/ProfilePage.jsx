import { useState, useEffect } from "react";
// eslint-disable-next-line no-unused-vars -- used as <motion.div> / <motion.span>
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getAssetUrl } from "../services/api";
import { ArrowLeft, Images, Award, BarChart2, LayoutGrid, Settings, Pencil } from "lucide-react";
import { useAppearance, AVATAR_SHAPE_RADIUS, AVATAR_RING_PAD } from "../hooks/useAppearance";
import OverviewTab from "./profile/OverviewTab";
import CollectionsTab from "./profile/CollectionsTab";
import BadgesTab from "./profile/BadgesTab";
import StatsTab from "./profile/StatsTab";
import EditTab from "./profile/EditTab";
import { getAvatarUrl } from "../utils/avatar";

/**
 * ProfilePage - Redesigned user profile dashboard.
 * See DEVNOTES/PROFILEPAGE_NOTES.md for architecture documentation.
 */

const TABS = [
  { id: "overview", label: "Overview", Icon: LayoutGrid },
  { id: "collections", label: "Collections", Icon: Images },
  { id: "badges", label: "Badges", Icon: Award },
  { id: "stats", label: "Stats", Icon: BarChart2 },
  { id: "edit", label: "Edit", Icon: Settings },
];

const EMPTY_COLLECTIONS = {
  pokemon: [],
  snoopy: [],
  habbo: [],
  yugioh: [],
  completion: null,
  loading: false,
  loaded: false,
  error: "",
};

function ProfileSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="w-full rounded-2xl bg-white/[0.05]" style={{ height: 240 }} />
      <div className="px-4 -mt-14 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:px-6">
        <div className="w-28 h-28 rounded-full bg-white/10 border-4 border-background shrink-0" />
        <div className="space-y-2 pb-2">
          <div className="h-8 w-48 bg-white/10 rounded-lg mx-auto sm:mx-0" />
          <div className="h-3 w-32 bg-white/[0.06] rounded mx-auto sm:mx-0" />
        </div>
      </div>
      <div className="mt-6 h-[68px] rounded-[14px] bg-white/[0.04]" />
    </div>
  );
}

const ProfilePage = () => {
  const { user: authUser } = useAuth();
  const { userId } = useParams();
  const isReadOnly = Boolean(userId);
  const [viewedUser, setViewedUser] = useState(null);
  const [allBadges, setAllBadges] = useState([]);
  const [earnedBadges, setEarnedBadges] = useState([]);
  const [dashboardStats, setDashboardStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [collectionsState, setCollectionsState] = useState(EMPTY_COLLECTIONS);

  const [bannerHeightPx, setBannerHeightPx] = useState(() => {
    if (typeof window === "undefined") return 260;
    const v = Number(localStorage.getItem("tae.profile.bannerHeightPx"));
    return isFinite(v) && v > 0 ? Math.min(520, Math.max(160, v)) : 260;
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setActiveTab("overview");
    setCollectionsState({ ...EMPTY_COLLECTIONS });

    (async () => {
      try {
        const [profileRes, badgesRes, statsRes, earnedRes] = await Promise.all([
          isReadOnly ? api.get(`/users/profiles/${userId}`) : Promise.resolve(null),
          api.get("/badges/base"),
          api.get(isReadOnly ? `/users/profiles/${userId}/dashboard-stats` : "/users/me/dashboard-stats"),
          api.get(isReadOnly ? `/badges/earned/${userId}` : "/badges/earned"),
        ]);
        if (cancelled) return;
        if (profileRes) setViewedUser(profileRes.data.data);
        setAllBadges(badgesRes.data.data);
        setDashboardStats(statsRes.data.data);
        setEarnedBadges(earnedRes.data.data || []);
      } catch (err) {
        console.error("Failed to load profile data:", err);
        if (!cancelled) setError(err.response?.data?.message || "Failed to load profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isReadOnly, userId]);

  useEffect(() => {
    if (activeTab !== "collections") return;
    if (collectionsState.loaded || collectionsState.loading) return;
    (async () => {
      setCollectionsState((s) => ({ ...s, loading: true, error: "" }));
      try {
        const collectionPath = isReadOnly ? `/users/profiles/${userId}/collection` : "/users/me/collection";
        const completionPath = isReadOnly
          ? `/users/profiles/${userId}/collection-completion`
          : "/users/me/collection-completion";
        const [p, s, h, y, completion] = await Promise.all([
          api.get(`${collectionPath}/pokemon`),
          api.get(`${collectionPath}/snoopy`),
          api.get(`${collectionPath}/habbo`),
          api.get(`${collectionPath}/yugioh`),
          api.get(completionPath),
        ]);
        setCollectionsState({
          pokemon: p.data?.data || [],
          snoopy: s.data?.data || [],
          habbo: h.data?.data || [],
          yugioh: y.data?.data || [],
          completion: completion.data?.data || null,
          loading: false,
          loaded: true,
          error: "",
        });
      } catch (e) {
        console.error("Failed to load collections:", e);
        setCollectionsState((prev) => ({ ...prev, loading: false, error: "Failed to load collections." }));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isReadOnly, userId]);

  useEffect(() => {
    try {
      localStorage.setItem("tae.profile.bannerHeightPx", String(bannerHeightPx));
    } catch { /* storage unavailable */ }
  }, [bannerHeightPx]);

  const appearance = useAppearance();
  const user = isReadOnly ? viewedUser : authUser;

  if (loading) return <ProfileSkeleton />;
  if (error || !user) {
    return (
      <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-6 text-center">
        <p className="text-sm text-red-300">{error || "Profile not found."}</p>
        {isReadOnly && (
          <Link to="/profiles" className="mt-4 inline-flex items-center gap-2 text-sm text-primary hover:text-white">
            <ArrowLeft size={15} /> Back to profiles
          </Link>
        )}
      </div>
    );
  }

  const personaAccent = user?.activeAbelPersona?.colors?.primary || "#22d3ee";
  const accent = isReadOnly ? personaAccent : appearance.accentOverride || personaAccent;
  const avatarRadius = isReadOnly ? "50%" : AVATAR_SHAPE_RADIUS[appearance.avatarShape] || "50%";
  const ringPad = (isReadOnly ? 3 : AVATAR_RING_PAD[appearance.avatarRing] || 3) + 1;
  const avatarGlow = isReadOnly ? 45 : appearance.avatarGlow;
  const glowAlpha = Math.round((avatarGlow / 100) * 80).toString(16).padStart(2, "0");
  const avatarUrl = getAvatarUrl(user);
  const bannerUrl = getAssetUrl(user?.bannerImage, null);
  const totalCollectibles =
    (user?.pokemonCollection?.length || 0) +
    (user?.snoopyArtCollection?.length || 0) +
    (user?.habboRares?.length || 0) +
    (user?.yugiohCards?.length || 0);
  const streak = dashboardStats?.activeStreaks ?? user.currentLoginStreak ?? 0;
  const visibleTabs = isReadOnly ? TABS.filter((tab) => tab.id !== "edit") : TABS;

  const xp = user?.experience || 0;
  const xpNext = user?.xpToNextLevel || 0;
  const xpPct = xpNext > 0 ? Math.max(0, Math.min(100, (xp / xpNext) * 100)) : 0;
  const joined = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })
    : null;

  const ledger = [
    { key: "level", value: user.level ?? 1, sub: xpNext > 0 ? `${xp.toLocaleString()} / ${xpNext.toLocaleString()} XP` : "Level" },
    (isReadOnly || appearance.showStreakChip) && { key: "streak", value: streak, sub: "day streak" },
    (isReadOnly || appearance.showItemsChip) && { key: "items", value: totalCollectibles.toLocaleString(), sub: "collectibles" },
    (isReadOnly || appearance.showBadgesChip) && {
      key: "badges",
      value: earnedBadges.length,
      sub: allBadges.length ? `of ${allBadges.length} badges` : "badges",
    },
    joined && { key: "joined", value: joined, sub: "member since" },
  ].filter(Boolean);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        style={{ "--pf-accent": accent }}
      >
        {isReadOnly && (
          <Link
            to="/profiles"
            className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-text-secondary transition-colors hover:text-white"
          >
            <ArrowLeft size={14} /> All profiles
          </Link>
        )}

        {/* HERO */}
        <div className="relative">
          <div
            className="relative w-full overflow-hidden rounded-2xl transition-[height] duration-500"
            style={{ height: bannerHeightPx }}
          >
            {bannerUrl ? (
              <motion.div
                className="absolute inset-0"
                initial={{ scale: 1.06 }}
                animate={{ scale: 1 }}
                transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  backgroundImage: `url(${bannerUrl})`,
                  backgroundSize: user.bannerFitMode || "cover",
                  backgroundPosition: `${user.bannerPositionX ?? 50}% ${user.bannerPositionY ?? 50}%`,
                }}
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse 80% 120% at 0% 0%, ${accent}38 0%, transparent 60%), radial-gradient(ellipse 60% 90% at 100% 100%, ${accent}1c 0%, transparent 60%), var(--color-surface)`,
                }}
              />
            )}
            {/* Fades into the page so the identity block sits on solid ground. */}
            <div
              className="absolute inset-x-0 bottom-0 h-2/3"
              style={{ background: "linear-gradient(to top, var(--color-bg) 0%, color-mix(in srgb, var(--color-bg) 55%, transparent) 45%, transparent 100%)" }}
            />
            <div className="absolute inset-0 rounded-2xl pointer-events-none" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)" }} />
          </div>

          {/* Identity */}
          <div className="-mt-16 sm:-mt-20 px-3 sm:px-6 relative z-10">
            <div className="flex flex-col items-center sm:flex-row sm:items-end gap-4 sm:gap-6">
              <div
                className="pf-ring shrink-0 relative"
                role="img"
                aria-label={xpNext > 0 ? `Level ${user.level}, ${Math.round(xpPct)}% to next level` : `Level ${user.level}`}
                style={{
                  "--pf-xp": xpPct,
                  borderRadius: avatarRadius,
                  padding: ringPad,
                  boxShadow:
                    avatarGlow > 0
                      ? `0 0 28px ${accent}${glowAlpha}, 0 12px 32px rgba(0,0,0,0.5)`
                      : "0 12px 32px rgba(0,0,0,0.5)",
                }}
              >
                <div className="overflow-hidden" style={{ borderRadius: avatarRadius, padding: 3, background: "var(--color-bg)" }}>
                  <img
                    src={avatarUrl}
                    alt=""
                    style={{ borderRadius: avatarRadius }}
                    className="w-24 h-24 sm:w-[128px] sm:h-[128px] object-cover block"
                  />
                </div>
                <div
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-6 rounded-full px-2.5 flex items-center text-[11px] font-bold tabular-nums leading-none shadow-lg"
                  style={{ background: accent, color: "#000", boxShadow: "0 0 0 3px var(--color-bg)" }}
                >
                  Lv {user.level}
                </div>
              </div>

              <div className="flex-1 min-w-0 text-center sm:text-left sm:pb-2">
                {user?.equippedTitle?.titleBase?.name && (
                  <p className="mb-1.5 text-[13px] font-medium" style={{ color: accent }}>
                    {user.equippedTitle.titleBase.name}
                  </p>
                )}
                <h1 className="text-[2rem] sm:text-[2.75rem] font-bold text-white tracking-[-0.035em] leading-[0.95] break-words">
                  {user.username}
                </h1>
                {user?.motto && (
                  <p className="mt-2.5 text-sm text-text-secondary leading-snug max-w-md mx-auto sm:mx-0">{user.motto}</p>
                )}
              </div>

              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setActiveTab("edit")}
                  className="dash-btn !min-h-[38px] !px-4 !text-[13px] !rounded-[10px] sm:mb-2 backdrop-blur-md"
                >
                  <Pencil size={13} /> Edit profile
                </button>
              )}
            </div>
          </div>
        </div>

        {/* LEDGER */}
        <div className="pf-panel pf-ledger mt-6 overflow-hidden" style={{ "--pf-cols": ledger.length }}>
          {ledger.map(({ key, value, sub }) => (
            <div key={key} className="min-w-0">
              <p className="text-lg sm:text-xl font-semibold text-text-main tabular-nums tracking-[-0.02em] leading-tight truncate">
                {value}
              </p>
              <p className="mt-0.5 text-xs text-text-secondary truncate">{sub}</p>
              {key === "level" && xpNext > 0 && (
                <div className="dash-meter mt-2 !h-[3px]">
                  <span style={{ width: `${xpPct}%`, background: accent }} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* TABS */}
        <nav className="mt-5 overflow-x-auto scrollbar-hide -mx-1 px-1" aria-label="Profile sections">
          <div className="pf-tabs w-max" role="tablist">
            {// eslint-disable-next-line no-unused-vars -- Icon is rendered as <Icon>
            visibleTabs.map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={isActive ? "is-active" : ""}
                >
                  {isActive && (
                    <motion.span
                      layoutId="profile-tab-pill"
                      className="pf-tab-pill"
                      transition={{ type: "spring", stiffness: 480, damping: 40 }}
                    />
                  )}
                  <Icon size={14} className="relative shrink-0" style={isActive ? { color: accent } : undefined} />
                  <span className="relative">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* TAB CONTENT */}
        <div className="pt-5 pb-12">
          <AnimatePresence mode="wait" initial={false}>
            {activeTab === "overview" && (
              <OverviewTab
                key="overview"
                allBadges={allBadges}
                earnedBadges={earnedBadges}
                user={user}
                accent={accent}
                onShowBadges={() => setActiveTab("badges")}
              />
            )}
            {activeTab === "collections" && (
              <CollectionsTab key="collections" collectionsState={collectionsState} accent={accent} />
            )}
            {activeTab === "badges" && (
              <BadgesTab key="badges" allBadges={allBadges} earnedBadges={earnedBadges} user={user} />
            )}
            {activeTab === "stats" && <StatsTab key="stats" stats={dashboardStats} />}
            {!isReadOnly && activeTab === "edit" && (
              <EditTab key="edit" bannerHeightPx={bannerHeightPx} setBannerHeightPx={setBannerHeightPx} accent={accent} />
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </MotionConfig>
  );
};

export default ProfilePage;
