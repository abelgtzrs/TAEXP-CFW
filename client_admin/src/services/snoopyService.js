import api, { getAssetUrl } from "./api";

const base = "/admin/snoopys";

// Older entries may hold Windows or "public/" paths.
export const snoopyImageUrl = (url) => getAssetUrl((url || "").replace(/\\/g, "/").replace(/^\/?public\//, ""));

export const listSnoopys = async () => {
  const res = await api.get(base);
  return res.data.data;
};

export const createSnoopy = async (payload) => {
  const res = await api.post(base, payload);
  return res.data.data;
};

export const updateSnoopy = async (id, payload) => {
  const res = await api.put(`${base}/${id}`, payload);
  return res.data.data;
};

// Sets snoopyCollection and/or rarity on several Snoopys.
export const updateSnoopys = async (ids, changes) => {
  const res = await api.patch(base, { ids, ...changes });
  return res.data.data;
};

export const deleteSnoopy = async (id) => {
  const res = await api.delete(`${base}/${id}`);
  return res.data;
};

export const uploadSnoopyImage = async (file) => {
  const formData = new FormData();
  formData.append("image", file);
  const res = await api.post(`${base}/upload-image`, formData, { headers: { "Content-Type": "multipart/form-data" } });
  return res.data.url;
};

export const listSnoopyCollections = async () => {
  const res = await api.get(`${base}/collections`);
  return res.data.data;
};

export const createSnoopyCollection = async (payload) => {
  const res = await api.post(`${base}/collections`, payload);
  return res.data.data;
};

export const updateSnoopyCollection = async (id, payload) => {
  const res = await api.put(`${base}/collections/${id}`, payload);
  return res.data.data;
};

export const deleteSnoopyCollection = async (id) => {
  const res = await api.delete(`${base}/collections/${id}`);
  return res.data;
};
