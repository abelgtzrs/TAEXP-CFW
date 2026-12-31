-- FireRed / LeafGreen (English, 1.0 and 1.1). RAM addresses are the same on all four ROMs.
-- Addresses and structures: https://github.com/pret/pokefirered (symbols branch)
local BUS = "System Bus"

local PARTY_COUNT = 0x02024029
local PARTY = 0x02024284
local ENEMY_PARTY = 0x0202402C
local BATTLE_OUTCOME = 0x02023E8A
local BATTLE_TYPE_FLAGS = 0x02022B4C
local MAP_HEADER = 0x02036DFC
local MAIN = 0x030030F0
local SAVE_BLOCK_1_PTR = 0x03005008
local SAVE_BLOCK_2_PTR = 0x0300500C

local OUTCOME_CAUGHT = 7
-- Old Man tutorial and Teachy TV battles "catch" Pokemon that never belong to the player.
local TUTORIAL_BATTLES = 0x200 | 0x10000

-- Teachy TV swaps in a demo party. This callback is set while it is out.
local TEACHY_TV_CALLBACK = {
  BPRE0 = 0x0815BD58, BPRE1 = 0x0815BDD0,
  BPGE0 = 0x0815BD34, BPGE1 = 0x0815BDAC,
}

-- Where Growth, Attacks, EVs and Misc sit in the encrypted block, by personality % 24.
local SUBSTRUCT_ORDER = {
  [0] = { 0, 1, 2, 3 }, { 0, 1, 3, 2 }, { 0, 2, 1, 3 }, { 0, 3, 1, 2 }, { 0, 2, 3, 1 }, { 0, 3, 2, 1 },
  { 1, 0, 2, 3 }, { 1, 0, 3, 2 }, { 2, 0, 1, 3 }, { 3, 0, 1, 2 }, { 2, 0, 3, 1 }, { 3, 0, 2, 1 },
  { 1, 2, 0, 3 }, { 1, 3, 0, 2 }, { 2, 1, 0, 3 }, { 3, 1, 0, 2 }, { 2, 3, 0, 1 }, { 3, 2, 0, 1 },
  { 1, 2, 3, 0 }, { 1, 3, 2, 0 }, { 2, 1, 3, 0 }, { 3, 1, 2, 0 }, { 2, 3, 1, 0 }, { 3, 2, 1, 0 },
}

local CHARS = {
  [0x00] = " ", [0x1B] = "é", [0xAB] = "!", [0xAC] = "?", [0xAD] = ".", [0xAE] = "-", [0xAF] = "·",
  [0xB0] = "…", [0xB1] = "“", [0xB2] = "”", [0xB3] = "‘", [0xB4] = "'", [0xB5] = "♂", [0xB6] = "♀",
  [0xB8] = ",", [0xBA] = "/",
}
for i = 0, 9 do CHARS[0xA1 + i] = string.char(48 + i) end
for i = 0, 25 do
  CHARS[0xBB + i] = string.char(65 + i)
  CHARS[0xD5 + i] = string.char(97 + i)
end

local function u8(addr) return memory.read_u8(addr, BUS) end
local function u16(addr) return memory.read_u16_le(addr, BUS) end
local function u32(addr) return memory.read_u32_le(addr, BUS) end

local function readText(addr, length)
  local out = {}
  for i = 0, length - 1 do
    local c = u8(addr + i)
    if c == 0xFF then break end
    out[#out + 1] = CHARS[c] or "?"
  end
  return table.concat(out)
end

-- Returns nil if the slot is empty or caught mid-write (checksum mismatch).
local function readMon(base)
  local pid, otId = u32(base), u32(base + 4)
  if pid == 0 and otId == 0 then return nil end

  local key, words, sum = pid ~ otId, {}, 0
  for i = 0, 11 do
    local word = u32(base + 0x20 + i * 4) ~ key
    words[i] = word
    sum = sum + (word & 0xFFFF) + (word >> 16)
  end
  if sum & 0xFFFF ~= u16(base + 0x1C) then return nil end

  local order = SUBSTRUCT_ORDER[pid % 24]
  local growth, attacks, misc = order[1] * 3, order[2] * 3, order[4] * 3

  local moves, pp, ivs = {}, {}, {}
  for _, word in ipairs({ words[attacks], words[attacks + 1] }) do
    if word & 0xFFFF ~= 0 then moves[#moves + 1] = word & 0xFFFF end
    if word >> 16 ~= 0 then moves[#moves + 1] = word >> 16 end
  end
  for i = 1, #moves do pp[i] = (words[attacks + 2] >> (i - 1) * 8) & 0xFF end
  -- HP, Attack, Defense, Speed, Sp. Atk, Sp. Def: the game's own order, also used for stats below
  for i = 1, 6 do ivs[i] = (words[misc + 1] >> (i - 1) * 5) & 0x1F end

  return {
    pid = pid,
    otId = otId,
    species = words[growth] & 0xFFFF,
    item = words[growth] >> 16,
    exp = words[growth + 1],
    moves = moves,
    pp = pp,
    ppUps = words[growth + 2] & 0xFF, -- 2 bits per move
    ivs = ivs,
    isEgg = (words[misc + 1] >> 30) & 1 == 1,
    abilitySlot = words[misc + 1] >> 31,
    nickname = readText(base + 0x08, 10),
    status = u32(base + 0x50) & 0xFF,
    level = u8(base + 0x54),
    hp = u16(base + 0x56),
    maxHp = u16(base + 0x58),
    stats = { u16(base + 0x58), u16(base + 0x5A), u16(base + 0x5C), u16(base + 0x5E), u16(base + 0x60), u16(base + 0x62) },
  }
end

-- Counts the Pokemon set in a Pokedex bit list.
local function countDex(addr)
  local count = 0
  for i = 0, 51 do
    local bits = u8(addr + i)
    while bits ~= 0 do
      count = count + (bits & 1)
      bits = bits >> 1
    end
  end
  return count
end

local frlg = {}

-- Returns the game id, or nil if this ROM isn't supported.
function frlg.detect()
  local code = ""
  for i = 0, 3 do code = code .. string.char(u8(0x080000AC + i)) end
  frlg.teachyTv = TEACHY_TV_CALLBACK[code .. u8(0x080000BC)]
  if not frlg.teachyTv then return nil end
  frlg.game = code == "BPRE" and "firered" or "leafgreen"
  frlg.lastOutcome = u8(BATTLE_OUTCOME)
  return frlg.game
end

-- Returns the current state, or nil when there is nothing reliable to read (title screen, mid-write).
function frlg.read()
  local save1, save2 = u32(SAVE_BLOCK_1_PTR), u32(SAVE_BLOCK_2_PTR)
  -- The saved party is already in memory on the title screen, so wait for a map to load.
  if save1 == 0 or save2 == 0 or u32(MAP_HEADER) == 0 then return nil end
  local trainerId = u32(save2 + 0x0A)
  if trainerId == 0 then return nil end

  local party, inParty = {}, {}
  local count = u8(PARTY_COUNT)
  if count > 6 then return nil end
  for i = 0, count - 1 do
    local mon = readMon(PARTY + i * 100)
    if not mon then return nil end
    party[#party + 1] = mon
    inParty[mon.pid] = true
  end

  -- The callback can linger after the demo, so also check that the party really is a different one.
  if u32(MAIN + 8) & ~1 == frlg.teachyTv and frlg.lastLead and not inParty[frlg.lastLead] then return nil end
  frlg.lastLead = party[1] and party[1].pid

  -- A catch joins the party before the battle outcome is set, and goes to the PC when the party is full.
  local outcome = u8(BATTLE_OUTCOME)
  local caught
  if u32(BATTLE_TYPE_FLAGS) & TUTORIAL_BATTLES == 0 then
    local inBattle = u8(MAIN + 0x439) & 2 ~= 0
    local justCaught = outcome == OUTCOME_CAUGHT and frlg.lastOutcome ~= OUTCOME_CAUGHT
    if justCaught or (inBattle and inParty[u32(ENEMY_PARTY)]) then caught = readMon(ENEMY_PARTY) end
  end
  frlg.lastOutcome = outcome
  -- Repeat the last catch until the next one so a dropped update can't lose it. The server ignores repeats.
  frlg.lastCaught = caught or frlg.lastCaught

  local flags = save1 + 0xEE0
  local gameStats = save1 + 0x1200
  local key = u32(save2 + 0xF20)
  return {
    game = frlg.game,
    trainerId = trainerId,
    trainerName = readText(save2, 7),
    playTime = u16(save2 + 0x0E) * 3600 + u8(save2 + 0x10) * 60 + u8(save2 + 0x11),
    area = u8(MAP_HEADER + 0x14),
    badges = u8(flags + 0x104), -- flags 0x820-0x827
    champion = u8(flags + 0x105) & 0x10 ~= 0, -- flag 0x82C
    money = u32(save1 + 0x290) ~ key,
    dexCaught = countDex(save2 + 0x28),
    dexSeen = countDex(save2 + 0x5C),
    steps = u32(gameStats + 5 * 4) ~ key,
    battles = u32(gameStats + 7 * 4) ~ key,
    party = party,
    caught = frlg.lastCaught,
  }
end

return frlg
