import { useState } from "react";
import ImageUploader from "../forms/ImageUploader";
import { snoopyImageUrl } from "../../services/snoopyService";
import { CollectionSelect, RaritySelect } from "./SnoopySelects";

const labelClass = "block text-xs font-medium text-text-secondary";

// Edits one Snoopy, or adds one from an image link when `snoopy` has no _id.
export default function SnoopyForm({ snoopy, collections, saving, error, onSave, onDelete }) {
  const [form, setForm] = useState({
    name: snoopy.name || "",
    imageUrl: snoopy.imageUrl || "",
    description: snoopy.description || "",
    rarity: snoopy.rarity || "common",
    snoopyCollection: snoopy.snoopyCollection || "",
  });
  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <form
      className="space-y-3.5 pt-1"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          ...form,
          name: form.name.trim(),
          imageUrl: form.imageUrl.trim(),
          snoopyCollection: form.snoopyCollection || null,
        });
      }}
    >
      {form.imageUrl && (
        <div className="snoopy-preview">
          <img src={snoopyImageUrl(form.imageUrl)} alt="" />
        </div>
      )}
      <label className={labelClass}>
        Name
        <input value={form.name} onChange={set("name")} required className="bk-field mt-1.5" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={labelClass}>
          Collection
          <CollectionSelect
            collections={collections}
            value={form.snoopyCollection}
            onChange={set("snoopyCollection")}
            className="bk-field mt-1.5"
          />
        </label>
        <label className={labelClass}>
          Rarity
          <RaritySelect value={form.rarity} onChange={set("rarity")} className="bk-field mt-1.5" />
        </label>
      </div>
      <label className={labelClass}>
        Description <span className="font-normal opacity-60">(optional)</span>
        <textarea value={form.description} onChange={set("description")} rows={2} className="bk-field mt-1.5" />
      </label>
      <label className={labelClass}>
        Image link
        <input
          value={form.imageUrl}
          onChange={set("imageUrl")}
          required
          placeholder="https://"
          className="bk-field mt-1.5"
        />
      </label>
      <div className="text-xs">
        <ImageUploader
          label={form.imageUrl ? "Replace image" : "Upload image"}
          onUploaded={(imageUrl) => setForm((prev) => ({ ...prev, imageUrl }))}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving || !form.name.trim() || !form.imageUrl.trim()} className="bk-cta">
        {snoopy._id ? "Save changes" : "Add Snoopy"}
      </button>
      {snoopy._id && (
        <button type="button" onClick={onDelete} disabled={saving} className="dash-btn dash-btn-danger w-full">
          Delete Snoopy
        </button>
      )}
    </form>
  );
}
