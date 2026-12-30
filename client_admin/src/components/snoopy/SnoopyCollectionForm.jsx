import { useState } from "react";

export default function SnoopyCollectionForm({ collection, saving, error, onSave, onDelete }) {
  const [name, setName] = useState(collection.name || "");
  const [description, setDescription] = useState(collection.description || "");

  return (
    <form
      className="space-y-3.5 pt-1"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ name: name.trim(), description: description.trim() });
      }}
    >
      <label className="block text-xs font-medium text-text-secondary">
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={60}
          className="bk-field mt-1.5"
        />
      </label>
      <label className="block text-xs font-medium text-text-secondary">
        Description <span className="font-normal opacity-60">(optional)</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          maxLength={300}
          className="bk-field mt-1.5"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-rose-400">
          {error}
        </p>
      )}
      <button type="submit" disabled={saving || !name.trim()} className="bk-cta">
        {collection._id ? "Save changes" : "Create collection"}
      </button>
      {collection._id && (
        <button type="button" onClick={onDelete} disabled={saving} className="dash-btn dash-btn-danger w-full">
          Delete collection
        </button>
      )}
    </form>
  );
}
