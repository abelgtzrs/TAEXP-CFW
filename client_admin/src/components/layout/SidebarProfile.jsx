import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { DEFAULT_AVATAR, getAvatarUrl } from "../../utils/avatar";
import SidebarStreak from "./SidebarStreak";

const ROLE_LABELS = { admin: "Admin", wife_of_the_year: "Wife of the Year", user: "Member" };

// Signed-in user at the top of the sidebar: avatar with an XP ring linking to the profile, plus the login streak.
export default function SidebarProfile({ isCollapsed, onNavigate }) {
  const { user } = useAuth();

  const name = user?.username || "User";
  const level = user?.level || 1;
  const xp = user?.experience || 0;
  const xpGoal = user?.xpToNextLevel || 0;
  const xpPct = xpGoal > 0 ? Math.min(100, (xp / xpGoal) * 100) : 0;
  const xpText = `${xp.toLocaleString()} of ${xpGoal.toLocaleString()} XP`;

  return (
    <div className={`sidebar-profile ${isCollapsed ? "is-rail" : ""}`}>
      <Link
        to="/profile"
        onClick={onNavigate}
        aria-label={`${name}, level ${level}, ${xpText}. View profile`}
        title={`${name}, ${xpText}`}
        className="sidebar-profile-trigger"
      >
        <span className="sidebar-avatar">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="19" />
            {xpPct > 0 && (
              <circle cx="20" cy="20" r="19" pathLength="100" strokeDasharray={`${xpPct} 100`} className="is-xp" />
            )}
          </svg>
          <img
            src={getAvatarUrl(user)}
            alt=""
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = DEFAULT_AVATAR;
            }}
          />
        </span>
        <span className={`sidebar-profile-text ${isCollapsed ? "is-collapsed" : ""}`}>
          <span className="min-w-0 flex-1">
            <span className="sidebar-profile-name">{name}</span>
            <span className="sidebar-profile-meta">
              {ROLE_LABELS[user?.role] || "Member"}, level {level}
            </span>
          </span>
        </span>
      </Link>
      <SidebarStreak />
    </div>
  );
}
