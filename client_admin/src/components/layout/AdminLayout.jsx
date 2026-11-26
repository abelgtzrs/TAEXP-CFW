import { useState, useEffect } from "react";
import { Outlet, Link, NavLink, useLocation } from "react-router-dom";
// eslint-disable-next-line no-unused-vars -- used as <motion.span>, which this lint config doesn't count
import { motion, MotionConfig } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import Header from "./Header";
import BottomNav from "./BottomNav";
import UiCustomizerModal from "../settings/UiCustomizerModal";
import GlobalToastHost from "../ui/GlobalToastHost";
import { LayoutProvider } from "../../context/LayoutContext";
import {
  LayoutDashboard,
  CheckSquare,
  BookOpen,
  Dumbbell,
  Library,
  Users,
  Settings,
  User,
  LogOut,
  Store,
  Image,
  PenSquare,
  ClipboardList,
  Clapperboard,
  Boxes,
  ChevronLeft,
  Settings2,
  DollarSign,
  Music,
  FileSignature,
  Trophy,
  CalendarDays,
  FileText,
  Smartphone,
  Terminal as TerminalIcon,
  Film,
} from "lucide-react";

import { STANDARD_THEME_STORAGE_KEY, STANDARD_ISSUE_DEFAULT } from "../../constants/standardTheme";

const NavItem = ({ to, icon: Icon, children, isCollapsed }) => {
  return (
    <li>
      <NavLink
        to={to}
        title={typeof children === "string" ? children : undefined}
        className="app-nav-link group relative flex items-center rounded-lg px-[9px] py-[7px] text-text-secondary hover:text-text-main"
      >
        {({ isActive }) => (
          <>
            {/* One shared pill that springs to whichever item is active */}
            {isActive && (
              <motion.span
                layoutId="sidebar-active-pill"
                className="app-nav-pill"
                transition={{ type: "spring", stiffness: 520, damping: 40, mass: 0.8 }}
                aria-hidden="true"
              />
            )}
            <span className="app-nav-icon relative flex-none w-[22px] flex items-center justify-center">
              <Icon size={16} />
            </span>
            <span
              className={`relative ml-1.5 overflow-hidden whitespace-nowrap text-xs transition-[max-width,opacity,transform] duration-300 ${
                isCollapsed ? "max-w-0 -translate-x-1 opacity-0" : "max-w-[200px] translate-x-0 opacity-100"
              }`}
            >
              {children}
            </span>
          </>
        )}
      </NavLink>
    </li>
  );
};

// Layout edit mode toggle button shown in the sidebar footer
const LayoutToggleButton = ({ isSidebarCollapsed }) => {
  return (
    <Link
      to="/dashboard/layout-editor"
      className={`w-full flex items-center p-2 rounded-lg text-xs transition-all duration-300 text-text-secondary hover:bg-primary/30 hover:text-white ${isSidebarCollapsed ? "justify-center" : ""}`}
      title="Open Dashboard Layout Editor"
    >
      <LayoutDashboard size={14} className={isSidebarCollapsed ? "" : "mr-2"} />
      <span
        className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
          isSidebarCollapsed ? "w-0 opacity-0" : "w-auto opacity-100"
        }`}
      >
        Edit Layout & Size
      </span>
    </Link>
  );
};

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  // Default: expanded on desktop (lg: >=1024px), collapsed on smaller screens
  // On mobile (<1024px), we treat "collapsed" as hidden/drawer closed, and !collapsed as drawer open
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth < 1024; // collapse (hide) on tablets/phones, expand on desktop by default
    }
    return false;
  });

  // Mobile drawer state - separate from desktop collapse state if needed, but reusing isSidebarCollapsed for simplicity
  // On mobile: isSidebarCollapsed = true (hidden), false = open (drawer)

  const toggleSidebar = () => setIsSidebarCollapsed((p) => !p);

  // ~20% size increase and align numeric width with Tailwind classes below
  const sidebarCollapsedWidth = 48; // w-12 (was ~40)
  const sidebarExpandedWidth = 224; // w-56
  const headerHeight = 48; // compact header height (was 56)
  const sidebarWidth = isSidebarCollapsed ? sidebarCollapsedWidth : sidebarExpandedWidth;

  // Mobile specific: Sidebar is hidden (width 0) when collapsed, full width (or drawer width) when open
  // We'll handle this via CSS classes, but for JS calculations:
  const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;
  const effectiveSidebarWidth = isMobile ? 0 : sidebarWidth;

  const logoImg = import.meta.env.VITE_TAE_LOGO;

  // Load and apply glass + background settings from localStorage
  const loadUiSettings = () => {
    try {
      return {
        pageBgImage: localStorage.getItem("tae.pageBgImage") || null,
        pageBgFit: localStorage.getItem("tae.pageBgFit") || "cover",
        pageBgPosX: Number(localStorage.getItem("tae.pageBgPosX") || 50),
        pageBgPosY: Number(localStorage.getItem("tae.pageBgPosY") || 50),
        pageBgTint: localStorage.getItem("tae.pageBgTint") || "rgba(0,0,0,0)",
        glassBlur: localStorage.getItem("tae.glass.blur") || "8px",
        glassSurfaceAlpha: localStorage.getItem("tae.glass.surfaceAlpha") || "0.6",
      };
    } catch (e) {
      return {
        pageBgImage: null,
        pageBgFit: "cover",
        pageBgPosX: 50,
        pageBgPosY: 50,
        pageBgTint: "rgba(0,0,0,0)",
        glassBlur: "8px",
        glassSurfaceAlpha: "0.6",
      };
    }
  };

  const applyCssVars = (settings) => {
    const root = document.documentElement;
    if (!root) return;
    root.style.setProperty("--glass-blur", settings.glassBlur || "8px");
    root.style.setProperty("--glass-surface-alpha", settings.glassSurfaceAlpha || "0.6");
  };

  const [uiSettings, setUiSettings] = useState(loadUiSettings());

  // Theme & persona settings for live customization
  const getRootVar = (name, fallback) => {
    if (typeof window === "undefined") return fallback;
    const cs = getComputedStyle(document.documentElement);
    const v = cs.getPropertyValue(name);
    return v?.trim() || fallback;
  };

  const loadThemeSettings = () => {
    try {
      // tae.standardTheme.v1 is the SOLE source of truth for colors.
      // tae.theme.* mirror keys are write-only (written by the [theme] effect) and
      // are intentionally NOT read back here — that prevents stale UiCustomizer or
      // old-session values from ever overriding the user's Standard Issue settings.
      let stdTheme = null;
      try {
        const raw = localStorage.getItem(STANDARD_THEME_STORAGE_KEY);
        stdTheme = raw ? JSON.parse(raw) : null;
      } catch {}
      // Seed localStorage on first ever load so it always has an entry
      if (!stdTheme) {
        try {
          localStorage.setItem(STANDARD_THEME_STORAGE_KEY, JSON.stringify(STANDARD_ISSUE_DEFAULT));
        } catch {}
        stdTheme = STANDARD_ISSUE_DEFAULT;
      }
      const sc = stdTheme?.colors || {};
      const st = stdTheme?.text || {};
      const D = STANDARD_ISSUE_DEFAULT;
      return {
        glassEnabled: (localStorage.getItem("tae.glass.enabled") ?? "true") === "true",
        glassBlur: localStorage.getItem("tae.glass.blur") || getRootVar("--glass-blur", "8px"),
        glassSurfaceAlpha: localStorage.getItem("tae.glass.surfaceAlpha") || getRootVar("--glass-surface-alpha", "0.6"),
        primary: sc.primary || D.colors.primary,
        secondary: sc.secondary || D.colors.secondary,
        background: sc.bg || D.colors.bg,
        surface: sc.surface || D.colors.surface,
        textMain: st.main || D.text.main,
        textSecondary: st.secondary || D.text.secondary,
        textTertiary: st.tertiary || D.text.tertiary,
        persona: localStorage.getItem("tae.persona") || "default",
      };
    } catch {
      return {
        glassEnabled: true,
        glassBlur: "8px",
        glassSurfaceAlpha: "0.6",
        primary: STANDARD_ISSUE_DEFAULT.colors.primary,
        secondary: STANDARD_ISSUE_DEFAULT.colors.secondary,
        background: STANDARD_ISSUE_DEFAULT.colors.bg,
        surface: STANDARD_ISSUE_DEFAULT.colors.surface,
        textMain: STANDARD_ISSUE_DEFAULT.text.main,
        textSecondary: STANDARD_ISSUE_DEFAULT.text.secondary,
        textTertiary: STANDARD_ISSUE_DEFAULT.text.tertiary,
        persona: "default",
      };
    }
  };

  const [theme, setTheme] = useState(loadThemeSettings());
  const [presets, setPresets] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tae.theme.presets") || "[]");
    } catch {
      return [];
    }
  });
  const [showCustomizer, setShowCustomizer] = useState(false);

  useEffect(() => {
    applyCssVars(uiSettings);
  }, [uiSettings]);

  useEffect(() => {
    const onStorage = (e) => {
      // tae:settings-changed is a custom event (no e.key). It fires both from this
      // component's own [theme] effect AND from external saves (PersonaEditor).
      // We reload theme state in both cases, but guard against loops with a value
      // comparison — if the new values match current state, React skips the re-render.
      if (!e || !e.key) {
        setUiSettings(loadUiSettings());
        setTheme((prev) => {
          const next = loadThemeSettings();
          return prev.primary === next.primary &&
            prev.secondary === next.secondary &&
            prev.background === next.background &&
            prev.surface === next.surface &&
            prev.textMain === next.textMain &&
            prev.textSecondary === next.textSecondary &&
            prev.textTertiary === next.textTertiary
            ? prev
            : next;
        });
        return;
      }
      if (
        [
          "tae.pageBgImage",
          "tae.pageBgFit",
          "tae.pageBgPosX",
          "tae.pageBgPosY",
          "tae.pageBgTint",
          "tae.glass.blur",
          "tae.glass.surfaceAlpha",
          STANDARD_THEME_STORAGE_KEY,
          "tae.persona",
        ].includes(e.key)
      ) {
        setUiSettings(loadUiSettings());
        setTheme(loadThemeSettings());
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("tae:settings-changed", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("tae:settings-changed", onStorage);
    };
  }, []);

  // Apply theme variables whenever theme changes (live preview + persist)
  useEffect(() => {
    const root = document.documentElement;
    if (!root) return;
    // Glass
    root.setAttribute("data-glass", theme.glassEnabled ? "on" : "off");
    root.style.setProperty("--glass-blur", theme.glassBlur || "8px");
    root.style.setProperty("--glass-surface-alpha", theme.glassSurfaceAlpha || "0.6");
    localStorage.setItem("tae.glass.enabled", String(!!theme.glassEnabled));
    localStorage.setItem("tae.glass.blur", theme.glassBlur || "8px");
    localStorage.setItem("tae.glass.surfaceAlpha", theme.glassSurfaceAlpha || "0.6");
    // Colors
    root.style.setProperty("--color-primary", theme.primary);
    root.style.setProperty("--color-secondary", theme.secondary);
    root.style.setProperty("--color-background", theme.background);
    root.style.setProperty("--color-surface", theme.surface);
    root.style.setProperty("--color-text-main", theme.textMain);
    root.style.setProperty("--color-text-secondary", theme.textSecondary);
    root.style.setProperty("--color-text-tertiary", theme.textTertiary);
    localStorage.setItem("tae.theme.primary", theme.primary);
    localStorage.setItem("tae.theme.secondary", theme.secondary);
    localStorage.setItem("tae.theme.background", theme.background);
    localStorage.setItem("tae.theme.surface", theme.surface);
    localStorage.setItem("tae.theme.textMain", theme.textMain);
    localStorage.setItem("tae.theme.textSecondary", theme.textSecondary);
    localStorage.setItem("tae.theme.textTertiary", theme.textTertiary);
    // Persona
    if (theme.persona) localStorage.setItem("tae.persona", theme.persona);
    // Notify
    window.dispatchEvent(new Event("tae:settings-changed"));
  }, [theme]);

  // Enforce Standard Issue persona defaults if no active persona is set on the user profile.
  // Reading from tae.standardTheme.v1 ensures user-saved Standard Issue colors are applied.
  // We ALSO update `theme` state so the [theme] effect stays in sync and can't later
  // overwrite CSS vars with stale values.
  useEffect(() => {
    if (!user?.activeAbelPersona) {
      const root = document.documentElement;
      if (!root) return;

      const freshTheme = loadThemeSettings();
      // Set --color-bg and --color-tertiary which are not in `theme` state
      root.style.setProperty("--color-bg", freshTheme.background);
      try {
        const raw = localStorage.getItem(STANDARD_THEME_STORAGE_KEY);
        const st = raw ? JSON.parse(raw) : null;
        root.style.setProperty("--color-tertiary", st?.colors?.tertiary || STANDARD_ISSUE_DEFAULT.colors.tertiary);
        root.style.setProperty("--font-main", st?.font || STANDARD_ISSUE_DEFAULT.font);
      } catch {
        root.style.setProperty("--color-tertiary", STANDARD_ISSUE_DEFAULT.colors.tertiary);
        root.style.setProperty("--font-main", STANDARD_ISSUE_DEFAULT.font);
      }
      // Sync theme state — loop-safe because setTheme with identical values is a no-op
      setTheme((prev) =>
        prev.primary === freshTheme.primary &&
        prev.secondary === freshTheme.secondary &&
        prev.background === freshTheme.background &&
        prev.surface === freshTheme.surface &&
        prev.textMain === freshTheme.textMain &&
        prev.textSecondary === freshTheme.textSecondary &&
        prev.textTertiary === freshTheme.textTertiary
          ? prev
          : freshTheme,
      );
    }
  }, [user?.activeAbelPersona]);

  const handleSavePreset = (name) => {
    const id = `${Date.now()}`;
    const entry = { id, name, settings: theme };
    const next = [...presets, entry];
    setPresets(next);
    localStorage.setItem("tae.theme.presets", JSON.stringify(next));
  };
  const handleDeletePreset = (id) => {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    localStorage.setItem("tae.theme.presets", JSON.stringify(next));
  };

  // Right sidebar is now rendered as a header dropdown, so reserve no persistent width.
  useEffect(() => {
    const root = document.documentElement;
    if (root) root.style.setProperty("--right-sidebar-width", "0px");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (root) {
      root.style.setProperty("--left-sidebar-width", `${effectiveSidebarWidth}px`);
      // h-14 (56px) + border-top (1px) + iOS safe-area-inset-bottom
      root.style.setProperty("--bottom-nav-height", "calc(3.5625rem + env(safe-area-inset-bottom))");
    }
  }, [effectiveSidebarWidth, isMobile]);

  return (
    <LayoutProvider>
      <div className="experience-shell relative h-screen w-screen overflow-hidden bg-background text-text-main text-xs">
        {/* Global toast host for cross-app notifications */}
        <GlobalToastHost />
        {/* Default gradient background (visible when no custom image set) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(1200px 400px at 0% 0%, var(--color-primary) 6%, transparent 60%), radial-gradient(1000px 600px at 100% 100%, var(--color-secondary) 5%, transparent 60%), linear-gradient(135deg, var(--color-surface) 0%, var(--color-background) 80%)",
            opacity: 0.08,
          }}
        />
        {/* Page background layer */}
        {uiSettings.pageBgImage && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              backgroundImage: `url(${uiSettings.pageBgImage})`,
              backgroundRepeat: "no-repeat",
              backgroundSize: uiSettings.pageBgFit || "cover",
              backgroundPosition: `${uiSettings.pageBgPosX || 50}% ${uiSettings.pageBgPosY || 50}%`,
            }}
          />
        )}
        {/* Optional tint overlay */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background: uiSettings.pageBgTint }}
        />
        {/* Sidebar full height */}
        {/* Sidebar full height */}
        <aside
          onPointerMove={(e) => {
            // Feeds the cursor-following light in index.css without re-rendering.
            const rect = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
            e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
          }}
          className={`experience-sidebar fixed top-0 left-0 z-50 flex flex-col bg-surface/95 backdrop-blur-md border-r border-gray-700/80 shadow-2xl transition-all duration-500 ease-in-out
            ${isSidebarCollapsed ? "w-12 -translate-x-full lg:translate-x-0" : "w-64 lg:w-56 translate-x-0"}
          `}
          style={{ bottom: "var(--bottom-nav-height)" }}
        >
          {/* Toggle (15px from bottom) - Desktop only */}
          <button
            onClick={toggleSidebar}
            aria-label={isSidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            aria-expanded={!isSidebarCollapsed}
            className="hidden lg:block absolute right-0 translate-x-full bg-surface/80 backdrop-blur-md border border-gray-700/40 rounded-r-md p-1 hover:bg-gray-700/60 transition-all duration-300 shadow-md"
            style={{ bottom: 15 }}
          >
            <ChevronLeft
              size={18}
              className={`text-white transition-transform duration-500 ${isSidebarCollapsed ? "rotate-180" : ""}`}
            />
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={() => setIsSidebarCollapsed(true)}
            aria-label="Close navigation"
            className="lg:hidden absolute top-4 right-4 text-white/70 hover:text-white"
          >
            <ChevronLeft size={24} />
          </button>

          {/* Brand */}
          <div className="sidebar-brand px-2 py-5 flex-shrink-0 border-b border-white/[0.06] mb-4">
            <div className="flex items-center gap-2">
              <span className="sidebar-brand-mark flex-none">
              <div className="w-[26px] h-[26px] rounded-md overflow-hidden bg-primary/40 flex items-center justify-center">
                {logoImg ? (
                  <img src={logoImg} alt="TAE" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-primary font-bold text-[9px] leading-none">TAE</span>
                )}
              </div>
              </span>
              <span
                className={`text-white font-bold text-[10px] tracking-wide transition-all duration-300 overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed ? "max-w-0 opacity-0" : "max-w-[144px] opacity-100"
                }`}
              >
                <span className="block text-xs tracking-tight">The Abel Experience</span>
                <span className="block mt-1 text-[9px] font-medium tracking-widest uppercase text-text-secondary">Management console</span>
              </span>
            </div>
          </div>

          {/* Navigation */}
          <MotionConfig reducedMotion="user">
          <nav aria-label="Main navigation" className="min-h-0 flex-grow space-y-5 overflow-y-auto px-1 pb-2">
            {/* Overview */}
            <div>
              <p
                className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                  isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                }`}
              >
                Overview
              </p>
              <ul className="space-y-0.1">
                <NavItem to="/dashboard" icon={LayoutDashboard} isCollapsed={isSidebarCollapsed}>
                  System Dashboard
                </NavItem>
                <NavItem to="/profile" icon={User} isCollapsed={isSidebarCollapsed}>
                  Account Profile
                </NavItem>
                <NavItem to="/profiles" icon={Users} isCollapsed={isSidebarCollapsed}>
                  Profiles
                </NavItem>
                <NavItem to="/shop" icon={Store} isCollapsed={isSidebarCollapsed}>
                  Storefront
                </NavItem>
              </ul>
            </div>

            {/* Productivity */}
            <div>
              <p
                className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                  isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                }`}
              >
                Productivity
              </p>
              <ul className="space-y-0.1">
                <NavItem to="/tasks" icon={Clapperboard} isCollapsed={isSidebarCollapsed}>
                  Task Administrator
                </NavItem>
                <NavItem to="/habits" icon={CheckSquare} isCollapsed={isSidebarCollapsed}>
                  Habit Tracker
                </NavItem>
                <NavItem to="/books" icon={BookOpen} isCollapsed={isSidebarCollapsed}>
                  Reading Log
                </NavItem>
                <NavItem to="/workouts" icon={Dumbbell} isCollapsed={isSidebarCollapsed}>
                  Training Sessions
                </NavItem>
              </ul>
            </div>

            {/* Collections */}
            <div>
              <p
                className={`px-1 text-[11px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                  isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                }`}
              >
                Digital Asset Admin
              </p>
              <ul className="space-y-0.1">
                <NavItem to="/collections" icon={Boxes} isCollapsed={isSidebarCollapsed}>
                  Collection Index
                </NavItem>
                <NavItem to="/pokedex" icon={Image} isCollapsed={isSidebarCollapsed}>
                  Pokémon Index
                </NavItem>
                <NavItem to="/admin/pokemon-editor" icon={PenSquare} isCollapsed={isSidebarCollapsed}>
                  Pokémon Data Manager
                </NavItem>
                <NavItem to="/admin/habbo-rares" icon={Boxes} isCollapsed={isSidebarCollapsed}>
                  Habbo Rares Manager
                </NavItem>
                <NavItem to="/admin/snoopys" icon={Boxes} isCollapsed={isSidebarCollapsed}>
                  Snoopy Manager
                </NavItem>
                <NavItem to="/admin/badge-collections" icon={Trophy} isCollapsed={isSidebarCollapsed}>
                  Badge Manager
                </NavItem>
              </ul>
            </div>

            {/* Finance */}
            <div>
              <p
                className={`px-1 text-[11px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                  isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                }`}
              >
                Finance
              </p>
              <ul className="space-y-0.1">
                <NavItem to="/finance" icon={DollarSign} isCollapsed={isSidebarCollapsed}>
                  Console
                </NavItem>
                <NavItem to="/finance/rich" icon={DollarSign} isCollapsed={isSidebarCollapsed}>
                  Dashboard
                </NavItem>
              </ul>
            </div>

            {/* Media */}
            <div>
              <p
                className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                  isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                }`}
              >
                Media
              </p>
              <ul className="space-y-0.1">
                <NavItem to="/media" icon={Film} isCollapsed={isSidebarCollapsed}>
                  Movies &amp; Games
                </NavItem>
                <NavItem to="/spotify-stats" icon={Music} isCollapsed={isSidebarCollapsed}>
                  Spotify Analytics
                </NavItem>
                {user?.role === "admin" && (
                  <NavItem to="/admin/strokes" icon={Music} isCollapsed={isSidebarCollapsed}>
                    Strokes Lyrics
                  </NavItem>
                )}
              </ul>
            </div>

            {/* Sports */}
            <div>
              <p
                className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                  isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                }`}
              >
                Sports
              </p>
              <ul className="space-y-0.1">
                <NavItem to="/football-tracker" icon={Trophy} isCollapsed={isSidebarCollapsed}>
                  Football Tracker
                </NavItem>
                <NavItem to="/baseball-tracker" icon={Trophy} isCollapsed={isSidebarCollapsed}>
                  Baseball Tracker
                </NavItem>
              </ul>
            </div>

            {/* Admin */}
            {user?.role === "admin" && (
              <div className="space-y-0.1">
                {/* Admin: Content */}
                <div>
                  <p
                    className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                      isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                    }`}
                  >
                    Volume Administration
                  </p>
                  <ul className="space-y-1">
                    <NavItem to="/admin/volume-studio" icon={PenSquare} isCollapsed={isSidebarCollapsed}>
                      Volume Studio
                    </NavItem>
                    <NavItem
                      to={isMobile ? "/admin/volumes-mobile" : "/admin/volumes"}
                      icon={Library}
                      isCollapsed={isSidebarCollapsed}
                    >
                      JSON Parser
                    </NavItem>
                    <NavItem to="/admin/volumes-mobile" icon={Smartphone} isCollapsed={isSidebarCollapsed}>
                      JSON Parser (Mobile)
                    </NavItem>
                    <NavItem to="/admin/volume-workbench" icon={FileSignature} isCollapsed={isSidebarCollapsed}>
                      Workbench
                    </NavItem>
                    <NavItem to="/admin/blessings" icon={ClipboardList} isCollapsed={isSidebarCollapsed}>
                      Blessings Library
                    </NavItem>
                    <NavItem to="/admin/blessings/usage" icon={ClipboardList} isCollapsed={isSidebarCollapsed}>
                      Blessings Usage
                    </NavItem>
                    <NavItem to="/daily-drafts" icon={FileText} isCollapsed={isSidebarCollapsed}>
                      Daily Drafts
                    </NavItem>
                  </ul>
                </div>
                {/* Admin: Fitness */}
                <div>
                  <p
                    className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                      isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                    }`}
                  >
                    Activity Tracking
                  </p>
                  <ul className="space-y-0.1">
                    <NavItem to="/admin/exercises" icon={Settings} isCollapsed={isSidebarCollapsed}>
                      Exercise Schema
                    </NavItem>
                    <NavItem to="/admin/templates" icon={Settings} isCollapsed={isSidebarCollapsed}>
                      Workout Templates
                    </NavItem>
                  </ul>
                </div>

                {/* Admin: System */}
                <div>
                  <p
                    className={`px-1 text-[10px] font-semibold text-text-tertiary uppercase mb-1 transition-all ${
                      isSidebarCollapsed ? "opacity-0 h-0 mb-0" : "opacity-100 h-auto mb-1"
                    }`}
                  >
                    System
                  </p>
                  <ul className="space-y-1">
                    <NavItem to="/admin/users" icon={Users} isCollapsed={isSidebarCollapsed}>
                      User Directory Admin
                    </NavItem>
                  </ul>
                  <ul className="space-y-1">
                    <NavItem to="/admin/calendar" icon={CalendarDays} isCollapsed={isSidebarCollapsed}>
                      Calendar Admin
                    </NavItem>
                  </ul>
                  <ul className="space-y-1">
                    <NavItem to="/settings" icon={Settings2} isCollapsed={isSidebarCollapsed}>
                      System Settings
                    </NavItem>
                    <NavItem to="/terminal" icon={TerminalIcon} isCollapsed={isSidebarCollapsed}>
                      Public Terminal
                    </NavItem>
                  </ul>
                </div>
              </div>
            )}
          </nav>
          </MotionConfig>

          {/* Footer buttons */}
          <div className="sidebar-footer mt-auto flex-shrink-0 border-t border-gray-700/50 pt-2 px-1 pb-3 space-y-2">
            <LayoutToggleButton isSidebarCollapsed={isSidebarCollapsed} />
            <button
              onClick={() => setShowCustomizer(true)}
              className={`w-full flex items-center p-2 rounded-lg text-xs text-text-secondary hover:bg-primary/30 hover:text-white transition-all duration-300 ${
                isSidebarCollapsed ? "justify-center" : ""
              }`}
              title="Customize UI (glass, colors, Archetype)"
            >
              <Settings2 size={14} className={isSidebarCollapsed ? "" : "mr-2"} />
              <span
                className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed ? "w-0 opacity-0" : "w-auto opacity-100"
                }`}
              >
                Customize UI
              </span>
            </button>
            {/* Logout */}
            <button
              onClick={logout}
              className={`w-full flex items-center p-2 rounded-lg text-xs text-text-secondary hover:bg-red-800/50 hover:text-white transition-all duration-300 ${
                isSidebarCollapsed ? "justify-center" : ""
              }`}
            >
              <LogOut size={14} className={isSidebarCollapsed ? "" : "mr-2"} />
              <span
                className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
                  isSidebarCollapsed ? "w-0 opacity-0" : "w-auto opacity-100"
                }`}
              >
                Logout
              </span>
            </button>
          </div>
        </aside>

        {/* UI Customizer Modal */}
        <UiCustomizerModal
          open={showCustomizer}
          onClose={() => setShowCustomizer(false)}
          settings={theme}
          onChange={(s) => setTheme(s)}
          presets={presets}
          onSavePreset={handleSavePreset}
          onDeletePreset={handleDeletePreset}
          anchorLeft={effectiveSidebarWidth}
          anchorBottom={8}
        />

        {/* Header offset by left sidebar */}
        <div
          className="fixed top-0 right-0 z-40 transition-[left,width] duration-500"
          style={{ left: effectiveSidebarWidth, right: 0, height: headerHeight }}
        >
          <Header />
        </div>

        {/* Main content */}
        <main
          className="absolute overflow-hidden flex flex-col z-10"
          style={{
            left: effectiveSidebarWidth,
            top: headerHeight,
            right: 0,
            bottom: "var(--bottom-nav-height)",
          }}
        >
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7 min-h-0">
            <div key={pathname} className="route-enter mx-auto w-full" style={{ maxWidth: 1600 }}>
              <Outlet />
            </div>
          </div>
        </main>

        {/* Mobile Bottom Navigation */}
        <MotionConfig reducedMotion="user">
          <BottomNav onMenuClick={toggleSidebar} />
        </MotionConfig>

        {/* Mobile Sidebar Overlay - Close when clicking outside */}
        {!isSidebarCollapsed && isMobile && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            style={{ bottom: "64px" }}
            onClick={() => setIsSidebarCollapsed(true)}
          />
        )}
      </div>
    </LayoutProvider>
  );
};

export default AdminLayout;
