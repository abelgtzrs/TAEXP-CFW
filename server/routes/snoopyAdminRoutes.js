const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const SnoopyArtBase = require("../models/SnoopyArtBase");
const SnoopyCollection = require("../models/SnoopyCollection");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { protect, authorize } = require("../middleware/authMiddleware");

// Helper to generate a unique snoopyId from a name
async function generateUniqueSnoopyId(name) {
  const base = String(name || "snoopy")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  let candidate = base || "snoopy";
  let counter = 1;
  while (await SnoopyArtBase.findOne({ snoopyId: candidate })) {
    counter += 1;
    candidate = `${base || "snoopy"}-${counter}`;
  }
  return candidate;
}

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

// undefined = leave as is, null or "" = no collection, otherwise the ID of a collection that exists.
async function resolveCollectionId(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (!mongoose.isValidObjectId(value) || !(await SnoopyCollection.exists({ _id: value }))) {
    throw badRequest("That collection no longer exists");
  }
  return value;
}

function sendError(res, error, fallback) {
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "That name is already in use" });
  }
  if (error.status === 400 || error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: error.message });
  }
  console.error(`${fallback}:`, error);
  return res.status(500).json({ success: false, message: fallback });
}

// ---- Collections ---- (declared before /:id so "collections" isn't read as an ID)
router.get("/collections", protect, authorize("admin"), async (req, res) => {
  try {
    const collections = await SnoopyCollection.find({}).sort({ name: 1 }).lean();
    res.json({ success: true, data: collections });
  } catch (error) {
    sendError(res, error, "Error fetching collections");
  }
});

router.post("/collections", protect, authorize("admin"), async (req, res) => {
  try {
    const { name, description } = req.body;
    const created = await SnoopyCollection.create({ name, description });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    sendError(res, error, "Error creating collection");
  }
});

router.put("/collections/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { name, description } = req.body;
    const updated = await SnoopyCollection.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: updated });
  } catch (error) {
    sendError(res, error, "Error updating collection");
  }
});

// Deletes the collection only; its Snoopys stay and become unsorted.
router.delete("/collections/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const existing = await SnoopyCollection.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Not found" });
    await SnoopyArtBase.updateMany({ snoopyCollection: existing._id }, { snoopyCollection: null });
    await SnoopyCollection.deleteOne({ _id: existing._id });
    res.json({ success: true, message: "Deleted" });
  } catch (error) {
    sendError(res, error, "Error deleting collection");
  }
});

// PATCH /api/admin/snoopys - set the collection and/or rarity of several at once
router.patch("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { ids, rarity } = req.body;
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => mongoose.isValidObjectId(id))) {
      throw badRequest("Select at least one Snoopy");
    }
    const updates = {};
    const snoopyCollection = await resolveCollectionId(req.body.snoopyCollection);
    if (snoopyCollection !== undefined) updates.snoopyCollection = snoopyCollection;
    if (rarity !== undefined) updates.rarity = rarity;
    if (Object.keys(updates).length === 0) throw badRequest("Nothing to change");

    const result = await SnoopyArtBase.updateMany({ _id: { $in: ids } }, updates, { runValidators: true });
    res.json({ success: true, data: { matched: result.matchedCount } });
  } catch (error) {
    sendError(res, error, "Error updating Snoopys");
  }
});

// GET /api/admin/snoopys - list all
router.get("/", protect, authorize("admin"), async (req, res) => {
  try {
    const items = await SnoopyArtBase.find({}).sort({ name: 1 });
    res.json({ success: true, data: items });
  } catch (error) {
    console.error("Error fetching Snoopy items:", error);
    res.status(500).json({ success: false, message: "Error fetching Snoopy items" });
  }
});

// GET /api/admin/snoopys/:id - get one
router.get("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const item = await SnoopyArtBase.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching item" });
  }
});

// POST /api/admin/snoopys - create
router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { name, imageUrl, description, rarity, snoopyId } = req.body;
    if (!name || !imageUrl) {
      return res.status(400).json({ success: false, message: "Name and imageUrl are required" });
    }
    const snoopyCollection = await resolveCollectionId(req.body.snoopyCollection);
    if (snoopyId) {
      const exists = await SnoopyArtBase.findOne({ snoopyId });
      if (exists) return res.status(400).json({ success: false, message: "snoopyId already exists" });
    }

    let created;
    for (let attempt = 1; !created; attempt += 1) {
      try {
        created = await SnoopyArtBase.create({
          snoopyId: snoopyId || (await generateUniqueSnoopyId(name)),
          name,
          imageUrl,
          description: description || "",
          rarity: rarity || undefined, // defaults in schema
          snoopyCollection,
        });
      } catch (error) {
        // Batch uploads create in parallel, so two same-named files can pick the same generated ID.
        if (error.code !== 11000 || snoopyId || attempt >= 5) throw error;
      }
    }
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    sendError(res, error, "Error creating Snoopy");
  }
});

// PUT /api/admin/snoopys/:id - update
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { name, imageUrl, description, rarity } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;
    if (description !== undefined) updates.description = description;
    if (rarity !== undefined) updates.rarity = rarity;
    const snoopyCollection = await resolveCollectionId(req.body.snoopyCollection);
    if (snoopyCollection !== undefined) updates.snoopyCollection = snoopyCollection;

    const updated = await SnoopyArtBase.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, data: updated });
  } catch (error) {
    sendError(res, error, "Error updating Snoopy");
  }
});

// DELETE /api/admin/snoopys/:id - delete
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const existing = await SnoopyArtBase.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Not found" });
    await SnoopyArtBase.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Deleted" });
  } catch (error) {
    console.error("Error deleting Snoopy:", error);
    res.status(500).json({ success: false, message: "Error deleting Snoopy" });
  }
});

module.exports = router;

// ---- Multer setup for image uploads ----
const uploadDir = path.join("public", "uploads", "snoopys");
if (!fs.existsSync(uploadDir)) {
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
  } catch (e) {
    console.error("Failed to create snoopy uploads directory:", e.message);
  }
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = function (req, file, cb) {
  const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
  const allowedExtensions = /\.(jpg|jpeg|png|gif|webp)$/i;
  if (allowedMimeTypes.includes(file.mimetype) && allowedExtensions.test(file.originalname)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (jpg, jpeg, png, gif, webp) are allowed!"), false);
  }
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 8 * 1024 * 1024 } });

// POST /api/admin/snoopys/upload-image
router.post("/upload-image", protect, authorize("admin"), upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    const urlPath = `/uploads/snoopys/${req.file.filename}`;
    return res.status(201).json({ success: true, url: urlPath, filename: req.file.filename });
  } catch (error) {
    console.error("Snoopy image upload error:", error);
    return res.status(500).json({ success: false, message: "Upload failed" });
  }
});

// Rejected files (wrong type, over 8 MB) reach here from multer; answer with the reason as JSON.
router.use((error, req, res, _next) => {
  const message = error.code === "LIMIT_FILE_SIZE" ? "Image is larger than 8 MB" : error.message;
  res.status(400).json({ success: false, message });
});
