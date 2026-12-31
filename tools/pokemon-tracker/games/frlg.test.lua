-- Run from tools/pokemon-tracker with Lua 5.4: lua games/frlg.test.lua
-- Builds a fake GBA memory with Pokemon encrypted the way the game does it.
local ram = {}
local function w8(addr, v) ram[addr] = v & 0xFF end
local function w16(addr, v) w8(addr, v) w8(addr + 1, v >> 8) end
local function w32(addr, v) w16(addr, v) w16(addr + 2, v >> 16) end
memory = {
  read_u8 = function(a) return ram[a] or 0 end,
  read_u16_le = function(a) return memory.read_u8(a) | memory.read_u8(a + 1) << 8 end,
  read_u32_le = function(a) return memory.read_u16_le(a) | memory.read_u16_le(a + 2) << 16 end,
}

-- GAEM letter orders as documented on Bulbapedia, independent of the table in frlg.lua.
local ORDERS = { "GAEM", "GAME", "GEAM", "GEMA", "GMAE", "GMEA", "AGEM", "AGME", "AEGM", "AEMG", "AMGE", "AMEG",
  "EGAM", "EGMA", "EAGM", "EAMG", "EMGA", "EMAG", "MGAE", "MGEA", "MAGE", "MAEG", "MEGA", "MEAG" }

local function writeMon(base, pid, species)
  local otId = 0xCAFE1234
  w32(base, pid) w32(base + 4, otId)
  for i, c in ipairs({ 0xBB, 0xD6, 0xB5, 0xFF }) do w8(base + 7 + i, c) end -- "Ab♂"
  local blocks = {
    G = { species | 139 << 16, 1000, 70 << 8 | 0x02 },
    A = { 10 | 45 << 16, 52, 35 | 40 << 8 | 7 << 16 },
    E = { 0, 0, 0 },
    M = { 0, 1 << 31 | 1 | 2 << 5 | 3 << 10 | 4 << 15 | 5 << 20 | 31 << 25, 0 },
  }
  local sum, at = 0, base + 0x20
  for letter in ORDERS[pid % 24 + 1]:gmatch(".") do
    for _, word in ipairs(blocks[letter]) do
      sum = sum + (word & 0xFFFF) + (word >> 16)
      w32(at, word ~ pid ~ otId)
      at = at + 4
    end
  end
  w16(base + 0x1C, sum)
  w32(base + 0x50, 0x40) w8(base + 0x54, 12) w16(base + 0x56, 20) w16(base + 0x58, 35)
  for i = 1, 5 do w16(base + 0x58 + i * 2, 35 + i) end
end

local PARTY, ENEMY, COUNT = 0x02024284, 0x0202402C, 0x02024029
local OUTCOME, FLAGS, MAIN, MAP = 0x02023E8A, 0x02022B4C, 0x030030F0, 0x02036DFC
local SAVE1, SAVE2 = 0x02025000, 0x02029000

for i = 1, 4 do w8(0x080000AB + i, ("BPRE"):byte(i)) end
local frlg = dofile("games/frlg.lua")
assert(frlg.detect() == "firered")
assert(frlg.read() == nil, "nothing to read before a save is loaded")

w32(0x03005008, SAVE1) w32(0x0300500C, SAVE2)
for i, c in ipairs({ 0xBB, 0xBC, 0xFF }) do w8(SAVE2 + i - 1, c) end
w32(SAVE2 + 0x0A, 0xCAFE1234) w16(SAVE2 + 0x0E, 2) w8(SAVE2 + 0x10, 3) w8(SAVE2 + 0x11, 4)
w8(SAVE1 + 0xFE4, 0x03) w8(SAVE1 + 0xFE5, 0x10)
local KEY = 0xA5A5F00D
w32(SAVE2 + 0xF20, KEY) w32(SAVE1 + 0x290, 12340 ~ KEY)
w32(SAVE1 + 0x1214, 5120 ~ KEY) w32(SAVE1 + 0x121C, 87 ~ KEY)
w8(SAVE2 + 0x28, 0x81) w8(SAVE2 + 0x5B, 0x01) w8(SAVE2 + 0x5C, 0xFF)
w8(COUNT, 1) writeMon(PARTY, 24000, 4)
assert(frlg.read() == nil, "the title screen has a party but no map")

w32(MAP, 0x08350000) w8(MAP + 0x14, 88)
for order = 0, 23 do
  writeMon(PARTY, 0xF0000000 // 24 * 24 + order, 4)
  local state = frlg.read()
  local mon = state.party[1]
  assert(mon.species == 4 and mon.item == 139 and mon.nickname == "Ab♂", "order " .. order)
  assert(#mon.moves == 3 and mon.moves[1] == 10 and mon.moves[2] == 45 and mon.moves[3] == 52)
  assert(mon.level == 12 and mon.hp == 20 and mon.maxHp == 35 and mon.status == 0x40)
  assert(mon.abilitySlot == 1 and mon.isEgg == false)
  assert(mon.exp == 1000 and mon.ppUps == 2 and table.concat(mon.pp, ",") == "35,40,7")
  assert(table.concat(mon.ivs, ",") == "1,2,3,4,5,31" and table.concat(mon.stats, ",") == "35,36,37,38,39,40")
end
local state = frlg.read()
assert(state.trainerName == "AB" and state.playTime == 7384 and state.area == 88)
assert(state.money == 12340 and state.steps == 5120 and state.battles == 87)
assert(state.dexCaught == 3 and state.dexSeen == 8)
assert(state.badges == 3 and state.champion == true and state.caught == nil)

w8(PARTY + 0x20, memory.read_u8(PARTY + 0x20) ~ 1)
assert(frlg.read() == nil, "a half-written Pokemon is skipped")
writeMon(PARTY, 24000, 4)

-- Trades put the other Pokemon in the enemy slot outside battle.
w8(COUNT, 2) writeMon(PARTY + 100, 5001, 16) writeMon(ENEMY, 5001, 16)
assert(frlg.read().caught == nil, "a trade isn't a catch")
w8(MAIN + 0x439, 2)
assert(frlg.read().caught.pid == 5001, "caught into the party, before the outcome is set")

-- Full party: goes to the PC, so only the outcome shows it.
writeMon(ENEMY, 5002, 16) w8(OUTCOME, 7)
assert(frlg.read().caught.pid == 5002)
writeMon(ENEMY, 5003, 16) w8(MAIN + 0x439, 0)
assert(frlg.read().caught.pid == 5002, "the next wild Pokemon loads before the outcome is cleared")
w8(OUTCOME, 0) frlg.read()
w32(FLAGS, 0x200) w8(OUTCOME, 7)
assert(frlg.read().caught.pid == 5002, "the Old Man's catch isn't the player's")

-- Teachy TV demo party
w32(MAIN + 8, 0x0815BD59)
assert(frlg.read() ~= nil, "a lingering callback doesn't stop tracking")
writeMon(PARTY, 7777, 19) w8(COUNT, 1)
assert(frlg.read() == nil, "the demo party is skipped")

local json = dofile("json.lua")
assert(json.encode({ b = {}, a = 'x"\\', c = { 1, true } }) == '{"a":"x\\"\\\\","b":[],"c":[1,true]}')
print("frlg tests passed")
