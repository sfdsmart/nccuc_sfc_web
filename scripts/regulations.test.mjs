import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { collect, snapshot } from "./regulations.mjs";
import {
  makeChart,
  cardHeight,
  cardWidth,
  yearValue,
} from "../src/app/finance_information/regulation_database/timeline.mjs";
import {
  filterItems,
  fromSearch,
  toSearch,
} from "../src/app/finance_information/regulation_database/query.mjs";

test("沒有國際地區時忽略舊網址的地區條件，保留來源和時間軸設定", () => {
  const search = "?region=未分類&source=臺灣&view=timeline";
  const filters = fromSearch(search, []);
  assert.equal(filters.region, "");
  assert.equal(filters.source, "臺灣");
  assert.equal(filters.view, "timeline");
  assert.equal(fromSearch("?region=歐盟", ["歐盟"]).region, "歐盟");
});

const meta = {
  jurisdictions: [{ id: "j", code: "a", label: "甲" }],
  categories: [],
  statuses: [{ id: "s", label: "狀態一" }],
  mandatory_levels: [],
};
const row = {
  id: "private",
  jurisdiction: { code: "a" },
  short_name: "測試",
  full_name: "Example",
  legacy_code: "1(2)",
  status: { id: "s" },
  deleted_at: null,
  needs_review: false,
  updated_at: "2026-08-28T00:10:00+08:00",
  notes: "private",
  created_by_label: "private",
  passed: { year: 2022 },
  effective: { year: 2024, month: 2 },
  regions: [],
  timeline_items: [
    { layout_code: "main", is_visible: false },
    { layout_code: "copy", is_visible: true },
  ],
  links: [
    { kind: "related", url: "https://example.org/other", label: "補充資料" },
    { kind: "related", url: "https://example.org/other" },
    { kind: "team", url: "https://example.org/private" },
    { kind: "related", url: "https://example.org/private" },
    { kind: "official", url: "https://example.org/doc?id=1&__RequestVerificationToken=private" },
    { kind: "official", url: "https://example.quickconnect.to/d/test" },
    { kind: "official", url: "javascript:alert(1)" },
    { kind: "official", url: "http://127.0.0.1:8080/private" },
  ],
};

test("僅保留官方文件，排除團隊網址與已刪除項目", () => {
  const { items } = snapshot([row, { ...row, deleted_at: "2026-01-01" }], meta);
  assert.deepEqual(items, [
    {
      source: "甲",
      number: "1(2)",
      series: null,
      series_order: null,
      version: null,
      updated: "2026-08-27T16:10:00.000Z",
      name: "測試",
      full_name: "Example",
      status: "狀態一",
      category: null,
      mandatory: null,
      passed: "2022",
      effective: "2024.02",
      international: false,
      regions: [],
      symbol: null,
      color: null,
      timeline: { copy: null },
      documents: [
        { kind: "official", url: "https://example.org/doc?id=1", label: null },
      ],
    },
  ]);
});

test("跨頁同步會檢查總數與重複項目", async () => {
  const read = (id) => async (path) => {
    if (path.startsWith("meta/")) return meta;
    const first = path.endsWith("page=1");
    return { items: [first ? row : { ...row, id }], total: 2 };
  };
  assert.equal((await collect(read("second"))).items.length, 2);
  await assert.rejects(collect(read(row.id)), /重複/);
  assert.throws(() => snapshot([], meta), /沒有可公開/);
});

test("搜尋比對全稱和編號，日期精度與未定日期分組保持正確", () => {
  const { items } = snapshot([row], meta);
  const rows = [...items, { ...items[0], number: "9", effective: null, full_name: null }];
  const filters = { q: "example", basis: "effective", desc: true, source: "甲" };
  assert.deepEqual(filterItems(rows, filters), items);
  assert.deepEqual(filterItems(rows, { ...filters, q: "1(2)" }), items);
  assert.equal(filterItems(rows, { ...filters, year: "2023" }).length, 0);
  const byDate = filterItems(rows, { ...filters, q: "", desc: false });
  assert.equal(makeChart(byDate, "effective", "copy").undated.length, 1);
  assert.equal(makeChart(byDate, "passed", "copy").cards.length, 2);
});

test("網站實際載入的資料符合公開欄位清單", async () => {
  const file = new URL("../src/app/finance_information/regulation_database/data.json", import.meta.url);
  const data = JSON.parse(await readFile(file, "utf8"));
  assert.deepEqual(Object.keys(data).sort(), ["items", "updated"]);
  const allowed = Object.keys(snapshot([row], meta).items[0]).sort();
  assert.ok(data.items.length > 0);
  for (const item of data.items) {
    assert.deepEqual(Object.keys(item).sort(), allowed);
    for (const [key, value] of Object.entries(item)) {
      if (key === "series_order") {
        assert.ok(value === null || Number.isInteger(value));
        continue;
      }
      if (["documents", "timeline", "regions"].includes(key)) continue;
      assert.ok(value === null || typeof value === "string" || typeof value === "boolean");
    }
    assert.ok(item.regions.every((name) => typeof name === "string"));
    for (const [layout, pos] of Object.entries(item.timeline)) {
      assert.ok(["main", "copy"].includes(layout));
      assert.ok(pos === null || Number.isFinite(pos));
    }
    for (const { kind, label, url: link, ...extra } of item.documents) {
      assert.equal(kind, "official");
      assert.ok(label === null || typeof label === "string");
      assert.deepEqual(extra, {});
      assert.match(link, /^https?:\/\//);
      assert.doesNotMatch(link, /quickconnect|token|localhost|127\.0\.0\.1|session|password/i);
    }
  }
});
test("年、月、日三種精度依原時間軸定位", () => {
  assert.equal(yearValue("2024"), yearValue("2024.07.01"));
  assert.equal(yearValue("2024.10"), yearValue("2024.10.15"));
  assert.ok(yearValue("2024.10.03") < yearValue("2024.10"));
});

test("國際與臺灣分類分別篩選", () => {
  const rows = [
    { international: true, regions: [], category: "甲" },
    { international: false, category: "乙" },
  ];
  const filters = { q: "", basis: "passed", intlCategory: "丙" };
  assert.deepEqual(filterItems(rows, filters, true), [rows[1]]);
  assert.deepEqual(
    filterItems(rows, { ...filters, intlCategory: "甲", region: "未分類", twCategory: "丁" }, true),
    [rows[0]],
  );
});

test("同日同來源的卡片預設上下均排，保留原始日期位置", () => {
  const rows = Array.from({ length: 6 }, () => ({
    international: false, effective: "2026.02.26", timeline: { main: null },
  }));
  const { cards, axis } = makeChart(rows, "effective", "main");
  assert.equal(cards.filter((c) => c.top < axis).length, 3);
  assert.equal(new Set(cards.map((c) => c.center)).size, 1);
  assert.equal(new Set(cards.map((c) => c.top)).size, 6);
  assert.equal(fromSearch("?placement=source").placement, "source");
  assert.equal(fromSearch("").placement, "balanced");
});

test("短區間的密集日期與同日卡片可在軸線上下各兩列顯示", () => {
  const dates = ["2025.05.06", "2025.12.19", ...Array(3).fill("2026.02.26"), ...Array(3).fill("2026")];
  const rows = dates.map((effective) => ({ effective, timeline: { main: null } }));
  const { cards, axis } = makeChart(rows, "effective", "main");
  assert.equal(cards.filter((c) => c.top < axis).length, 4);
  assert.ok(cards.every((c) => c.lane < 2));
});

for (const split of [true, false]) {
  test((split ? "按來源分排" : "上下均排") + "時主版與自訂版卡片不重疊", async () => {
    const file = new URL("../src/app/finance_information/regulation_database/data.json", import.meta.url);
    const { items } = JSON.parse(await readFile(file, "utf8"));
    for (const basis of ["effective", "passed"])
      for (const layout of ["main", "copy"]) {
        const visible = items.filter((r) => Object.hasOwn(r.timeline, layout));
        const { cards, axis, undated } = makeChart(visible, basis, layout, split);
        assert.equal(cards.length + undated.length, visible.length);
        for (const [i, a] of cards.entries()) {
          if (split) assert.ok(a.item.international ? a.top + cardHeight < axis : a.top > axis);
          for (const b of cards.slice(i + 1)) {
            assert.ok(Math.abs(a.center - b.center) >= cardWidth || Math.abs(a.top - b.top) >= cardHeight);
          }
        }
      }
  });
}
test("公開資料保留所有項目，排除核對標記和說明，忽略舊網址的確認條件", () => {
  const { items } = snapshot(
    [
      row,
      {
        ...row,
        needs_review: true,
        review_note: "內部",
        series: { name: "系列甲", id: "private" },
        series_order: 2,
        version_label: "第二版",
      },
    ],
    meta,
  );
  assert.equal(items.length, 2);
  assert.equal(JSON.stringify(items).includes("內部"), false);
  assert.equal(filterItems(items, { series: "系列甲" })[0].version, "第二版");
  assert.ok(items.every((item) => !("needs_review" in item)));
  for (const value of ["true", "false"]) {
    const filters = fromSearch("?needs_review=" + value);
    assert.equal(toSearch(filters), "");
    assert.equal(filterItems(items, filters).length, 2);
    assert.equal(filterItems(items, filters, true).length, 2);
  }
});
test("網址保留複選、查詢字元、排序與分頁", () => {
  const filters = {
    ...fromSearch(""),
    q: "a&b + 12%",
    status: ["甲", "乙"],
    mandatory: ["未分類"],
    sort: "name",
    page: 3,
    page_size: 20,
  };
  assert.deepEqual(fromSearch(toSearch(filters)), filters);
  assert.equal(fromSearch("?page=-1&page_size=0").page_size, 50);
});
test("日期區間、國際地區與複選交集", () => {
  const { items } = snapshot([row], meta);
  const rows = [...items, { ...items[0], international: true, status: "另一個狀態" }];
  const f = {
    date_from: "2024-02-01",
    date_to: "2024-02-01",
    mandatory: ["未分類"],
    status: ["狀態一", "另一個狀態"],
  };
  assert.equal(filterItems(rows, f).length, 2);
  assert.equal(filterItems(rows, { ...f, region: "未分類" }).length, 1);
  assert.equal(filterItems(rows, { ...f, date_from: "2024-02-02" }).length, 0);
  assert.equal(filterItems(rows, { ...f, basis: "passed" }).length, 0);
});
