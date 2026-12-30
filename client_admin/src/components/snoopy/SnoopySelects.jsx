import { SNOOPY_RARITIES } from "../../utils/snoopy";

export function RaritySelect({ placeholder, ...props }) {
  return (
    <select {...props}>
      {placeholder && <option value="">{placeholder}</option>}
      {SNOOPY_RARITIES.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

// "" is no collection, which the server stores as null.
export function CollectionSelect({ collections, ...props }) {
  return (
    <select {...props}>
      <option value="">No collection</option>
      {collections.map((c) => (
        <option key={c._id} value={c._id}>
          {c.name}
        </option>
      ))}
    </select>
  );
}
