import { scaleLinear } from "d3-scale";

const spacing = 240;
const laneStep = 116;
export const cardHeight = 106;
export const cardWidth = 210;

export function yearValue(date) {
  const [year, month, day] = date.split(".").map(Number);
  const start = Date.UTC(year, 0, 1);
  const anchor = Date.UTC(year, (month ?? 7) - 1, day ?? (month ? 15 : 1));
  return year + (anchor - start) / (Date.UTC(year + 1, 0, 1) - start);
}

export function makeChart(items, basis, layout) {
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
  const width = (end - start + 1) * spacing + 2 * 120;
  const x = scaleLinear()
    .domain([start, end + 1])
    .range([120, width - 120]);
  const ticks = Array.from({ length: end - start + 1 }, (_, i) => ({
    year: start + i,
    x: x(start + i),
  }));

  // Place saved cards first. A neighbouring free slot keeps shared dates readable.
  const lanes = { intl: [], tw: [] };
  const cards = [];
  for (const saved of [true, false]) {
    for (const entry of dated) {
      const { item, date, position } = entry;
      if ((position != null) !== saved) continue;
      const side = item.international ? "intl" : "tw";
      const occupied = lanes[side];
      const center = x(date);
      const preferred = saved ? Math.min(10, Math.round((Math.abs(position) * 36) / laneStep)) : 0;
      let lane = preferred;
      while (occupied[lane]?.some((other) => Math.abs(center - other) < cardWidth + 12)) lane++;
      (occupied[lane] ??= []).push(center);
      cards.push({ item, center, lane, saved });
    }
  }
  const half = Math.max(3, lanes.intl.length, lanes.tw.length) * laneStep + 56;
  for (const card of cards) {
    const distance = 38 + card.lane * laneStep;
    card.top = card.item.international ? half - distance - cardHeight : half + distance;
  }
  return { cards, undated, ticks, width, height: 2 * half, axis: half };
}
