-- Minimal JSON encoder. Keys are sorted so the same state always gives the same text.
local json = {}

local ESCAPES = { ['"'] = '\\"', ["\\"] = "\\\\" }

function json.encode(value)
  if type(value) == "string" then
    return '"' .. value:gsub('["\\]', ESCAPES) .. '"'
  elseif type(value) ~= "table" then
    return tostring(value)
  end

  local out = {}
  if next(value) == nil or #value > 0 then -- the only empty tables we send are lists
    for i, item in ipairs(value) do out[i] = json.encode(item) end
    return "[" .. table.concat(out, ",") .. "]"
  end
  local keys = {}
  for key in pairs(value) do keys[#keys + 1] = key end
  table.sort(keys)
  for i, key in ipairs(keys) do out[i] = '"' .. key .. '":' .. json.encode(value[key]) end
  return "{" .. table.concat(out, ",") .. "}"
end

return json
