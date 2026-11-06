import { getAssetUrl } from "../services/api";

// Neutral fallback for users without a profile picture: a gray silhouette, bundled inline
// so it needs no network request.
const DEFAULT_AVATAR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" fill="#2b3038"/>
<circle cx="32" cy="25" r="11" fill="#7c8492"/>
<path d="M11 60c0-12 9.4-20 21-20s21 8 21 20z" fill="#7c8492"/>
</svg>`;

export const DEFAULT_AVATAR = `data:image/svg+xml;utf8,${encodeURIComponent(DEFAULT_AVATAR_SVG)}`;

export const getAvatarUrl = (user) => (user?.profilePicture ? getAssetUrl(user.profilePicture) : DEFAULT_AVATAR);
