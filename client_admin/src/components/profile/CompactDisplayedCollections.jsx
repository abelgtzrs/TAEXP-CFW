import { getAssetUrl } from "../../services/api";
import { advancePokemonSpriteFallback, getPokemonSpriteUrls } from "../../utils/pokemonSprites";

const SERVER_BASE = getAssetUrl("/").replace(/\/$/, "");

const imageUrls = (base) => {
  const raw = base?.imageUrl;
  if (!raw) return [];
  return [getAssetUrl(raw.replace(/\\/g, "/").replace(/^\/?public\//, "/"))];
};
const pokemonUrls = (base, item) => getPokemonSpriteUrls(base, item?.variant, 6, SERVER_BASE);

// The items a user pinned to show off, grouped by collection. Empty groups are skipped.
const CompactDisplayedCollections = ({
  displayedPokemon = [],
  displayedSnoopyArt = [],
  displayedHabboRares = [],
  displayedYugiohCards = [],
}) => {
  const groups = [
    { title: "Pokémon", items: displayedPokemon, baseField: "basePokemon", urls: pokemonUrls, pixel: true },
    { title: "Snoopy Art", items: displayedSnoopyArt, baseField: "snoopyArtBase", urls: imageUrls },
    { title: "Habbo Rares", items: displayedHabboRares, baseField: "habboRareBase", urls: imageUrls, pixel: true },
    { title: "Yu-Gi-Oh!", items: displayedYugiohCards, baseField: "yugiohCardBase", urls: imageUrls, card: true },
  ].filter((g) => g.items.length);

  return (
    <section className="pf-panel">
      <div className="pf-panel-head">
        <h3>Showcase</h3>
      </div>
      {groups.length === 0 ? (
        <p className="px-4 pb-5 pt-3 text-sm text-text-secondary">Nothing showcased yet.</p>
      ) : (
        <div className="p-4 space-y-6">
          {groups.map(({ title, items, baseField, urls, pixel, card }) => (
            <div key={title}>
              <div className="flex items-baseline justify-between mb-2.5">
                <span className="text-[13px] font-medium text-text-main">{title}</span>
                <span className="text-xs text-text-secondary tabular-nums">{items.length}</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {items.map((item) => {
                  const base = item?.[baseField];
                  const srcs = urls(base, item);
                  const special = item?.variant && item.variant !== "Normal";
                  return (
                    <figure key={item?._id || base?._id} className="pf-tile p-2 flex flex-col items-center min-w-0">
                      <div className={`w-full flex items-center justify-center ${card ? "aspect-[3/4]" : "aspect-square"}`}>
                        {srcs[0] ? (
                          <img
                            src={srcs[0]}
                            alt=""
                            loading="lazy"
                            className={`max-w-full max-h-full object-contain ${pixel ? "[image-rendering:pixelated]" : ""}`}
                            onError={(e) => {
                              if (!advancePokemonSpriteFallback(e, srcs)) e.currentTarget.style.visibility = "hidden";
                            }}
                          />
                        ) : (
                          <div className="w-1/2 aspect-square rounded-full bg-white/[0.05]" />
                        )}
                      </div>
                      <figcaption className="mt-1.5 w-full text-center">
                        <span className="block text-[11px] text-text-main truncate" title={base?.name}>
                          {base?.name || "Unknown"}
                        </span>
                        {special && <span className="block text-[10px] font-medium text-amber-300 truncate">{item.variant}</span>}
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default CompactDisplayedCollections;
