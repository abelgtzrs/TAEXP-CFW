import { useEffect, useRef, useState } from "react";
import { Check, Loader2, UploadCloud, X } from "lucide-react";
import { createSnoopy, uploadSnoopyImage } from "../../services/snoopyService";
import { imageFileError, nameFromFile } from "../../utils/snoopy";
import { emitToast } from "../../utils/toastBus";
import { CollectionSelect, RaritySelect } from "./SnoopySelects";

const PARALLEL_UPLOADS = 3;
const count = (n) => `${n} ${n === 1 ? "Snoopy" : "Snoopys"}`;

// Pick or drop many images, name them, then add them all to one collection.
export default function SnoopyBatchUpload({ collections, defaultCollection, onAdded }) {
  const [queue, setQueue] = useState([]);
  const [collectionId, setCollectionId] = useState(defaultCollection);
  const [rarity, setRarity] = useState("common");
  const [rejected, setRejected] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);
  const queueRef = useRef(queue);
  queueRef.current = queue;

  useEffect(() => setCollectionId(defaultCollection), [defaultCollection]);
  useEffect(() => () => queueRef.current.forEach((item) => URL.revokeObjectURL(item.preview)), []);

  const patch = (key, changes) =>
    setQueue((prev) => prev.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  const addFiles = (files) => {
    const checked = [...files].map((file) => ({ file, error: imageFileError(file) }));
    setRejected(checked.filter((c) => c.error).map((c) => `${c.file.name}: ${c.error}`));
    const added = checked
      .filter((c) => !c.error)
      .map(({ file }) => ({
        key: crypto.randomUUID?.() || `${file.name}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
        name: nameFromFile(file.name),
        rarity,
        status: "ready",
      }));
    setQueue((prev) => [...prev, ...added]);
  };

  const remove = (items) => {
    const keys = new Set(items.map((item) => item.key));
    items.forEach((item) => URL.revokeObjectURL(item.preview));
    setQueue((prev) => prev.filter((item) => !keys.has(item.key)));
  };

  const uploadAll = async () => {
    setUploading(true);
    setRejected([]);
    const pending = [...queue];
    const done = [];
    const worker = async () => {
      for (let item = pending.shift(); item; item = pending.shift()) {
        patch(item.key, { status: "uploading", error: "" });
        let { imageUrl } = item; // set when an earlier try uploaded the image but failed to save
        try {
          imageUrl = imageUrl || (await uploadSnoopyImage(item.file));
          await createSnoopy({
            name: item.name.trim(),
            rarity: item.rarity,
            imageUrl,
            snoopyCollection: collectionId || null,
          });
          patch(item.key, { status: "done" });
          done.push(item);
        } catch (err) {
          patch(item.key, {
            status: "failed",
            imageUrl,
            error: err.response?.data?.message || "Upload failed. Try again.",
          });
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));
    remove(done);
    setUploading(false);
    if (done.length) {
      emitToast({ title: `${count(done.length)} added` });
      onAdded();
    }
  };

  const failed = queue.filter((item) => item.status === "failed").length;
  const finished = queue.filter((item) => item.status === "done").length;
  const unnamed = queue.some((item) => !item.name.trim());

  return (
    <section aria-label="Upload Snoopys" className="snoopy-panel">
      <div
        className={`snoopy-drop ${dragging ? "is-over" : ""} ${queue.length ? "is-slim" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading) addFiles(e.dataTransfer.files);
        }}
      >
        <UploadCloud size={20} strokeWidth={1.75} className="shrink-0 text-text-secondary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-text-main">
            {queue.length ? "Drop more images to add them" : "Drop images here to add Snoopys"}
          </p>
          <p className="mt-0.5 text-xs text-text-secondary">
            JPG, PNG, GIF or WebP, up to 8 MB each. New Snoopys can be pulled from the shop right away.
          </p>
        </div>
        <button type="button" className="dash-btn" disabled={uploading} onClick={() => inputRef.current.click()}>
          Choose images
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {rejected.length > 0 && (
        <ul role="alert" className="mt-3 space-y-1 text-xs text-amber-400">
          {rejected.map((message, i) => (
            <li key={i}>{message}</li>
          ))}
        </ul>
      )}

      {queue.length > 0 && (
        <fieldset disabled={uploading} className="mt-4 min-w-0">
          <div className="flex flex-wrap items-end gap-3">
            <label className="snoopy-field">
              Add to collection
              <CollectionSelect
                collections={collections}
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className="dash-input"
              />
            </label>
            <label className="snoopy-field">
              Rarity for all
              <RaritySelect
                value={rarity}
                onChange={(e) => {
                  setRarity(e.target.value);
                  setQueue((prev) => prev.map((item) => ({ ...item, rarity: e.target.value })));
                }}
                className="dash-input"
              />
            </label>
          </div>

          <ul className="snoopy-queue">
            {queue.map((item) => (
              <li key={item.key} className="flex min-w-0 items-center gap-3">
                <img src={item.preview} alt="" className="snoopy-queue-img" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <input
                    value={item.name}
                    onChange={(e) => patch(item.key, { name: e.target.value })}
                    aria-label={`Name for ${item.file.name}`}
                    aria-invalid={!item.name.trim()}
                    placeholder="Name"
                    className="dash-input w-full"
                  />
                  <RaritySelect
                    value={item.rarity}
                    onChange={(e) => patch(item.key, { rarity: e.target.value })}
                    aria-label={`Rarity for ${item.name || item.file.name}`}
                    className="dash-input w-full"
                  />
                  {item.error && <p className="text-xs text-rose-400">{item.error}</p>}
                </div>
                <span className="grid w-7 shrink-0 place-items-center">
                  {item.status === "uploading" && (
                    <Loader2 size={16} className="animate-spin text-text-secondary" aria-label="Uploading" />
                  )}
                  {item.status === "done" && <Check size={16} className="text-emerald-400" aria-label="Added" />}
                  {(item.status === "ready" || item.status === "failed") && (
                    <button
                      type="button"
                      onClick={() => remove([item])}
                      aria-label={`Remove ${item.name || item.file.name}`}
                      className="dash-btn dash-btn-icon"
                    >
                      <X size={14} />
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={uploadAll}
              disabled={uploading || unnamed}
              className="bk-cta !w-auto px-5"
            >
              {uploading
                ? `Adding ${finished + 1 > queue.length ? queue.length : finished + 1} of ${queue.length}`
                : failed
                  ? `Try ${count(queue.length)} again`
                  : `Add ${count(queue.length)}`}
            </button>
            <button type="button" onClick={() => remove(queue)} className="dash-btn">
              Clear list
            </button>
            {unnamed && <span className="text-xs text-amber-400">Every image needs a name.</span>}
          </div>
        </fieldset>
      )}
    </section>
  );
}
