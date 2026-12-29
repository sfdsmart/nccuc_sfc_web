export const initial = {
  q: "",
  source: "",
  category: "",
  status: [],
  mandatory: [],
  series: "",
  needs_review: "",
  year: "",
  date_from: "",
  date_to: "",
  basis: "effective",
  sort: "-date",
  intlCategory: "",
  twCategory: "",
  region: "",
  layout: "main",
  view: "list",
  page: 1,
  page_size: 50,
};
const allowed = {
  basis: ["effective", "passed"],
  view: ["list", "timeline"],
  layout: ["main", "copy"],
  needs_review: ["", "true", "false"],
  sort: ["date", "-date", "name", "-name", "number", "-number", "updated", "-updated"],
};
export function fromSearch(search, regions) {
  const params = new URLSearchParams(search);
  const result = { ...initial };
  for (const [key, fallback] of Object.entries(initial)) {
    const value = params.get(key);
    if (value === null) continue;
    if (Array.isArray(fallback)) result[key] = [...new Set(params.getAll(key).filter(Boolean))];
    else if (key === "page") result.page = Number.isSafeInteger(+value) && +value > 0 ? +value : 1;
    else if (key === "page_size") result.page_size = [20, 50, 100].includes(+value) ? +value : 50;
    else if (key === "date_from" || key === "date_to")
      result[key] = /^\d{4}-\d\d-\d\d$/.test(value) ? value : "";
    else if (!allowed[key] || allowed[key].includes(value)) result[key] = value;
  }
  if (regions?.length === 0) result.region = "";
  return result;
}

export function toSearch(state) {
  const params = new URLSearchParams();
  for (const [key, fallback] of Object.entries(initial)) {
    const value = state[key];
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value != null && value !== fallback) params.set(key, String(value));
  }
  return params.toString();
}

// Same first-day sort key as the generated PostgreSQL columns. Display keeps original precision.
function dateKey(value) {
  if (!value) return null;
  const [y, m = "01", d = "01"] = value.split(".");
  return [y, m, d].join("-");
}
const collator = new Intl.Collator("zh-TW", { numeric: true });
export function filterItems(items, filters, timeline = false) {
  const {
    q,
    basis,
    source,
    category,
    status,
    mandatory,
    region,
    intlCategory,
    twCategory,
    year,
    date_from,
    date_to,
    series,
    needs_review,
    sort,
  } = { ...initial, ...filters };
  const search = q.trim().toLowerCase();
  const field = sort.replace("-", "");
  const value = (r) => (field === "date" ? dateKey(r[basis]) : r[field]);
  return items
    .filter((r) => {
      const date = dateKey(r[basis]);
      if (
        region &&
        (!timeline || r.international) &&
        (!r.international || !(r.regions.length ? r.regions.includes(region) : region === "未分類"))
      )
        return false;
      if (timeline) {
        const side = r.international ? intlCategory : twCategory;
        if (side && side !== r.category) return false;
      }
      return (
        (!source || source === r.source) &&
        (!category || category === r.category) &&
        (!status.length || status.includes(r.status)) &&
        (!mandatory.length || mandatory.includes(r.mandatory ?? "未分類")) &&
        (!series || series === r.series) &&
        (!needs_review || String(r.needs_review) === needs_review) &&
        (!year || date?.startsWith(year)) &&
        (!date_from || (date && date >= date_from)) &&
        (!date_to || (date && date <= date_to)) &&
        (!search || [r.name, r.full_name, r.number].some((s) => s?.toLowerCase().includes(search)))
      );
    })
    .sort((a, b) => {
      const x = value(a),
        y = value(b);
      if (!x || !y) return Number(!x) - Number(!y);
      return (sort.startsWith("-") ? -1 : 1) * collator.compare(x, y);
    });
}
