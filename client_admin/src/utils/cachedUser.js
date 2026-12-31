// Last loaded profile, so the app can open while the API or database is slow or down.
const KEY = "tae.cachedUser";
// The banner is a multi-MB data URI; the rest are credentials that shouldn't sit in localStorage.
const SKIP = ["password", "bannerImage", "spotifyAccessToken", "spotifyRefreshToken", "plaidAccessToken", "plaidItemId"];

export const readCachedUser = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
};

export const writeCachedUser = (user) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(user, (key, value) => (SKIP.includes(key) ? undefined : value)));
  } catch {
    // Storage full or blocked: the app still works, it just can't open offline.
  }
};

export const clearCachedUser = () => localStorage.removeItem(KEY);
