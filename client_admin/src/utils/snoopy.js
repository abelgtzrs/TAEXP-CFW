export const SNOOPY_RARITIES = [
  { value: "common", label: "Common", color: "#9ca3af" },
  { value: "uncommon", label: "Uncommon", color: "#34d399" },
  { value: "rare", label: "Rare", color: "#60a5fa" },
  { value: "epic", label: "Epic", color: "#c084fc" },
  { value: "legendary_snoopy", label: "Legendary", color: "#fbbf24" },
];

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // matches the server's upload limit

// "joe_cool-2.final.png" -> "Joe Cool 2.final"
export const nameFromFile = (fileName) =>
  fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_\-\s]+/g, " ")
    .trim()
    .replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase());

export const imageFileError = (file) => {
  if (!/\.(jpe?g|png|gif|webp)$/i.test(file.name)) return "Use a JPG, PNG, GIF or WebP image";
  if (file.size > MAX_IMAGE_BYTES) return "Larger than 8 MB";
  return "";
};

// Owned Snoopys split by collection, in the order given; the rest go in a last, unnamed group.
export const groupOwnedSnoopys = (owned, collections) => {
  const groups = collections
    .filter((c) => c.total > 0)
    .map((c) => ({ ...c, items: owned.filter((o) => o.snoopyArtBase?.snoopyCollection === c._id) }));
  const known = new Set(groups.map((g) => g._id));
  const rest = owned.filter((o) => o.snoopyArtBase && !known.has(o.snoopyArtBase.snoopyCollection));
  return rest.length ? [...groups, { _id: "unsorted", name: "Not in a collection", items: rest }] : groups;
};
