// Spread widgets over `count` columns so the column heights end up as even as possible.
// Tallest widget first, each into the currently shortest column; then each column keeps
// the widgets' original order so the layout still reads in the order you set.
// shortcut: greedy (largest-first) is near-even, not the perfect split; fine for ~20 widgets.
export function balanceColumns(items, heights, count, gap = 0) {
  const cols = Array.from({ length: count }, () => ({ total: 0, picks: [] }));
  const ordered = items.map((item, order) => ({ item, order, h: heights[item.id] || 0 }));
  [...ordered]
    .sort((a, b) => b.h - a.h || a.order - b.order)
    .forEach((entry) => {
      const shortest = cols.reduce((min, c) => (c.total < min.total ? c : min));
      shortest.total += entry.h + (shortest.picks.length ? gap : 0);
      shortest.picks.push(entry);
    });
  return cols.map((c) => c.picks.sort((a, b) => a.order - b.order).map((e) => e.item));
}
