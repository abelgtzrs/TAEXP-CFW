import { useState, useEffect } from "react";
import { Outlet, Link, NavLink, useLocation } from "react-router-dom";
// eslint-disable-next-line no-unused-vars -- used as <motion.span>, which this lint config doesn't count
import { motion, MotionConfig } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import Header from "./Header";
import BottomNav from "./BottomNav";
import SidebarProfile from "./SidebarProfile";
import SidebarNowPlaying from "./SidebarNowPlaying";
import CheckInReminders from "./CheckInReminders";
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
  User,
  LogOut,
  Store,
  Image,
  PenSquare,
  ClipboardList,
  Boxes,
  Settings2,
  Music,
  FileSignature,
  Trophy,
  CalendarDays,
  FileText,
  Smartphone,
  Film,
  ListTodo,
  Database,
  Armchair,
  Dog,
  Gamepad2,
  Award,
  Wallet,
  PieChart,
  Guitar,
  CircleDot,
  ScrollText,
  Activity,
  LayoutTemplate,
  Palette,
  BarChart3,
  PanelLeft,
  X,
  Terminal as TerminalIcon,
} from "lucide-react";

import { STANDARD_THEME_STORAGE_KEY, STANDARD_ISSUE_DEFAULT } from "../../constants/standardTheme";

const SidebarLabel = ({ isCollapsed, children }) => (
  <span
    className={`relative overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ${
      isCollapsed ? "ml-0 max-w-0 opacity-0" : "ml-2.5 max-w-[200px] opacity-100"
    }`}
  >
    {children}
  </span>
);

const NavItem = ({ to, end, icon: Icon, children, isCollapsed }) => (
  <li>
    <NavLink to={to} end={end} title={isCollapsed ? children : undefined} className="sidebar-row">
      {({ isActive }) => (
        <>
          {/* One shared pill that springs to whichever item is active */}
          {isActive && (
            <motion.span
              layoutId="sidebar-active-pill"
              className="sidebar-active-pill"
              transition={{ type: "spring", stiffness: 520, damping: 40, mass: 0.8 }}
              aria-hidden="true"
            />
          )}
          <Icon size={16} strokeWidth={1.75} className="sidebar-icon" aria-hidden="true" />
          <SidebarLabel isCollapsed={isCollapsed}>{children}</SidebarLabel>
        </>
      )}
    </NavLink>
  </li>
);

// The heading keeps its height in the collapsed rail (it becomes a hairline), so icons don't jump.
const NavSection = ({ title, isCollapsed, children }) => (
  <div>
    <p className={`sidebar-section-title ${isCollapsed ? "is-collapsed" : ""}`}>
      <span>{title}</span>
    </p>
    <ul>{children}</ul>
  </div>
);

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

  // Keep numeric widths aligned with the Tailwind classes on <aside> below
  const sidebarCollapsedWidth = 56; // w-14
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
      <div className="experience-shell flex h-dvh w-screen flex-col overflow-hidden bg-background text-text-main text-xs">
        {/* Everything above the bottom nav. `contain: layout` makes fixed-position children (modals,
            drawers, pinned bars) size to this area, so nothing can sit behind the nav. */}
        <div className="relative min-h-0 flex-1 overflow-hidden" style={{ contain: "layout" }}>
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
        <aside
          className={`experience-sidebar fixed top-0 left-0 z-50 flex flex-col border-r transition-all duration-300 ease-out
            ${isSidebarCollapsed ? "w-14 invisible -translate-x-full lg:visible lg:translate-x-0" : "w-64 lg:w-56 translate-x-0"}
          `}
          style={{ bottom: 0 }}
        >
          {/* Brand: same height as the header so their bottom borders line up */}
          <div className="sidebar-brand" style={{ height: headerHeight }}>
            <div className="w-6 h-6 flex-none rounded-md overflow-hidden bg-primary/15 flex items-center justify-center">
              {logoImg ? (
                <img src={logoImg} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-primary font-bold text-[9px] leading-none" aria-hidden="true">
                  TAE
                </span>
              )}
            </div>
            <SidebarLabel isCollapsed={isSidebarCollapsed}>The Abel Experience</SidebarLabel>
            <button
              onClick={() => setIsSidebarCollapsed(true)}
              aria-label="Close navigation"
              className="lg:hidden ml-auto p-2 text-text-secondary hover:text-text-main"
            >
              <X size={18} />
            </button>
          </div>

          <SidebarProfile
            isCollapsed={isSidebarCollapsed}
            onNavigate={() => isMobile && setIsSidebarCollapsed(true)}
          />
          <SidebarNowPlaying
            isCollapsed={isSidebarCollapsed}
            onNavigate={() => isMobile && setIsSidebarCollapsed(true)}
          />

          {/* Navigation */}
          <MotionConfig reducedMotion="user">
          <nav aria-label="Main navigation" className="sidebar-nav scrollbar-hide">
            {/* Overview */}
            <NavSection title="Overview" isCollapsed={isSidebarCollapsed}>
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
            </NavSection>

            {/* Productivity */}
            <NavSection title="Productivity" isCollapsed={isSidebarCollapsed}>
              <NavItem to="/tasks" icon={ListTodo} isCollapsed={isSidebarCollapsed}>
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
            </NavSection>

            {/* Collections */}
            <NavSection title="Digital Asset Admin" isCollapsed={isSidebarCollapsed}>
              <NavItem to="/collections" icon={Boxes} isCollapsed={isSidebarCollapsed}>
                Collection Index
              </NavItem>
              <NavItem to="/pokedex" icon={Image} isCollapsed={isSidebarCollapsed}>
                Pokémon Index
              </NavItem>
              <NavItem to="/admin/pokemon-editor" icon={Database} isCollapsed={isSidebarCollapsed}>
                Pokémon Data Manager
              </NavItem>
              <NavItem to="/admin/pokemon-runs" icon={Gamepad2} isCollapsed={isSidebarCollapsed}>
                Pokémon Runs
              </NavItem>
              <NavItem to="/admin/habbo-rares" icon={Armchair} isCollapsed={isSidebarCollapsed}>
                Habbo Rares Manager
              </NavItem>
              <NavItem to="/admin/snoopys" icon={Dog} isCollapsed={isSidebarCollapsed}>
                Snoopy Manager
              </NavItem>
              <NavItem to="/admin/badge-collections" icon={Award} isCollapsed={isSidebarCollapsed}>
                Badge Manager
              </NavItem>
            </NavSection>

            {/* Finance */}
            <NavSection title="Finance" isCollapsed={isSidebarCollapsed}>
              <NavItem to="/finance" end icon={Wallet} isCollapsed={isSidebarCollapsed}>
                Console
              </NavItem>
              <NavItem to="/finance/rich" icon={PieChart} isCollapsed={isSidebarCollapsed}>
                Dashboard
              </NavItem>
            </NavSection>

            {/* Media */}
            <NavSection title="Media" isCollapsed={isSidebarCollapsed}>
              <NavItem to="/media" icon={Film} isCollapsed={isSidebarCollapsed}>
                {"Movies & Games"}
              </NavItem>
              <NavItem to="/spotify-stats" icon={Music} isCollapsed={isSidebarCollapsed}>
                Spotify Analytics
              </NavItem>
              {user?.role === "admin" && (
                <NavItem to="/admin/strokes" icon={Guitar} isCollapsed={isSidebarCollapsed}>
                  Strokes Lyrics
                </NavItem>
              )}
            </NavSection>

            {/* Sports */}
            <NavSection title="Sports" isCollapsed={isSidebarCollapsed}>
              <NavItem to="/football-tracker" icon={Trophy} isCollapsed={isSidebarCollapsed}>
                Football Tracker
              </NavItem>
              <NavItem to="/baseball-tracker" icon={CircleDot} isCollapsed={isSidebarCollapsed}>
                Baseball Tracker
              </NavItem>
            </NavSection>

            {/* Admin */}
            {user?.role === "admin" && (
              <>
                {/* Admin: Content */}
                <NavSection title="Volume Administration" isCollapsed={isSidebarCollapsed}>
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
                  <NavItem to="/admin/blessings" end icon={ScrollText} isCollapsed={isSidebarCollapsed}>
                    Blessings Library
                  </NavItem>
                  <NavItem to="/admin/blessings/usage" icon={BarChart3} isCollapsed={isSidebarCollapsed}>
                    Blessings Usage
                  </NavItem>
                  <NavItem to="/daily-drafts" icon={FileText} isCollapsed={isSidebarCollapsed}>
                    Daily Drafts
                  </NavItem>
                </NavSection>
                {/* Admin: Fitness */}
                <NavSection title="Activity Tracking" isCollapsed={isSidebarCollapsed}>
                  <NavItem to="/admin/exercises" icon={Activity} isCollapsed={isSidebarCollapsed}>
                    Exercise Schema
                  </NavItem>
                  <NavItem to="/admin/templates" icon={ClipboardList} isCollapsed={isSidebarCollapsed}>
                    Workout Templates
                  </NavItem>
                </NavSection>

                {/* Admin: System */}
                <NavSection title="System" isCollapsed={isSidebarCollapsed}>
                  <NavItem to="/admin/users" icon={Users} isCollapsed={isSidebarCollapsed}>
                    User Directory Admin
                  </NavItem>
                  <NavItem to="/admin/calendar" icon={CalendarDays} isCollapsed={isSidebarCollapsed}>
                    Calendar Admin
                  </NavItem>
                  <NavItem to="/settings" icon={Settings2} isCollapsed={isSidebarCollapsed}>
                    System Settings
                  </NavItem>
                  <NavItem to="/terminal" icon={TerminalIcon} isCollapsed={isSidebarCollapsed}>
                    Public Terminal
                  </NavItem>
                </NavSection>
              </>
            )}
          </nav>
          </MotionConfig>

          {/* Footer actions */}
          <div className="sidebar-footer">
            <Link
              to="/dashboard/layout-editor"
              className="sidebar-row"
              title={isSidebarCollapsed ? "Edit layout" : undefined}
            >
              <LayoutTemplate size={16} strokeWidth={1.75} className="sidebar-icon" aria-hidden="true" />
              <SidebarLabel isCollapsed={isSidebarCollapsed}>Edit layout</SidebarLabel>
            </Link>
            <button
              onClick={() => setShowCustomizer(true)}
              className="sidebar-row"
              title={isSidebarCollapsed ? "Customize UI" : undefined}
            >
              <Palette size={16} strokeWidth={1.75} className="sidebar-icon" aria-hidden="true" />
              <SidebarLabel isCollapsed={isSidebarCollapsed}>Customize UI</SidebarLabel>
            </button>
            <CheckInReminders showSwitch={isMobile} />
            <button onClick={logout} className="sidebar-row" title={isSidebarCollapsed ? "Log out" : undefined}>
              <LogOut size={16} strokeWidth={1.75} className="sidebar-icon" aria-hidden="true" />
              <SidebarLabel isCollapsed={isSidebarCollapsed}>Log out</SidebarLabel>
            </button>
            <button
              onClick={toggleSidebar}
              aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!isSidebarCollapsed}
              className="sidebar-row sidebar-toggle"
              title={isSidebarCollapsed ? "Expand sidebar" : undefined}
            >
              <PanelLeft size={16} strokeWidth={1.75} className="sidebar-icon" aria-hidden="true" />
              <SidebarLabel isCollapsed={isSidebarCollapsed}>Collapse sidebar</SidebarLabel>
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
          className="fixed top-0 right-0 z-40 transition-[left,width] duration-300 ease-out"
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
            bottom: 0,
          }}
        >
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-7 min-h-0">
            <div key={pathname} className="route-enter mx-auto w-full" style={{ maxWidth: 1600 }}>
              <Outlet />
            </div>
          </div>
        </main>

        {/* Mobile Sidebar Overlay - Close when clicking outside */}
        {!isSidebarCollapsed && isMobile && (
          <div
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setIsSidebarCollapsed(true)}
          />
        )}
        </div>

        {/* Bottom navigation, in its own row below the page */}
        <MotionConfig reducedMotion="user">
          <BottomNav onMenuClick={toggleSidebar} />
        </MotionConfig>
      </div>
    </LayoutProvider>
  );
};

export default AdminLayout;
