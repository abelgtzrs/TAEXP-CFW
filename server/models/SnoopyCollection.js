// server/models/SnoopyCollection.js
const mongoose = require("mongoose");

const SnoopyCollectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Please name the collection"], trim: true, maxlength: 60 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

// Case-insensitive, so "Holidays" and "holidays" can't both exist.
SnoopyCollectionSchema.index({ name: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

module.exports = mongoose.models.SnoopyCollection || mongoose.model("SnoopyCollection", SnoopyCollectionSchema);
