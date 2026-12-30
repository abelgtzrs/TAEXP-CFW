import { useCallback, useEffect, useMemo, useState } from "react";
import { FolderPlus, Link2, Pencil, Search } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Sheet from "../components/books/Sheet";
import SnoopyBatchUpload from "../components/snoopy/SnoopyBatchUpload";
import SnoopyCollectionForm from "../components/snoopy/SnoopyCollectionForm";
import SnoopyForm from "../components/snoopy/SnoopyForm";
import { CollectionSelect, RaritySelect } from "../components/snoopy/SnoopySelects";
import {
  createSnoopy,
  createSnoopyCollection,
  deleteSnoopy,
  deleteSnoopyCollection,
  listSnoopyCollections,
  listSnoopys,
  snoopyImageUrl,
  updateSnoopy,
  updateSnoopyCollection,
  updateSnoopys,
} from "../services/snoopyService";
import { SNOOPY_RARITIES } from "../utils/snoopy";
import { emitToast } from "../utils/toastBus";

const ALL = "all";
const UNSORTED = "unsorted";
const RARITY = Object.fromEntries(SNOOPY_RARITIES.map((r) => [r.value, r]));
const errorText = (err, fallback) => err.response?.data?.message || fallback;

export default function SnoopyAdminPage() {
  const [items, setItems] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [view, setView] = useState(ALL); // ALL, UNSORTED or a collection ID
  const [search, setSearch] = useState("");
  const [rarity, setRarity] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [moveTo, setMoveTo] = useState("");
  const [sheet, setSheet] = useState(null); // { type: "snoopy" | "collection", data }
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    try {
      const [snoopys, sets] = await Promise.all([listSnoopys(), listSnoopyCollections()]);
      setItems(snoopys);
      setCollections(sets);
      setLoadError("");
    } catch (err) {
      setLoadError(errorText(err, "Could not load your Snoopys."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const byId = {};
    items.forEach((it) => {
      const key = it.snoopyCollection || UNSORTED;
      byId[key] = (byId[key] || 0) + 1;
    });
    return byId;
  }, [items]);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter(
      (it) =>
        (view === ALL || (it.snoopyCollection || UNSORTED) === view) &&
        (!rarity || it.rarity === rarity) &&
        (!term || it.name.toLowerCase().includes(term) || it.snoopyId.toLowerCase().includes(term)),
    );
  }, [items, view, rarity, search]);

  const current = collections.find((c) => c._id === view);
  const allShownSelected = shown.length > 0 && shown.every((it) => selected.has(it._id));

  const openSheet = (type, data = {}) => {
    setFormError("");
    setSheet({ type, data });
  };

  // Clear the selection with the view so a bulk change can't reach Snoopys that are out of sight.
  const changeView = (next) => {
    setView(next);
    setSelected(new Set());
  };

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Runs a save from the open sheet; on failure the sheet stays open with the reason.
  const submit = async (action, fallback) => {
    setSaving(true);
    setFormError("");
    try {
      await action();
      setSheet(null);
      await load();
    } catch (err) {
      setFormError(errorText(err, fallback));
    } finally {
      setSaving(false);
    }
  };

  const saveSnoopy = (form) =>
    submit(
      () => (sheet.data._id ? updateSnoopy(sheet.data._id, form) : createSnoopy(form)),
      "Could not save this Snoopy.",
    );

  const removeSnoopy = () => {
    const { _id, name } = sheet.data;
    if (!window.confirm(`Delete ${name}? Anyone who owns it will lose it. This can't be undone.`)) return;
    submit(async () => {
      await deleteSnoopy(_id);
      setSelected((prev) => new Set([...prev].filter((id) => id !== _id)));
    }, "Could not delete this Snoopy.");
  };

  const saveCollection = (form) =>
    submit(async () => {
      if (sheet.data._id) return updateSnoopyCollection(sheet.data._id, form);
      const created = await createSnoopyCollection(form);
      return changeView(created._id);
    }, "Could not save this collection.");

  const removeCollection = () => {
    const { _id, name } = sheet.data;
    if (!window.confirm(`Delete the collection ${name}? Its Snoopys are kept, without a collection.`)) return;
    submit(async () => {
      await deleteSnoopyCollection(_id);
      setMoveTo("");
      changeView(ALL);
    }, "Could not delete this collection.");
  };

  const applyToSelected = async (changes) => {
    setSaving(true);
    try {
      await updateSnoopys([...selected], changes);
      setSelected(new Set());
      await load();
    } catch (err) {
      emitToast({ title: "Nothing changed", message: errorText(err, "Please try again.") });
    } finally {
      setSaving(false);
    }
  };

  const views = [
    { id: ALL, name: "All Snoopys", total: items.length },
    { id: UNSORTED, name: "Not in a collection", total: counts[UNSORTED] || 0 },
    ...collections.map((c) => ({ id: c._id, name: c.name, total: counts[c._id] || 0 })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Snoopy Manager"
        subtitle="Upload images in batches and sort them into collections."
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => openSheet("snoopy")} className="dash-btn">
              <Link2 size={14} aria-hidden="true" /> Add from a link
            </button>
            <button type="button" onClick={() => openSheet("collection")} className="dash-btn dash-btn-primary">
              <FolderPlus size={14} aria-hidden="true" /> New collection
            </button>
          </div>
        }
      />

      <SnoopyBatchUpload collections={collections} defaultCollection={current?._id || ""} onAdded={load} />

      {loadError && (
        <div role="alert" className="dash-empty">
          {loadError}{" "}
          <button type="button" onClick={load} className="underline">
            Try again
          </button>
        </div>
      )}

      <div className="snoopy-layout">
        <nav aria-label="Collections" className="snoopy-views scrollbar-hide">
          {views.map((v) => (
            <button key={v.id} type="button" onClick={() => changeView(v.id)} aria-pressed={view === v.id}>
              <span className="truncate">{v.name}</span>
              <span className="tabular-nums opacity-70">{v.total}</span>
            </button>
          ))}
        </nav>

        <section aria-label={current?.name || views.find((v) => v.id === view)?.name} className="min-w-0">
          {current && (
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-text-main">{current.name}</h2>
                {current.description && <p className="mt-0.5 text-xs text-text-secondary">{current.description}</p>}
              </div>
              <button type="button" onClick={() => openSheet("collection", current)} className="dash-btn shrink-0">
                <Pencil size={13} aria-hidden="true" /> Edit collection
              </button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className="relative min-w-[180px] flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSelected(new Set());
                }}
                placeholder="Search by name"
                aria-label="Search Snoopys"
                className="dash-input w-full !pl-8"
              />
            </label>
            <RaritySelect
              placeholder="Any rarity"
              value={rarity}
              onChange={(e) => {
                setRarity(e.target.value);
                setSelected(new Set());
              }}
              aria-label="Filter by rarity"
              className="dash-input"
            />
            <button
              type="button"
              disabled={!shown.length}
              onClick={() => setSelected(allShownSelected ? new Set() : new Set(shown.map((it) => it._id)))}
              className="dash-btn"
            >
              {allShownSelected ? "Clear selection" : "Select all"}
            </button>
          </div>

          {shown.length > 0 ? (
            <ul className="snoopy-grid">
              {shown.map((it) => (
                <li key={it._id} className={`snoopy-tile ${selected.has(it._id) ? "is-selected" : ""}`}>
                  <button type="button" onClick={() => openSheet("snoopy", it)} aria-label={`Edit ${it.name}`}>
                    <span className="snoopy-tile-art">
                      <img src={snoopyImageUrl(it.imageUrl)} alt="" loading="lazy" />
                    </span>
                    <span className="block truncate text-[13px] font-medium text-text-main">{it.name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-text-secondary">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: RARITY[it.rarity]?.color }}
                        aria-hidden="true"
                      />
                      {RARITY[it.rarity]?.label || it.rarity}
                    </span>
                  </button>
                  <label className="snoopy-tile-check">
                    <input
                      type="checkbox"
                      checked={selected.has(it._id)}
                      onChange={() => toggle(it._id)}
                      aria-label={`Select ${it.name}`}
                    />
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            !loadError && (
              <p className="dash-empty">
                {loading
                  ? "Loading Snoopys…"
                  : search || rarity
                    ? "No Snoopys match. Try a different search or rarity."
                    : current
                      ? "This collection is empty. Upload images above, or select Snoopys elsewhere and move them here."
                      : view === UNSORTED && items.length
                        ? "Every Snoopy is in a collection."
                        : "No Snoopys yet. Drop some images above to start."}
              </p>
            )
          )}

          {selected.size > 0 && (
            <div role="region" aria-label="Selected Snoopys" className="snoopy-bulk">
              <span className="text-[13px] font-medium tabular-nums text-text-main">{selected.size} selected</span>
              <div className="flex items-center gap-2">
                <CollectionSelect
                  collections={collections}
                  value={moveTo}
                  onChange={(e) => setMoveTo(e.target.value)}
                  aria-label="Collection to move to"
                  className="dash-input min-w-0"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => applyToSelected({ snoopyCollection: moveTo || null })}
                  className="dash-btn dash-btn-primary"
                >
                  Move
                </button>
              </div>
              <RaritySelect
                placeholder="Set rarity"
                value=""
                disabled={saving}
                onChange={(e) => applyToSelected({ rarity: e.target.value })}
                aria-label="Set rarity"
                className="dash-input"
              />
              <button type="button" onClick={() => setSelected(new Set())} className="dash-btn">
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>

      <Sheet
        open={sheet?.type === "snoopy"}
        onClose={() => setSheet(null)}
        title={sheet?.data._id ? "Edit Snoopy" : "Add from a link"}
      >
        {sheet?.type === "snoopy" && (
          <SnoopyForm
            snoopy={sheet.data._id ? sheet.data : { snoopyCollection: current?._id }}
            collections={collections}
            saving={saving}
            error={formError}
            onSave={saveSnoopy}
            onDelete={removeSnoopy}
          />
        )}
      </Sheet>
      <Sheet
        open={sheet?.type === "collection"}
        onClose={() => setSheet(null)}
        title={sheet?.data._id ? "Edit collection" : "New collection"}
      >
        {sheet?.type === "collection" && (
          <SnoopyCollectionForm
            collection={sheet.data}
            saving={saving}
            error={formError}
            onSave={saveCollection}
            onDelete={removeCollection}
          />
        )}
      </Sheet>
    </div>
  );
}
