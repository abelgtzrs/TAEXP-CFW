const mongoose = require("mongoose");
const PokemonRun = require("../models/PokemonRun");
const PokemonRunEvent = require("../models/PokemonRunEvent");
const { EVENT_TYPES, HIDDEN_ON_OVERLAY, applySnapshot, describeRun, isSnapshot } = require("../pokemonTracker");

const EVENTS_PER_PAGE = 100;
const EVENTS_ON_OVERLAY = 3;

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const handleError = (res, error, fallback) => {
  if (error.name === "ValidationError") return fail(res, 400, error.message);
  console.error(`${fallback}:`, error);
  return fail(res, 500, fallback);
};

const toSummary = (run) => ({
  _id: run._id,
  overlayKey: run.overlayKey,
  trackerKey: run.trackerKey,
  createdAt: run.createdAt,
  completedAt: run.completedAt,
  liveAt: run.liveAt,
  ...describeRun(run),
});

const ownRun = (req) =>
  mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id, user: req.user._id } : { _id: null };

// --- Runs page (admin) ---

exports.listRuns = async (req, res) => {
  try {
    const runs = await PokemonRun.find({ user: req.user._id }).select("-progress.mons").sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: runs.map(toSummary) });
  } catch (error) {
    handleError(res, error, "Error fetching runs");
  }
};

exports.createRun = async (req, res) => {
  try {
    const run = await PokemonRun.create({ user: req.user._id, title: req.body.title });
    res.status(201).json({ success: true, data: toSummary(run) });
  } catch (error) {
    handleError(res, error, "Error creating run");
  }
};

exports.setCompleted = async (req, res) => {
  try {
    const completedAt = req.body.completed ? new Date() : null;
    const run = await PokemonRun.findOneAndUpdate(ownRun(req), { completedAt }, { new: true }).lean();
    if (!run) return fail(res, 404, "Run not found");
    res.json({ success: true, data: toSummary(run) });
  } catch (error) {
    handleError(res, error, "Error updating run");
  }
};

exports.deleteRun = async (req, res) => {
  try {
    const run = await PokemonRun.findOneAndDelete(ownRun(req));
    if (!run) return fail(res, 404, "Run not found");
    await PokemonRunEvent.deleteMany({ run: run._id });
    res.json({ success: true });
  } catch (error) {
    handleError(res, error, "Error deleting run");
  }
};

// GET /:id/events?type=caught&before=<event id> - newest first, with totals per type
exports.listEvents = async (req, res) => {
  try {
    const run = await PokemonRun.findOne(ownRun(req)).select("_id").lean();
    if (!run) return fail(res, 404, "Run not found");

    const filter = { run: run._id };
    if (EVENT_TYPES.includes(req.query.type)) filter.type = req.query.type;
    if (mongoose.isValidObjectId(req.query.before)) filter._id = { $lt: req.query.before };

    const [events, totals] = await Promise.all([
      PokemonRunEvent.find(filter).sort({ _id: -1 }).limit(EVENTS_PER_PAGE + 1).lean(),
      PokemonRunEvent.aggregate([{ $match: { run: run._id } }, { $group: { _id: "$type", count: { $sum: 1 } } }]),
    ]);
    res.json({
      success: true,
      data: {
        events: events.slice(0, EVENTS_PER_PAGE),
        hasMore: events.length > EVENTS_PER_PAGE,
        totals: Object.fromEntries(totals.map(({ _id, count }) => [_id, count])),
      },
    });
  } catch (error) {
    handleError(res, error, "Error fetching events");
  }
};

// --- Overlay and tracker (each uses its own key instead of a login) ---

exports.getOverlay = async (req, res) => {
  try {
    const run = await PokemonRun.findOne({ overlayKey: req.params.overlayKey }).select("-progress.mons").lean();
    if (!run) return fail(res, 404, "Overlay not found");
    const events = await PokemonRunEvent.find({ run: run._id, type: { $nin: HIDDEN_ON_OVERLAY } })
      .select("type message sprite")
      .sort({ _id: -1 })
      .limit(EVENTS_ON_OVERLAY)
      .lean();
    res.json({ success: true, data: { ...describeRun(run), events } });
  } catch (error) {
    handleError(res, error, "Error fetching overlay");
  }
};

exports.ingest = async (req, res) => {
  try {
    const trackerKey = (req.headers.authorization || "").replace(/^Bearer /, "");
    const run = await PokemonRun.findOne({ trackerKey });
    if (!run) return fail(res, 401, "Unknown tracker key. Copy the command from the Runs page again.");
    if (run.completedAt) return fail(res, 409, `"${run.title}" is marked as completed.`);

    const snapshot = req.body;
    if (!isSnapshot(snapshot)) return fail(res, 400, "Unexpected data from the game. Make sure tools/pokemon-tracker is up to date.");
    if (run.live && (run.trainerId !== snapshot.trainerId || run.game !== snapshot.game)) {
      return fail(res, 409, `"${run.title}" belongs to a different save file. Create a new run for this one.`);
    }

    const { progress, events } = applySnapshot(run, snapshot);
    run.set({
      game: snapshot.game,
      trainerId: snapshot.trainerId,
      trainerName: snapshot.trainerName,
      live: snapshot,
      progress,
      liveAt: new Date(),
    });
    await run.save();
    if (events.length) await PokemonRunEvent.insertMany(events.map((event) => ({ ...event, run: run._id })));
    res.json({ success: true, events: events.map((event) => event.message) });
  } catch (error) {
    if (error.name === "VersionError") return fail(res, 409, "Another update is being saved.");
    handleError(res, error, "Error saving update");
  }
};
