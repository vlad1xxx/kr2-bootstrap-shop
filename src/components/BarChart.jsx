import { useEffect, useId, useRef, useState } from 'react';

/* Горизонтальная столбчатая диаграмма на SVG без библиотек.
   Один показатель за раз → один цвет; подписи значений у каждого столбца,
   подсказка при наведении и фокусе, лучший вариант отмечен звёздочкой и текстом, а не цветом.
   Ширина SVG равна ширине контейнера, поэтому текст не масштабируется вместе с графиком. */

const ROW = 44;
const BAR = 20;
const AXIS_H = 22;

/** «Круглые» деления оси: шаг 1, 2 или 5 × 10ⁿ */
function niceTicks(max, count = 4) {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw);
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}

function useWidth(ref, fallback = 640) {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export default function BarChart({ data, format, best = 'min', caption }) {
  const [hover, setHover] = useState(null);
  const titleId = useId();
  const wrapRef = useRef(null);
  const width = useWidth(wrapRef);

  const narrow = width < 480;
  const labelW = narrow ? 112 : 150;
  const valueW = 92;
  const plotW = Math.max(60, width - labelW - valueW);
  const ticks = niceTicks(Math.max(...data.map((d) => d.value), 0));
  const max = ticks[ticks.length - 1];
  const height = data.length * ROW;
  const values = data.map((d) => d.value);
  const bestValue = best === 'min' ? Math.min(...values) : Math.max(...values);
  const x = (v) => labelW + (v / max) * plotW;

  return (
    <figure className="zc-chart mb-0" ref={wrapRef}>
      <svg width={width} height={height + AXIS_H} viewBox={`0 0 ${width} ${height + AXIS_H}`} role="img" aria-labelledby={titleId}>
        <title id={titleId}>{caption}</title>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={0} y2={height} className="zc-chart-grid" />
            <text x={x(t)} y={height + 16} textAnchor="middle" className="zc-chart-axis">{format(t, true)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const y = i * ROW + (ROW - BAR) / 2;
          const w = Math.max(4, x(d.value) - labelW);
          const isBest = data.length > 1 && d.value === bestValue;
          const maxChars = narrow ? 14 : 20;
          return (
            <g
              key={d.id}
              className={`zc-chart-row${hover === i ? ' is-active' : ''}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${d.label}: ${format(d.value)}${isBest ? ', самый выгодный вариант' : ''}`}
            >
              {/* зона наведения шире самого столбца */}
              <rect x={0} y={i * ROW} width={width} height={ROW} rx={6} className="zc-chart-hit" />
              <text x={labelW - 10} y={y + BAR / 2} dominantBaseline="central" textAnchor="end" className="zc-chart-label">
                {d.label.length > maxChars ? `${d.label.slice(0, maxChars - 1)}…` : d.label}
              </text>
              <path d={roundedBar(labelW, y, w, BAR, 4)} className="zc-chart-bar" />
              <text x={labelW + w + 8} y={y + BAR / 2} dominantBaseline="central" className={`zc-chart-value${isBest ? ' is-best' : ''}`}>
                {format(d.value)}{isBest ? ' ★' : ''}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="zc-chart-tooltip small" role="status" aria-live="polite">
        {hover !== null && data[hover]?.hint ? <><strong>{data[hover].label}:</strong> {data[hover].hint}</> : ' '}
      </div>
      <figcaption className="small text-body-secondary">★ — {best === 'min' ? 'самый выгодный' : 'лучший'} вариант. {caption}</figcaption>
    </figure>
  );
}

/* Столбец со скруглением только у «конца данных», начало прижато к оси. */
function roundedBar(x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  return `M${x},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h - rr} Q${x + w},${y + h} ${x + w - rr},${y + h} H${x} Z`;
}
