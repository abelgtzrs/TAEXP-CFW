const crypto = require("crypto");
const mongoose = require("mongoose");

const newKey = () => crypto.randomBytes(16).toString("hex");

const PokemonRunSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    // overlayKey can only read the overlay, so it is safe in an OBS link. trackerKey can write.
    overlayKey: { type: String, default: newKey, unique: true },
    trackerKey: { type: String, default: newKey, unique: true },
    completedAt: { type: Date, default: null },
    // Set by the first update from the game. Later updates must come from the same save file.
    game: { type: String, default: null },
    trainerId: { type: Number, default: null },
    trainerName: { type: String, default: "" },
    // Latest state sent by the game, and what this run has already logged (see pokemonTracker.js).
    live: { type: mongoose.Schema.Types.Mixed, default: null },
    progress: { type: mongoose.Schema.Types.Mixed, default: null },
    liveAt: { type: Date, default: null },
  },
  // optimisticConcurrency rejects overlapping updates so an event can't be logged twice.
  // minimize would drop progress.mons while it is still empty.
  { timestamps: true, optimisticConcurrency: true, minimize: false }
);

module.exports = mongoose.models.PokemonRun || mongoose.model("PokemonRun", PokemonRunSchema);
