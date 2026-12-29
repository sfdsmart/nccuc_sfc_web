import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { documentTitle, linkKinds } from "./documents";
import { makeChart, cardHeight, cardWidth } from "./timeline.mjs";
import css from "./timeline.module.css";

const shortcuts = { official: "官" };
const unclassifiedColor = "#b8c7c3";

function Card({ card, basis, open }) {
  const { item, center, top, saved } = card;
  return (
    <article
      className={css.card}
      draggable={false}
      style={{
        left: center - cardWidth / 2,
        top,
        width: cardWidth,
        height: cardHeight,
        borderTopColor: item.color || unclassifiedColor,
      }}
      data-saved={saved}
    >
      <button
        className={css.content}
        draggable={false}
        title={item.name}
        onClick={() => open(item)}
        aria-label={item.source + " " + item.name + " " + item[basis]}
      >
        <span className={css.meta}>
          <span>{item.source}</span>
          <time>{item[basis]}</time>
        </span>
        <strong>
          {item.symbol}
          {item.name}
        </strong>
        <small>{item.mandatory || "未分類"}</small>
      </button>
      <div className={css.links}>
        {Object.keys(linkKinds).map((kind) => {
          const links = item.documents.filter((link) => link.kind === kind);
          if (!links.length) return null;
          if (links.length > 1) {
            return (
              <button
                key={kind}
                title={linkKinds[kind] + "（" + links.length + " 筆）"}
                aria-label={"查看全部" + linkKinds[kind]}
                onClick={() => open(item)}
              >
                {shortcuts[kind]}
                {links.length}
              </button>
            );
          }
          const title = documentTitle(links[0], 0, 1);
          return (
            <a
              key={kind}
              href={links[0].url}
              draggable={false}
              title={title}
              aria-label={title}
              target="_blank"
              rel="noopener noreferrer"
            >
              {shortcuts[kind]}
            </a>
          );
        })}
      </div>
    </article>
  );
}

function Legend({ items }) {
  const statuses = new Map(items.map((r) => [r.status, r.symbol]));
  const colors = new Map(items.map((r) => [r.mandatory || "未分類", r.color || unclassifiedColor]));
  return (
    <div className={css.legend}>
      <div>
        <b>圓點代表法規狀態</b>
        {[...statuses].map(([label, symbol]) => (
          <span key={label}>
            {symbol} {label}
          </span>
        ))}
      </div>
      <div>
        <b>卡片頂端色條代表強制程度</b>
        {[...colors].map(([label, color]) => (
          <span key={label}>
            <i style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>
      <div>
        <b>文件</b>
        {Object.entries(linkKinds).map(
          ([kind, label]) =>
            items.some((r) => r.documents.some((d) => d.kind === kind)) && (
              <span key={kind}>
                {shortcuts[kind]}・{label}
              </span>
            ),
        )}
      </div>
    </div>
  );
}

function latestOffset(board, lastX, zoom) {
  // Keep the most recent card visible even on narrow screens.
  const margin = Math.min(board.clientWidth / 2, (cardWidth / 2 + 24) * zoom);
  return lastX * zoom - board.clientWidth + margin;
}

function Board({ chart, basis, open, view }) {
  const [zoom, setZoom] = useState(1);
  const [showLegend, setShowLegend] = useState(false);
  const scroller = useRef(null);
  const anchor = useRef(null);
  const pan = useRef(null);
  const { axis, width, height, ticks, cards } = chart;
  const lastX = Math.max(...cards.map((card) => card.center));

  function changeZoom(value, pointer) {
    const board = scroller.current;
    const next = Math.max(0.25, Math.min(2, value));
    if (next === zoom) return;
    const rect = board.getBoundingClientRect();
    const x = pointer ? pointer.clientX - rect.left : board.clientWidth / 2;
    const y = pointer ? pointer.clientY - rect.top : board.clientHeight / 2;
    anchor.current = {
      left: ((board.scrollLeft + x) * next) / zoom - x,
      top: ((board.scrollTop + y) * next) / zoom - y,
    };
    setZoom(next);
  }

  useLayoutEffect(() => {
    const board = scroller.current;
    const target = anchor.current;
    board.scrollLeft = target ? target.left : latestOffset(board, lastX, zoom);
    board.scrollTop = target ? target.top : axis * zoom - board.clientHeight / 2;
    anchor.current = null;
  }, [view, zoom, lastX, axis]);

  useEffect(() => {
    const board = scroller.current;
    function onWheel(event) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      changeZoom(zoom + (event.deltaY < 0 ? 0.25 : -0.25), event);
    }
    board.addEventListener("wheel", onWheel, { passive: false });
    return () => board.removeEventListener("wheel", onWheel);
  });

  function startPan(event) {
    if (event.pointerType === "touch" || event.button !== 0 || event.target.closest("article")) return;
    const board = event.currentTarget;
    board.setPointerCapture(event.pointerId);
    pan.current = { x: board.scrollLeft + event.clientX, y: board.scrollTop + event.clientY };
    board.dataset.panning = "true";
  }

  function movePan(event) {
    if (!pan.current) return;
    event.currentTarget.scrollLeft = pan.current.x - event.clientX;
    event.currentTarget.scrollTop = pan.current.y - event.clientY;
  }

  function endPan(event) {
    pan.current = null;
    delete event.currentTarget.dataset.panning;
  }

  return (
    <>
      <div className={css.tools}>
        <p>
          {ticks.length === 1 ? ticks[0].year : ticks[0].year + "–" + ticks.at(-1).year} 年 ·{" "}
          <span className={css.desktop}>拖曳空白處移動畫布，Ctrl＋滾輪縮放</span>
          <span className={css.mobile}>滑動畫布，點選卡片查看詳情</span>
        </p>
        <div>
          <button aria-expanded={showLegend} onClick={() => setShowLegend(!showLegend)}>
            圖例
          </button>
          <button
            onClick={() => {
              const board = scroller.current;
              board.scrollTo(latestOffset(board, lastX, zoom), axis * zoom - board.clientHeight / 2);
            }}
          >
            回到最新
          </button>
          <button
            aria-label="縮小時間軸"
            disabled={zoom <= 0.25}
            onClick={() => changeZoom(zoom - 0.25)}
          >
            −
          </button>
          <button title="恢復為 100%" onClick={() => changeZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button aria-label="放大時間軸" disabled={zoom >= 2} onClick={() => changeZoom(zoom + 0.25)}>
            ＋
          </button>
        </div>
      </div>
      {showLegend && <Legend items={cards.map((card) => card.item)} />}
      <div
        className={css.scroller}
        ref={scroller}
        role="region"
        tabIndex={0}
        aria-label="法規時間軸"
        onPointerDown={startPan}
        onPointerMove={movePan}
        onLostPointerCapture={endPan}
        onDragStart={(event) => event.preventDefault()}
      >
        <div className={css.stage} style={{ width: width * zoom, height: height * zoom }}>
          <div className={css.canvas} style={{ width, height, transform: "scale(" + zoom + ")" }}>
            <svg aria-hidden="true" width={width} height={height} className={css.grid}>
              {ticks.map(({ year, x }) => (
                <g key={year}>
                  <line x1={x} x2={x} y1={0} y2={height} stroke="#dbe8e4" />
                  <text x={x} y={axis + 22} textAnchor="middle" fill="#45685e" fontSize={14}>
                    {year}
                  </text>
                </g>
              ))}
              <line x1={0} x2={width} y1={axis} y2={axis} stroke="#527c72" strokeWidth={3} />
              {cards.map(({ center, top }, i) => (
                <g key={i}>
                  <line
                    x1={center}
                    x2={center}
                    y1={top < axis ? top + cardHeight : top}
                    y2={axis}
                    stroke="#94b7ac"
                    strokeDasharray="3 4"
                  />
                  <circle cx={center} cy={axis} r={4} fill="#307669" />
                </g>
              ))}
            </svg>
            {cards.map((card) => (
              <Card
                key={card.item.source + "-" + card.item.number + "-" + card.item.name}
                card={card}
                basis={basis}
                open={open}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export default function Timeline({ items, filters, open }) {
  const { basis, layout } = filters;
  const chart = makeChart(items, basis, layout, filters.placement === "source");
  return (
    <section className={css.timeline}>
      {chart.cards.length > 0 && (
        <Board chart={chart} basis={basis} open={open} view={JSON.stringify(filters)} />
      )}
      {chart.undated.length > 0 && (
        <div className={css.undated}>
          <b>未排入時間軸（{chart.undated.length} 筆）</b>
          {chart.undated.map((row, i) => (
            <button key={i} onClick={() => open(row)}>
              {row.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
