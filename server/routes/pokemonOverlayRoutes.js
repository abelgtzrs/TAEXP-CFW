const express = require("express");
const router = express.Router();
const { getOverlay, ingest } = require("../controllers/pokemonRunController");

router.post("/ingest", ingest);
router.get("/:overlayKey", getOverlay);

module.exports = router;
