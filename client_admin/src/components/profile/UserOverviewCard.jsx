import { MapPin, Link as LinkIcon } from "lucide-react";

// "About" panel: the free-text parts of a profile. Numbers live in the page's stats row.
export default function UserOverviewCard({ user, accent }) {
  // Other users' websites are untrusted: only link real http(s) URLs (blocks javascript: links).
  const website = /^https?:\/\//i.test(user?.website || "") ? user.website : "";
  if (!user || !(user.bio || user.location || website)) return null;

  return (
    <section className="pf-panel">
      <div className="pf-panel-head">
        <h3>About</h3>
      </div>
      <div className="px-4 pb-4 pt-3 space-y-3">
        {user.bio && <p className="text-sm text-text-main leading-relaxed whitespace-pre-line">{user.bio}</p>}
        {(user.location || website) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-text-secondary">
            {user.location && (
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <MapPin size={12} className="shrink-0 opacity-60" />
                <span className="truncate">{user.location}</span>
              </span>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 min-w-0 font-medium hover:underline underline-offset-2"
                style={{ color: accent }}
              >
                <LinkIcon size={12} className="shrink-0 opacity-70" />
                <span className="truncate">{website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
