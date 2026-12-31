const mongoose = require("mongoose");
const { EVENT_TYPES } = require("../pokemonTracker");

const PokemonRunEventSchema = new mongoose.Schema(
  {
    run: { type: mongoose.Schema.Types.ObjectId, ref: "PokemonRun", required: true },
    type: { type: String, enum: EVENT_TYPES, required: true },
    message: { type: String, required: true },
    sprite: { type: String, default: null },
    area: { type: String, default: "" },
    playTime: { type: Number, required: true }, // in-game seconds
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

PokemonRunEventSchema.index({ run: 1, _id: -1 });

module.exports = mongoose.models.PokemonRunEvent || mongoose.model("PokemonRunEvent", PokemonRunEventSchema);
