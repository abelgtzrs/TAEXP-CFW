// Sends the game state written by tracker.lua to the server. Needs Node 18+; nothing to install.
// It runs outside BizHawk because BizHawk's own HTTP calls freeze the game until the server replies.
// Usage: node forward.mjs <ingest URL> <tracker key>   (copy the full command from the Runs page)
import { readFile, stat } from "node:fs/promises";

const [url, key] = process.argv.slice(2);
if (!url || !key) {
  console.error("Usage: node forward.mjs <ingest URL> <tracker key>");
  process.exit(1);
}

const LIVE_FILE = new URL("live.json", import.meta.url);
const startedAt = Date.now();
let lastSent = "";
let lastStatus = "";

const say = (status) => {
  if (status !== lastStatus) console.log(status);
  lastStatus = status;
};

async function tick() {
  let text;
  try {
    // A file left over from an earlier session may belong to another run.
    if ((await stat(LIVE_FILE)).mtimeMs < startedAt) return say("Waiting for the game...");
    text = await readFile(LIVE_FILE, "utf8");
    JSON.parse(text);
  } catch {
    if (!text) say("Waiting for the game...");
    return; // missing or half written; try again next time
  }
  if (text === lastSent) return;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: text,
      signal: AbortSignal.timeout(60_000), // the server can take a while to wake up
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return say(`Server said no (${res.status}): ${body.message || "unknown error"}`);
    lastSent = text;
    say("Connected.");
    for (const message of body.events) console.log(`  ${message}`);
  } catch (error) {
    say(`Can't reach the server, retrying: ${error.message}`);
  }
}

for (;;) {
  await tick();
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
