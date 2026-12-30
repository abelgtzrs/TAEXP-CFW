import { getAssetUrl } from "../../services/api";
import { GENDER_SYMBOLS, hpColor } from "../../utils/pokemonRuns";

const TYPE_COLORS = {
  Normal: "#a8a878", Fire: "#f08030", Water: "#6890f0", Electric: "#f8d030", Grass: "#78c850", Ice: "#98d8d8",
  Fighting: "#e0564e", Poison: "#c070c0", Ground: "#e0c068", Flying: "#a890f0", Psychic: "#f85888", Bug: "#a8b820",
  Rock: "#c8b048", Ghost: "#9a80c0", Dragon: "#8a60f8", Dark: "#a08878", Steel: "#b8b8d0",
};
const STATUS_COLORS = { PSN: "#c070c0", BRN: "#f08030", PAR: "#f8d030", SLP: "#a8a29e", FRZ: "#98d8d8" };

export default function TeamSlot({ mon }) {
  const row = "flex h-[160px] items-center border-b border-[#3d2f08] last:border-b-0";
  if (!mon) {
    return (
      <li className={`${row} justify-center`}>
        <span className="h-10 w-10 rounded-full border-2 border-[#3d2f08]" />
      </li>
    );
  }
  if (mon.isEgg) return <li className={`${row} justify-center text-[30px]`}>Egg</li>;

  const fainted = mon.hp === 0;
  return (
    <li className={row}>
      <div className="flex h-full w-[152px] flex-none items-center justify-center overflow-hidden">
        <img
          src={getAssetUrl(mon.sprite)}
          alt=""
          className="transition-[filter,opacity] duration-500"
          style={{ zoom: 1.5, ...(fainted && { filter: "grayscale(1)", opacity: 0.4 }) }}
        />
      </div>
      <div className="min-w-0 flex-1 pr-4 text-[22px] leading-[22px]">
        <div className="flex items-baseline gap-2 text-[32px] leading-[30px]">
          <span className={`truncate ${mon.shiny ? "text-white" : ""}`}>
            {mon.shiny && "★ "}
            {mon.name}
          </span>
          <span className="text-[24px]">{GENDER_SYMBOLS[mon.gender]}</span>
          <span className="ml-auto flex-none">Lv {mon.level}</span>
        </div>

        <div className="mt-1 flex items-center gap-2">
          <div className="h-[12px] flex-1 border border-[#ffbf00]/60 bg-black p-px">
            <div
              className="h-full transition-[width,background-color] duration-500"
              style={{ width: `${(mon.hp / mon.maxHp) * 100}%`, backgroundColor: hpColor(mon.hp, mon.maxHp) }}
            />
          </div>
          <span className="flex-none text-white">
            {mon.hp}/{mon.maxHp}
          </span>
          {(fainted || mon.status) && (
            <span className="flex-none" style={{ color: fainted ? "#ef4444" : STATUS_COLORS[mon.status] }}>
              {fainted ? "FNT" : mon.status}
            </span>
          )}
        </div>

        <div className="mt-1 flex gap-2 whitespace-nowrap">
          {mon.types.map((type) => (
            <span key={type} style={{ color: TYPE_COLORS[type] }}>
              {type}
            </span>
          ))}
          <span className="ml-auto truncate text-[#c99a1a]">{mon.item || mon.nature}</span>
        </div>

        <div className="mt-1 grid grid-cols-2 gap-x-3 text-[20px] leading-[20px] text-[#d6d3d1]">
          {mon.moves.map((move) => (
            <span key={move} className="truncate">
              {move}
            </span>
          ))}
        </div>
      </div>
    </li>
  );
}
