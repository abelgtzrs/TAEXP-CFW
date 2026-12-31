-- Open this in BizHawk's Lua Console (2.9 or newer) with the game loaded. See README.md.
local json = dofile("json.lua")
local readers = { dofile("games/frlg.lua") }

local FRAMES_BETWEEN_READS = 15 -- 4 times a second

local reader
for _, candidate in ipairs(readers) do
  if candidate.detect() then reader = candidate end
end

if not reader then
  print("This game isn't supported yet. Load English FireRed or LeafGreen, then restart the script.")
  return
end
print("Tracking " .. reader.game .. ". Keep forward.mjs running to update the overlay.")

local lastText
while true do
  for _ = 1, FRAMES_BETWEEN_READS do emu.frameadvance() end

  local state = reader.read()
  if state then
    local text = json.encode(state)
    if text ~= lastText then
      local file = io.open("live.json", "w")
      if file then
        file:write(text)
        file:close()
        lastText = text
      end
    end
  end
end
