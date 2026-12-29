import { scaleLinear } from "d3-scale";

const laneStep = 116;
export const cardHeight = 106;
export const cardWidth = 210;

export function yearValue(date) {
  const [year, month, day] = date.split(".").map(Number);
  const start = Date.UTC(year, 0, 1);
  const anchor = Date.UTC(year, (month ?? 7) - 1, day ?? (month ? 15 : 1));
  return year + (anchor - start) / (Date.UTC(year + 1, 0, 1) - start);
}

export function makeChart(items, basis, layout, splitBySource = false) {
  const dated = items
    .filter((item) => item[basis])
    .map((item) => ({
      item,
      date: yearValue(item[basis]),
      position: item.timeline[layout],
    }))
    .sort((a, b) => a.date - b.date);
  const undated = items.filter((item) => !item[basis]);
  if (!dated.length) return { cards: [], undated };
  const start = Math.floor(dated[0].date);
  const end = Math.floor(dated.at(-1).date);
  // Give short ranges room for adjacent dates without moving their anchors.
  const years = end - start + 1;
  const spacing = splitBySource ? 240 : Math.max(240, Math.min(680, 1360 / years));
  const width = years * spacing + 2 * 120;
  const x = scaleLinear()
    .domain([start, end + 1])
    .range([120, width - 120]);
  const ticks = Array.from({ length: end - start + 1 }, (_, i) => ({
    year: start + i,
    x: x(start + i),
  }));

  // Rows are indexed from the axis outwards on both sides.
  const lanes = { above: [], below: [] };
  const cards = [];
  const freeLane = (side, center, start) => {
    let lane = start;
    while (lanes[side][lane]?.some((other) => Math.abs(center - other) < cardWidth + 12)) lane++;
    return lane;
  };
  let nextSide = "above";
  // Keep recent cards close to the axis in the initial viewport.
  const ordered = splitBySource
    ? [...dated].sort((a, b) => Number(b.position != null) - Number(a.position != null))
    : [...dated].reverse();
  for (const { item, date, position } of ordered) {
    const saved = position != null;
    const center = x(date);
    let side, lane;
    if (splitBySource) {
      side = item.international ? "above" : "below";
      const preferred = saved ? Math.min(10, Math.round((Math.abs(position) * 36) / laneStep)) : 0;
      lane = freeLane(side, center, preferred);
    } else {
      const above = freeLane("above", center, 0);
      const below = freeLane("below", center, 0);
      side = above === below ? nextSide : above < below ? "above" : "below";
      lane = Math.min(above, below);
      nextSide = side === "above" ? "below" : "above";
    }
    (lanes[side][lane] ??= []).push(center);
    cards.push({ item, center, lane, saved, side });
  }
  const half = Math.max(3, lanes.above.length, lanes.below.length) * laneStep + 56;
  for (const card of cards) {
    const distance = 38 + card.lane * laneStep;
    card.top = card.side === "above" ? half - distance - cardHeight : half + distance;
  }
  return { cards, undated, ticks, width, height: 2 * half, axis: half };
}
