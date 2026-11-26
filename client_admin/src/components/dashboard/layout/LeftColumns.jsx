import React from "react";
import { useLayout } from "../../../context/LayoutContext";
import { registry } from "./widgetRegistry";
import DraggableWidgetShell from "./DraggableWidgetShell";
import { balanceColumns } from "./balanceColumns";

function DropZone({ columnId, index, onDropHere, isActive }) {
  return (
    <div
      className={`h-3 my-1 rounded transition-colors ${isActive ? "bg-emerald-500/60" : "bg-transparent"}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        try {
          const data = JSON.parse(e.dataTransfer.getData("application/json"));
          onDropHere(data.id, data.fromColumn, index);
        } catch {}
      }}
    />
  );
}

function Column({ id: columnId, items, extraProps, measure }) {
  const { editMode, moveWidget, widgetVisibility, pinnedWidgets } = useLayout();
  const visibleItems = items.filter((item) => widgetVisibility[item.id] !== false && !pinnedWidgets.includes(item.id));

  const onDragStartItem = (e, itemId) => {
    e.dataTransfer.setData("application/json", JSON.stringify({ id: itemId, fromColumn: columnId }));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDropAt = (id, fromColumn, index) => {
    moveWidget(id, columnId, index);
  };

  return (
    <div className="min-w-0 flex flex-col space-y-4" onDragOver={(e) => e.preventDefault()}>
      {visibleItems.map((item, i) => {
        const Comp = registry[item.key];
        if (!Comp) return null;
        return (
          <React.Fragment key={item.id}>
            {editMode && <DropZone columnId={columnId} index={i} onDropHere={handleDropAt} />}
            <div
              ref={measure(item.id)}
              draggable={editMode}
              onDragStart={(e) => onDragStartItem(e, item.id)}
              className={`widget-enter grid ${editMode ? "cursor-move" : ""}`}
              style={{ animationDelay: `${Math.min(i * 35, 140)}ms` }}
            >
              <DraggableWidgetShell item={item} columnId={columnId} index={i}>
                <Comp {...extraProps} />
              </DraggableWidgetShell>
            </div>
          </React.Fragment>
        );
      })}
      {editMode && <DropZone columnId={columnId} index={visibleItems.length} onDropHere={handleDropAt} />}
    </div>
  );
}

const COLUMN_GAP = 16; // matches space-y-4 between widgets

export default function LeftColumns({ extraProps }) {
  const { columns, activeColumnCount, widgetVisibility, pinnedWidgets, editMode } = useLayout();
  const allColumnIds = ["col1", "col2", "col3", "col4"];
  const columnIds = allColumnIds.slice(0, activeColumnCount || 4);

  // Live height of every widget, so the columns can be rebalanced as content loads or changes.
  // Moving a widget doesn't change its height (all columns are the same width), so this can't loop.
  const [heights, setHeights] = React.useState({});
  const elementsRef = React.useRef(new Map()); // widget id -> its mounted wrapper element
  const observerRef = React.useRef(null);
  const refCallbacks = React.useRef({});

  // Re-read every mounted widget (not just the one that fired), so no height is ever stale.
  const measureAll = React.useCallback(() => {
    const read = {};
    elementsRef.current.forEach((el, id) => {
      read[id] = Math.ceil(el.getBoundingClientRect().height);
    });
    setHeights((prev) => (Object.keys(read).some((id) => prev[id] !== read[id]) ? { ...prev, ...read } : prev));
  }, []);

  // Created in an effect (not during render) so it is rebuilt after React StrictMode's mount/unmount/remount.
  React.useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measureAll);
    observerRef.current = observer;
    elementsRef.current.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [measureAll]);

  // One stable ref callback per widget id, so elements are tracked while mounted and dropped when removed.
  const measure = (id) =>
    (refCallbacks.current[id] ||= (el) => {
      const old = elementsRef.current.get(id);
      if (old) observerRef.current?.unobserve(old);
      if (el) {
        elementsRef.current.set(id, el);
        observerRef.current?.observe(el);
      } else {
        elementsRef.current.delete(id);
      }
    });

  // Outside edit mode, widgets are redistributed for even column heights (no stretching);
  // edit mode shows the saved columns so they can be dragged.
  const placed = React.useMemo(() => {
    if (editMode) return null;
    const saved = {};
    const visible = [];
    for (const columnId of columnIds) {
      (columns[columnId] || []).forEach((item, index) => {
        if (widgetVisibility[item.id] === false || pinnedWidgets.includes(item.id) || !registry[item.key]) return;
        saved[item.id] = { columnId, index };
        visible.push(item);
      });
    }
    const out = [];
    let tallest = 0;
    balanceColumns(visible, heights, columnIds.length, COLUMN_GAP).forEach((colItems, col) => {
      let top = 0;
      colItems.forEach((item) => {
        out.push({ item, col, top, ...saved[item.id] });
        top += (heights[item.id] || 0) + COLUMN_GAP;
      });
      tallest = Math.max(tallest, top - COLUMN_GAP);
    });
    return { out, tallest };
  }, [editMode, columns, columnIds.length, widgetVisibility, pinnedWidgets, heights]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = columnIds.length;

  const colsMap = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" };
  const gridClass = `grid ${colsMap[activeColumnCount] ?? "grid-cols-4"} gap-4 items-stretch`;

  const pinnedItems = pinnedWidgets
    .map((pinnedId) => {
      for (const columnId of allColumnIds) {
        const index = (columns[columnId] || []).findIndex((item) => item.id === pinnedId);
        if (index !== -1) return { item: columns[columnId][index], columnId, index };
      }
      return null;
    })
    .filter((entry) => entry && widgetVisibility[entry.item.id] !== false);

  return (
    <div className="space-y-4">
      {pinnedItems.length > 0 && (
        <div className={gridClass}>
          {pinnedItems.map(({ item, columnId, index }) => {
            const Comp = registry[item.key];
            if (!Comp) return null;
            return (
              <div key={item.id} className="widget-enter grid min-w-0">
                <DraggableWidgetShell item={item} columnId={columnId} index={index}>
                  <Comp {...extraProps} />
                </DraggableWidgetShell>
              </div>
            );
          })}
        </div>
      )}
      {placed ? (
        // One parent for every widget, positioned by column/top, so moving a widget never remounts (and reloads) it.
        <div className="relative" style={{ height: placed.tallest }}>
          {placed.out.map(({ item, col, top, columnId, index }, i) => {
            const Comp = registry[item.key];
            return (
              <div
                key={item.id}
                ref={measure(item.id)}
                className="widget-enter grid absolute min-w-0 transition-[top,left] duration-300 ease-out"
                style={{
                  top,
                  width: `calc((100% - ${(n - 1) * COLUMN_GAP}px) / ${n})`,
                  left: `calc(${col} * ((100% - ${(n - 1) * COLUMN_GAP}px) / ${n} + ${COLUMN_GAP}px))`,
                  // Hidden until measured, so widgets don't flash stacked on top of each other.
                  visibility: typeof ResizeObserver !== "undefined" && heights[item.id] === undefined ? "hidden" : undefined,
                  animationDelay: `${Math.min(i * 35, 140)}ms`,
                }}
              >
                <DraggableWidgetShell item={item} columnId={columnId} index={index}>
                  <Comp {...extraProps} />
                </DraggableWidgetShell>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={gridClass}>
          {columnIds.map((id) => (
            <Column key={id} id={id} items={columns[id] || []} extraProps={extraProps} measure={measure} />
          ))}
        </div>
      )}
    </div>
  );
}
