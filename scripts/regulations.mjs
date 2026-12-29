// Local publishing tool. Never import the management API into the Next.js app.
function publicUrl(raw) {
  if (!raw || !URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    /(^|\.)quickconnect\.to\.?$/i.test(url.hostname) ||
    url.username ||
    url.password ||
    !/\.[a-z]{2,}$/i.test(url.hostname) ||
    /\.(local|internal|localhost)$/i.test(url.hostname)
  ) {
    return null;
  }
  for (const key of [...url.searchParams.keys()]) {
    if (/^utm_|^_gl$|token|session|signature|password|api.?key/i.test(key)) {
      url.searchParams.delete(key);
    }
  }
  return url.href;
}

function partialDate({ year, month, day }) {
  if (!year) return null;
  return [year, month, day]
    .filter(Boolean)
    .map((n) => String(n).padStart(2, "0"))
    .join(".");
}

function documents(links) {
  const result = [];
  const kind = "official";
  const seen = new Set();
  for (const link of links
    .filter((l) => l.kind === kind)
    .sort((a, b) => a.sort_order - b.sort_order)) {
    const url = publicUrl(link.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const text = link.label?.trim();
    const label = text && !/https?:|www\./i.test(text) ? text : null;
    result.push({ kind, label, url });
  }
  return result;
}

export function snapshot(rows, meta) {
  // Resolve only dictionary entries referenced by published records.
  const labels = new Map(
    [...meta.jurisdictions, ...meta.categories, ...meta.statuses, ...meta.mandatory_levels].map(
      (item) => [item.id, item.label],
    ),
  );
  function label(ref) {
    if (!ref) return null;
    if (!labels.has(ref.id)) throw new Error("選單已變更，請重新同步。");
    return labels.get(ref.id);
  }

  const teamUrls = new Set(
    rows
      .flatMap((row) => row.links)
      .filter((link) => link.kind === "team")
      .map((link) => publicUrl(link.url))
      .filter(Boolean),
  );
  const records = rows.filter((r) => r.deleted_at === null);
  if (!records.length) throw new Error("沒有可公開的資料，保留前次檔案。");
  return {
    updated: records
      .map((r) => new Date(r.updated_at).toISOString())
      .sort()
      .at(-1),
    items: records.map((r) => ({
      international: r.jurisdiction.code === "intl",
      source: label(meta.jurisdictions.find((j) => j.code === r.jurisdiction.code) ?? r.jurisdiction),
      number: r.legacy_code,
      needs_review: r.needs_review,
      series: r.series?.name ?? null,
      series_order: r.series_order ?? null,
      version: r.version_label ?? null,
      updated: new Date(r.updated_at).toISOString(),
      name: r.short_name,
      full_name: r.full_name === r.short_name ? null : r.full_name,
      status: label(r.status),
      category: label(r.category),
      mandatory: label(r.mandatory_level),
      passed: partialDate(r.passed),
      effective: partialDate(r.effective),
      symbol: r.status.symbol ?? null,
      color: r.mandatory_level?.color ?? null,
      regions: r.regions.map((region) => region.name),
      timeline: Object.fromEntries(
        r.timeline_items
          .filter((t) => ["main", "copy"].includes(t.layout_code) && t.is_visible === true)
          .map((t) => [t.layout_code, t.position_y ?? null]),
      ),
      documents: documents(r.links).filter((link) => !teamUrls.has(link.url)),
    })),
  };
}

export async function collect(read) {
  const meta = await read("meta/options?include_inactive=true");
  const rows = [];
  let total;
  for (let page = 1; ; page++) {
    const result = await read("regulations?deleted=exclude&page_size=200&page=" + page);
    total ??= result.total;
    if (!Number.isInteger(total) || total !== result.total || !result.items.length) {
      throw new Error("資料筆數異常或同步期間發生異動，保留前次檔案。");
    }
    rows.push(...result.items);
    if (rows.length >= total) break;
  }
  if (rows.length !== total || new Set(rows.map((r) => r.id)).size !== total) {
    throw new Error("分頁有重複或遺漏，請重新同步。");
  }
  return snapshot(rows, meta);
}
