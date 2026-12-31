import { GENDER_SYMBOLS, hpColor } from "../../utils/pokemonRuns";
import Sprite from "./Sprite";
import { STATUS_COLORS, TYPE_COLORS } from "./theme";

const EMPTY = "flex items-center justify-center border-t-2 border-[#121314] bg-[#1b1d1f]";

function Name({ mon }) {
  return (
    <>
      <span className="truncate">
        {mon.shiny && <span className="text-[#ffbf00]">★ </span>}
        {mon.name}
      </span>
      {mon.gender && <span className="flex-none text-[0.75em]">{GENDER_SYMBOLS[mon.gender]}</span>}
      <span className="ml-auto flex-none pl-2 text-[0.85em]">Lv {mon.level}</span>
    </>
  );
}

function HpBar({ mon }) {
  const status = mon.hp === 0 ? "FNT" : mon.status;
  return (
    <div className="flex items-center gap-2">
      <Bar value={mon.hp / mon.maxHp} color={hpColor(mon.hp, mon.maxHp)} className="h-3" />
      {status && (
        <span className="flex-none px-1.5 text-[18px] leading-[20px] text-white" style={{ backgroundColor: STATUS_COLORS[status] }}>
          {status}
        </span>
      )}
      <span className="flex-none">
        {mon.hp}/{mon.maxHp}
      </span>
    </div>
  );
}

function Bar({ value, color, className }) {
  return (
    <div className={`flex-1 overflow-hidden bg-[#2f3235] ${className}`}>
      <div
        className="h-full origin-left transition-[transform,background-color] duration-500"
        style={{ transform: `scaleX(${Math.min(1, Math.max(0, value))})`, backgroundColor: color }}
      />
    </div>
  );
}

function Types({ types, className = "" }) {
  return types.map((type) => (
    <span key={type} className={`flex-none px-1.5 text-white ${className}`} style={{ backgroundColor: TYPE_COLORS[type] }}>
      {type}
    </span>
  ));
}

function Moves({ mon, className }) {
  return (
    <ul className={`grid grid-cols-2 gap-x-4 ${className}`}>
      {mon.moves.map((move) => (
        <li key={move.name} className="flex min-w-0 items-center gap-1.5">
          <span className="h-3 w-1.5 flex-none" style={{ backgroundColor: TYPE_COLORS[move.type] }} />
          <span className="truncate">{move.name}</span>
          <span className={`ml-auto flex-none ${move.pp === 0 ? "text-[#ef6a5c]" : "text-[#a5a49e]"}`}>
            {move.pp}/{move.maxPp}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The first Pokémon in the party, with everything we know about it. */
export function LeadSlot({ mon }) {
  if (!mon || mon.isEgg) return <li className={`${EMPTY} text-[32px]`}>{mon ? "Egg" : "No Pokémon yet"}</li>;
  const natureNote = { raised: "+", lowered: "−" };
  return (
    <li className="flex flex-col bg-[#1b1d1f]">
      <div className="flex h-[136px] items-center text-white" style={{ backgroundColor: TYPE_COLORS[mon.types[0]] }}>
        <div className="flex h-full w-[152px] flex-none items-center justify-center overflow-hidden">
          <Sprite mon={mon} box={150} />
        </div>
        <div className="min-w-0 flex-1 pr-4 text-[22px] leading-[26px]">
          <div className="flex items-baseline gap-2 text-[38px] leading-[40px]">
            <Name mon={mon} />
          </div>
          <div className="mt-1 flex items-center gap-2">
            {mon.types.map((type) => (
              <span key={type} className="bg-black/35 px-2">
                {type}
              </span>
            ))}
            <span className="truncate">{mon.nature}</span>
          </div>
          <div className="mt-1 truncate">
            {mon.ability} <span className="opacity-60">/</span> {mon.item || "No item"}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between px-4 py-2 text-[24px] leading-[24px]">
        <HpBar mon={mon} />
        <div className="flex items-center gap-2 text-[20px] leading-[20px] text-[#a5a49e]">
          <Bar value={mon.exp ? mon.exp.gained / mon.exp.needed : 1} color="#4d9de0" className="h-1.5" />
          <span className="flex-none">
            {mon.exp ? `${(mon.exp.needed - mon.exp.gained).toLocaleString("en-US")} EXP to Lv ${mon.level + 1}` : "Max level"}
          </span>
        </div>
        <dl className="grid grid-cols-[28px_repeat(6,1fr)] items-end text-right">
          <div className="text-left text-[18px] leading-[20px] text-[#a5a49e]">IV</div>
          {mon.stats.map((stat) => (
            <div key={stat.name}>
              <dt className="text-[18px] leading-[18px] text-[#a5a49e]">
                {stat.name}
                {stat.nature && (
                  <span style={{ color: stat.nature === "raised" ? "#ef6a5c" : "#6fb1ea" }}>{natureNote[stat.nature]}</span>
                )}
              </dt>
              <dd className="leading-[24px]">{stat.value}</dd>
              <dd className={`text-[18px] leading-[20px] ${stat.iv === 31 ? "text-[#ffbf00]" : "text-[#a5a49e]"}`}>{stat.iv}</dd>
            </div>
          ))}
        </dl>
        <Moves mon={mon} className="text-[22px] leading-[24px]" />
      </div>
    </li>
  );
}

export default function TeamSlot({ mon }) {
  if (!mon) {
    return (
      <li className={EMPTY}>
        <span className="h-9 w-9 rounded-full border-2 border-[#33363a]" />
      </li>
    );
  }
  if (mon.isEgg) return <li className={`${EMPTY} text-[28px]`}>Egg</li>;

  return (
    <li className="flex border-t-2 border-[#121314] bg-[#1b1d1f]">
      <div
        className="flex w-[104px] flex-none items-center justify-center overflow-hidden"
        style={{ backgroundColor: mon.hp === 0 ? "#2f3235" : TYPE_COLORS[mon.types[0]] }}
      >
        <Sprite mon={mon} box={120} />
      </div>
      <div className={`flex min-w-0 flex-1 flex-col justify-center gap-0.5 pl-3 pr-4 text-[20px] leading-[21px] ${mon.hp === 0 ? "text-[#a5a49e]" : ""}`}>
        <div className="flex items-baseline gap-1.5 text-[28px] leading-[28px]">
          <Name mon={mon} />
        </div>
        <HpBar mon={mon} />
        <div className="flex gap-1.5">
          <Types types={mon.types} className="text-[18px]" />
          <span className="flex-none text-[#a5a49e]">{mon.nature}</span>
          <span className="ml-auto truncate">{mon.item}</span>
        </div>
        <Moves mon={mon} className="text-[19px] leading-[20px]" />
      </div>
    </li>
  );
}
