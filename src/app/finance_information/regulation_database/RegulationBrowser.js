"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Timeline from "./Timeline";
import { linkKinds, documentTitle } from "./documents";
import { filterItems, initial, fromSearch, toSearch } from "./query.mjs";
import styles from "./browser.module.css";

const paths = {
  list: "M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1",
  timeline: "M5 3v18M10 5h10v5H10zM10 14h7v5h-7z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 2 8",
  right: "m9 6 6 6-6 6",
  left: "m15 6-6 6 6 6",
  close: "M6 6l12 12M6 18 18 6",
  external: "M14 4h6v6M20 4 10 14M10 5H4v15h15v-6",
  calendar: "M4 5h16v16H4zM8 3v4M16 3v4M4 10h16",
};

function Icon({ name }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

const fields = { source: "來源", category: "分類", status: "狀態", mandatory: "強制性" };
function subscribe(refresh) {
  window.addEventListener("popstate", refresh);
  window.addEventListener("regulation-query", refresh);
  return () => {
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("regulation-query", refresh);
  };
}
function writeSearch(filters) {
  const search = toSearch(filters);
  window.history.replaceState(
    null,
    "",
    window.location.pathname + (search ? "?" + search : "") + window.location.hash,
  );
  window.dispatchEvent(new Event("regulation-query"));
}

function Multi({ label, options, values, onChange }) {
  const root = useRef(null);
  useEffect(() => {
    function dismiss(event) {
      if (root.current && !root.current.contains(event.target)) root.current.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);
  return (
    <details
      className={styles.multi}
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          root.current.open = false;
          root.current.querySelector("summary").focus();
        }
      }}
    >
      <summary aria-label={label}>
        <span>{values.length ? values.join("、") : "全部" + label}</span>⌄
      </summary>
      <div role="group" aria-label={label + "複選"}>
        {[...new Set([...options, ...values])].map((v) => (
          <label key={v}>
            <input
              type="checkbox"
              checked={values.includes(v)}
              onChange={(e) =>
                onChange(e.target.checked ? [...values, v] : values.filter((x) => x !== v))
              }
            />
            {v}
          </label>
        ))}
        <button type="button" onClick={() => onChange([])}>
          清除{label}
        </button>
      </div>
    </details>
  );
}

function Details({ item, close, items, open }) {
  const siblings = item.series
    ? items
        .filter((r) => r !== item && r.series === item.series && r.source === item.source)
        .sort((a, b) => (a.series_order ?? Infinity) - (b.series_order ?? Infinity))
    : [];
  return (
    <div className={styles.details}>
      <button aria-label="關閉" className={styles.close} onClick={close}>
        <Icon name="close" />
      </button>
      <p className={styles.kicker}>
        {item.source} {item.needs_review && <span className={styles.pending}>待確認</span>}
        {item.number && " ・ 編號 " + item.number}
      </p>
      <h2 id="regulation-name">{item.name}</h2>
      {item.full_name && <p>{item.full_name}</p>}
      <dl>
        {Object.entries({
          ...(item.international ? { regions: "國際地區" } : {}),
          ...(item.series ? { series: "所屬系列" } : {}),
          ...(item.version ? { version: "版本" } : {}),
          category: "分類",
          status: "狀態",
          mandatory: "強制性",
          passed: "通過時點",
          effective: "生效時點",
        }).map(([field, label]) => (
          <div key={field}>
            <dt>{label}</dt>
            <dd>
              {field === "regions" ? item.regions.join("、") || "未分類" : item[field] || "未提供"}
            </dd>
          </div>
        ))}
      </dl>
      {siblings.length > 0 && (
        <section className={styles.siblings}>
          <h3>同系列其他版本</h3>
          {siblings.map((s, i) => (
            <button key={i} onClick={() => open(s)}>
              {s.needs_review ? "【待確認】" : ""}
              {s.name} {s.version}（{s.effective || "日期未定"}）
            </button>
          ))}
        </section>
      )}
      <div className={styles.documents}>
        {Object.keys(linkKinds).map((kind) => {
          const links = item.documents.filter((link) => link.kind === kind);
          return links.map((link, i) => (
            <a key={kind + link.url} href={link.url} target="_blank" rel="noopener noreferrer">
              <span>{documentTitle(link, i, links.length)}</span> <Icon name="external" />
            </a>
          ));
        })}
      </div>
    </div>
  );
}

function SideFilters({ items, filters, change }) {
  const intl = items.filter((r) => r.international);
  const tw = items.filter((r) => !r.international);
  const select = (field, label, values) => (
    <select
      aria-label={label}
      value={filters[field]}
      onChange={(e) => change({ [field]: e.target.value })}
    >
      <option value="">全部{label}</option>
      {[...new Set(values.filter(Boolean))].map((value) => (
        <option key={value}>{value}</option>
      ))}
    </select>
  );
  return (
    <div className={styles.sideFilters}>
      {select(
        "intlCategory",
        "國際分類",
        intl.map((r) => r.category),
      )}
      {select(
        "twCategory",
        "臺灣分類",
        tw.map((r) => r.category),
      )}
    </div>
  );
}

export default function RegulationBrowser({ items, updated }) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const regions = [...new Set(items.filter((r) => r.international).flatMap((r) => r.regions).filter(Boolean))];
  const filters = fromSearch(search, regions);
  const timeline = filters.view === "timeline";
  const size = filters.page_size;
  const [selected, setSelected] = useState(null);
  const dialog = useRef(null);
  const top = useRef(null);
  const { source, basis } = filters;
  const visible = timeline ? items.filter((r) => Object.hasOwn(r.timeline, filters.layout)) : items;
  const results = filterItems(visible, filters, timeline);
  const pages = Math.ceil(results.length / size);
  const page = Math.min(filters.page, Math.max(1, pages));
  const series = [
    ...new Set(
      items
        .filter((r) => !source || source === r.source)
        .map((r) => r.series)
        .filter(Boolean),
    ),
  ];
  const years = [...new Set(visible.map((r) => r[basis]?.slice(0, 4)).filter(Boolean))].sort().reverse();

  function change(patch) {
    writeSearch({ ...filters, ...patch, page: 1, view: filters.view });
  }
  function open(row) {
    setSelected(row);
    if (!dialog.current.open) dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  function go(number) {
    writeSearch({ ...filters, page: number });
    top.current.scrollIntoView({ block: "start" });
  }

  return (
    <main className={styles.browser}>
      <div className={styles.hero}>
        <div className={styles.inner}>
          <div className={styles.breadcrumb}>
            <Link href="/">首頁</Link> / 永續財務資訊
          </div>
          <h1>永續金融法規資料庫</h1>
          <p>
            <Icon name="calendar" /> 法規最近更新 {updated}
          </p>
        </div>
      </div>
      <div className={styles.inner}>
        <div className={styles.tabs}>
          {["法規總覽", "時間軸"].map((label, i) => (
            <button
              key={label}
              aria-pressed={timeline === Boolean(i)}
              onClick={(e) => {
                writeSearch({ ...filters, view: i ? "timeline" : "list", page: 1 });
                if (i) e.currentTarget.parentElement.scrollIntoView({ block: "start" });
              }}
            >
              <Icon name={i ? "timeline" : "list"} />
              {label}
            </button>
          ))}
        </div>
        <div className={styles.filters} role="search" aria-label="法規查詢">
          <label className={styles.search}>
            <Icon name="search" />
            <input
              aria-label="搜尋法規"
              type="search"
              placeholder="搜尋法規名稱、全稱或編號"
              value={filters.q}
              onChange={(e) => change({ q: e.target.value })}
            />
          </label>
          {Object.entries(fields).map(([key, label]) => {
            const pool =
              key === "category" && source ? visible.filter((r) => r.source === source) : visible;
            const options = [...new Set(pool.map((r) => r[key]).filter(Boolean))];
            if (key === "status" || key === "mandatory") {
              if (key === "mandatory") options.push("未分類");
              return (
                <Multi
                  key={key}
                  label={label}
                  options={options}
                  values={filters[key]}
                  onChange={(values) => change({ [key]: values })}
                />
              );
            }
            return (
              <select
                key={key}
                aria-label={label}
                value={filters[key]}
                onChange={(e) =>
                  change(
                    key === "source"
                      ? {
                          source: e.target.value,
                          category: "",
                          series: "",
                          region: "",
                          intlCategory: "",
                          twCategory: "",
                        }
                      : { [key]: e.target.value, intlCategory: "", twCategory: "" },
                  )
                }
              >
                <option value="">全部{label}</option>
                {options.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            );
          })}
          <button onClick={() => change(initial)}>
            <Icon name="reset" />
            重設
          </button>
        </div>
        <div className={styles.advanced}>
          {regions.length > 0 && (
            <select
              aria-label="國際地區"
              value={filters.region}
              onChange={(e) => change({ region: e.target.value })}
            >
              <option value="">全部國際地區</option>
              <option>未分類</option>
              {regions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          )}
          <select
            aria-label="系列"
            value={filters.series}
            onChange={(e) => change({ series: e.target.value })}
          >
            <option value="">全部系列</option>
            {series.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select
            aria-label="確認狀態"
            value={filters.needs_review}
            onChange={(e) => change({ needs_review: e.target.value })}
          >
            <option value="">全部確認狀態</option>
            <option value="true">待確認</option>
            <option value="false">已確認</option>
          </select>
          <label>
            起始
            <input
              type="date"
              aria-label="起始日期"
              value={filters.date_from}
              onChange={(e) => change({ date_from: e.target.value, year: "" })}
            />
          </label>
          <label>
            結束
            <input
              type="date"
              aria-label="結束日期"
              value={filters.date_to}
              onChange={(e) => change({ date_to: e.target.value, year: "" })}
            />
          </label>
        </div>
        {filters.date_from && filters.date_to && filters.date_from > filters.date_to && (
          <p role="alert" className={styles.pending}>
            起始日期不可晚於結束日期
          </p>
        )}
        {timeline && !filters.category && (
          <SideFilters items={visible} filters={filters} change={change} />
        )}
        <div ref={top} className={styles.toolbar}>
          <span aria-live="polite">
            共 <b>{results.length}</b> 筆
          </span>
          <div>
            <select
              aria-label="日期依據"
              value={basis}
              onChange={(e) => change({ basis: e.target.value, year: "" })}
            >
              <option value="effective">生效時點</option>
              <option value="passed">通過時點</option>
            </select>
            <select
              aria-label="年份"
              value={filters.year}
              onChange={(e) => change({ year: e.target.value, date_from: "", date_to: "" })}
            >
              <option value="">全部年份</option>
              {years.map((year) => (
                <option key={year}>{year}</option>
              ))}
            </select>
            {timeline ? (
              <select
                aria-label="時間軸版本"
                value={filters.layout}
                onChange={(e) => change({ layout: e.target.value })}
              >
                <option value="main">主要版本</option>
                <option value="copy">自訂版本</option>
              </select>
            ) : (
              <>
                <select
                  aria-label="排序"
                  value={filters.sort}
                  onChange={(e) => change({ sort: e.target.value })}
                >
                  <option value="-date">日期新到舊</option>
                  <option value="date">日期舊到新</option>
                  <option value="name">名稱升冪</option>
                  <option value="-name">名稱降冪</option>
                  <option value="number">編號升冪</option>
                  <option value="-number">編號降冪</option>
                  <option value="-updated">最近更新</option>
                  <option value="updated">最早更新</option>
                </select>
                <select
                  aria-label="每頁筆數"
                  value={size}
                  onChange={(e) => change({ page_size: Number(e.target.value) })}
                >
                  {[20, 50, 100].map((n) => (
                    <option key={n} value={n}>
                      每頁 {n} 筆
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
        {!results.length ? (
          <div className={styles.empty}>
            <p>沒有符合條件的法規</p>
            <button onClick={() => change(initial)}>清除篩選條件</button>
          </div>
        ) : timeline ? (
          <Timeline items={results} filters={filters} open={open} />
        ) : (
          <>
            <div className={styles.list}>
              <div aria-hidden="true" className={styles.head}>
                <span>來源</span>
                <span>編號／法規名稱</span>
                <span>分類</span>
                <span>狀態</span>
                <span>強制性</span>
                <span>{basis === "effective" ? "生效時點" : "通過時點"}</span>
              </div>
              {results.slice((page - 1) * size, page * size).map((r, i) => (
                <button key={i} onClick={() => open(r)}>
                  <span className={styles.source}>{r.source}</span>
                  <strong>
                    {r.number && <small className={styles.number}>{r.number}</small>}
                    {r.name} {r.needs_review && <span className={styles.pending}>待確認</span>}
                  </strong>
                  <span>{r.category || "未分類"}</span>
                  <span className={styles.status}>
                    {r.symbol} {r.status}
                  </span>
                  <span>{r.mandatory || "—"}</span>
                  <span>{r[basis] || "—"}</span>
                  <Icon name="right" />
                </button>
              ))}
            </div>
            {pages > 1 && (
              <nav aria-label="法規分頁" className={styles.pages}>
                <button disabled={page === 1} aria-label="上一頁" onClick={() => go(page - 1)}>
                  <Icon name="left" />
                </button>
                <span>
                  第{" "}
                  <select aria-label="頁碼" value={page} onChange={(e) => go(Number(e.target.value))}>
                    {Array.from({ length: pages }, (_, i) => (
                      <option key={i + 1}>{i + 1}</option>
                    ))}
                  </select>{" "}
                  / {pages} 頁
                </span>
                <button disabled={page === pages} aria-label="下一頁" onClick={() => go(page + 1)}>
                  <Icon name="right" />
                </button>
              </nav>
            )}
          </>
        )}
        <p className={styles.note}>法規內容與適用日期請以主管機關公告或官方文件為準。</p>
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="regulation-name"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {selected && (
          <Details items={items} open={open} item={selected} close={() => dialog.current.close()} />
        )}
      </dialog>
    </main>
  );
}
