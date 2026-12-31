import api from "./api";

const base = "/admin/pokemon-runs";

export const listRuns = async () => (await api.get(base)).data.data;
export const createRun = async (title) => (await api.post(base, { title })).data.data;
export const setRunCompleted = async (id, completed) => (await api.patch(`${base}/${id}`, { completed })).data.data;
export const deleteRun = async (id) => (await api.delete(`${base}/${id}`)).data;

// params: { type, before } - before is the id of the oldest event already loaded
export const listRunEvents = async (id, params) => (await api.get(`${base}/${id}/events`, { params })).data.data;

export const getOverlay = async (overlayKey) => (await api.get(`/pokemon-overlay/${overlayKey}`)).data.data;

export const overlayUrl = (run) => `${window.location.origin}/overlay/${run.overlayKey}`;
export const trackerCommand = (run) =>
  `node forward.mjs ${api.defaults.baseURL}/pokemon-overlay/ingest ${run.trackerKey}`;
