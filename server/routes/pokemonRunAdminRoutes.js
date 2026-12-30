const express = require("express");
const router = express.Router();
const { listRuns, createRun, setCompleted, deleteRun, listEvents } = require("../controllers/pokemonRunController");

router.route("/").get(listRuns).post(createRun);
router.route("/:id").patch(setCompleted).delete(deleteRun);
router.get("/:id/events", listEvents);

module.exports = router;
