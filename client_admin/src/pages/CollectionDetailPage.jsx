import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import PageHeader from "../components/ui/PageHeader";
import CollectionItemCard from "../components/collections/CollectionItemCard";
import SuccessToast from "../components/ui/SuccessToast";
import { groupOwnedSnoopys } from "../utils/snoopy";

const collectionConfig = {
  pokemon: { title: "Pokédex Collection", baseField: "basePokemon", displayField: "displayedPokemon", limit: 6 },
  snoopy: { title: "Snoopy Gallery", baseField: "snoopyArtBase", displayField: "displayedSnoopyArt", limit: 6 },
  habbo: { title: "Habbo Rare Furni", baseField: "habboRareBase", displayField: "displayedHabboRares", limit: 6 },
  yugioh: { title: "Yu-Gi-Oh! Binder", baseField: "yugiohCardBase", displayField: "displayedYugiohCards", limit: 6 },
};

const CollectionDetailPage = () => {
  const { collectionType } = useParams();
  const { user, setUser } = useAuth();

  const [collection, setCollection] = useState([]);
  const [snoopyCollections, setSnoopyCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const config = collectionConfig[collectionType];

  useEffect(() => {
    const fetchCollection = async () => {
      if (!config) {
        setError("Invalid collection type specified.");
        setLoading(false);
        return;
      }
      try {
        const response = await api.get(`/users/me/collection/${collectionType}`);
        const fetched = response.data.data || [];
        setCollection(fetched);
        setSnoopyCollections(response.data.collections || []);

        // Reconcile displayed items: if any displayed IDs aren't in the fetched collection
        // (e.g., collectible was deleted), remove them from the displayed array for this type.
        const displayedIdsSafe = Array.isArray(user?.[config.displayField])
          ? user[config.displayField].map((it) => it._id)
          : [];
        const ownedIds = new Set(fetched.map((it) => it._id));
        const reconciled = displayedIdsSafe.filter((id) => ownedIds.has(id));
        if (reconciled.length !== displayedIdsSafe.length) {
          try {
            await api.put("/users/me/profile/display", {
              collectionType: collectionType,
              items: reconciled,
            });
            // Refresh user context so UI reflects changes everywhere
            const updatedUserRes = await api.get("/auth/me");
            setUser(updatedUserRes.data.data);
            const removedCount = displayedIdsSafe.length - reconciled.length;
            setToastMessage(`Removed ${removedCount} no-longer-owned displayed item${removedCount > 1 ? "s" : ""}.`);
            setToastOpen(true);
          } catch (reconErr) {
            console.warn("Failed to reconcile displayed items after deletion:", reconErr);
          }
        }
      } catch (err) {
        setError("Failed to fetch collection.");
      } finally {
        setLoading(false);
      }
    };
    fetchCollection();
  }, [collectionType, config]);

  const handleUpdateDisplay = async (itemId, isCurrentlyDisplayed) => {
    // --- THIS IS THE FIX ---
    // We safely get the array of displayed items, defaulting to an empty array if it doesn't exist.
    const displayedItems = Array.isArray(user[config.displayField])
      ? user[config.displayField].map((item) => item._id)
      : [];
    let newDisplayedIds;

    if (isCurrentlyDisplayed) {
      newDisplayedIds = displayedItems.filter((id) => id !== itemId);
    } else {
      if (displayedItems.length >= config.limit) {
        alert(`You can only display a maximum of ${config.limit} items.`);
        return;
      }
      newDisplayedIds = [...displayedItems, itemId];
    }

    try {
      console.log("Updating display with:", {
        collectionType: collectionType,
        items: newDisplayedIds,
      });

      const response = await api.put("/users/me/profile/display", {
        collectionType: collectionType,
        items: newDisplayedIds,
      });

      console.log("Update response:", response.data);

      const updatedUserRes = await api.get("/auth/me");
      console.log("Updated user data:", updatedUserRes.data);

      setUser(updatedUserRes.data.data);
    } catch (error) {
      console.error("Error updating display:", error);
      alert("Failed to update display.");
    }
  };

  const handleClearDisplayed = async () => {
    if (!config) return;
    const currentDisplayedIds = Array.isArray(user?.[config.displayField])
      ? user[config.displayField].map((it) => it._id)
      : [];
    if (currentDisplayedIds.length === 0) return;
    const ok = window.confirm("Remove all displayed items from your profile for this collection?");
    if (!ok) return;
    try {
      await api.put("/users/me/profile/display", {
        collectionType: collectionType,
        items: [],
      });
      const updatedUserRes = await api.get("/auth/me");
      setUser(updatedUserRes.data.data);
      setToastMessage("Cleared all displayed items for this collection.");
      setToastOpen(true);
    } catch (err) {
      console.error("Failed to clear displayed items:", err);
      alert("Failed to clear displayed items.");
    }
  };

  if (!config)
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-2xl">
        Error: Unknown Collection Type "{collectionType}"
      </motion.div>
    );

  if (loading)
    return (
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-white text-center">
        Loading Collection...
      </motion.p>
    );

  if (error)
    return (
      <motion.p
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="text-red-500"
      >
        {error}
      </motion.p>
    );

  // We use the same safe array check here before calling .map()
  const displayedIds = Array.isArray(user[config.displayField])
    ? user[config.displayField].map((item) => item._id)
    : [];

  // Get the actual displayed items from the collection - ensure collection is an array
  const displayedItems = Array.isArray(collection) ? collection.filter((item) => displayedIds.includes(item._id)) : [];

  // Snoopys are grouped by collection; every other type, or no collections yet, is one unnamed group.
  const groups = snoopyCollections.length
    ? groupOwnedSnoopys(collection, snoopyCollections)
    : [{ _id: "all", items: Array.isArray(collection) ? collection : [] }];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      <SuccessToast open={toastOpen} message={toastMessage} onClose={() => setToastOpen(false)} />
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="mb-6"
      >
        <Link to="/collections" className="hover:opacity-90" style={{ color: "var(--color-primary)" }}>
          &larr; Back to Collections Hub
        </Link>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <PageHeader
          title={config.title}
          subtitle={`You have collected ${Array.isArray(collection) ? collection.length : 0} items.`}
        />
      </motion.div>

      {/* Profile Display Counter and Status */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="mb-6 p-4 rounded-lg border"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-primary)" }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--color-text-main)" }}>
              Profile Display
            </h3>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Select up to {config.limit} items to showcase on your profile
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold" style={{ color: "var(--color-primary)" }}>
              {displayedIds.length}/{config.limit}
            </div>
            <div className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
              Selected
            </div>
            {displayedIds.length > 0 && (
              <button
                onClick={handleClearDisplayed}
                className="mt-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-red-600/80 hover:bg-red-600 text-white text-xs"
                title="Clear all displayed items"
              >
                Clear Displayed
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Displayed Items Section - Only show if items are selected */}
      {displayedItems.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mb-8"
        >
          <motion.h3
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.7 }}
            className="text-xl font-semibold mb-4 flex items-center gap-2"
            style={{ color: "var(--color-text-main)" }}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: "var(--color-primary)" }}></span>
            Currently Displayed on Profile
          </motion.h3>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 p-4 rounded-lg border"
            style={{ background: "var(--color-surface)", borderColor: "var(--color-primary)" }}
          >
            {displayedItems.map((item, index) => (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.9 + index * 0.1 }}
                whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
                className="h-auto"
              >
                <CollectionItemCard
                  item={item}
                  config={config}
                  isDisplayed={true}
                  isDisplayFull={false}
                  onSelect={handleUpdateDisplay}
                  isCompact={true}
                />
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      )}

      {/* All Collection Items */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: displayedItems.length > 0 ? 1.2 : 0.6 }}
      >
        <motion.h3
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: displayedItems.length > 0 ? 1.3 : 0.7 }}
          className="text-xl font-semibold mb-4"
          style={{ color: "var(--color-text-main)" }}
        >
          Full Collection
        </motion.h3>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: displayedItems.length > 0 ? 1.4 : 0.8 }}
          className="space-y-6 p-4 rounded-lg border"
          style={{ background: "var(--color-surface)", borderColor: "var(--color-primary)" }}
        >
          {groups.map((group) => (
            <section key={group._id} aria-label={group.name}>
              {group.name && (
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h4 className="truncate text-sm font-semibold text-text-main">{group.name}</h4>
                  <span className="shrink-0 text-xs tabular-nums text-text-secondary">
                    {group.total ? `${group.items.length} of ${group.total}` : group.items.length}
                  </span>
                </div>
              )}
              {group.items.length === 0 && group.name && (
                <p className="text-xs text-text-secondary">None collected yet.</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {group.items.map((item) => (
                  <CollectionItemCard
                    key={item._id}
                    item={item}
                    config={config}
                    isDisplayed={displayedIds.includes(item._id)}
                    isDisplayFull={displayedIds.length >= config.limit}
                    onSelect={handleUpdateDisplay}
                    isCompact={true}
                  />
                ))}
              </div>
            </section>
          ))}
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default CollectionDetailPage;
