import { useEffect, useRef, useState } from "react";
import { depth, price } from "./market";
import { useDesk, tape } from "./store";

// Perspective wireframe. x = distance from mid, y = resting shares, z = age.
export function Landscape() {
  const { frame, symbol, theme } = useDesk();
  const [yaw, turn] = useState(16);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current!,
      ctx = node.getContext("2d")!;
    function paint() {
      const ratio = Math.min(devicePixelRatio, 2),
        w = node.clientWidth,
        h = node.clientHeight;
      node.width = w * ratio;
      node.height = h * ratio;
      ctx.scale(ratio, ratio);
      const css = getComputedStyle(node);
      const angle = (yaw * Math.PI) / 180;
      const project = (x: number, y: number, z: number) => {
        const u = x * Math.cos(angle) + z * Math.sin(angle),
          v = z * Math.cos(angle) - x * Math.sin(angle);
        const d = 1 / (1 + v * 0.36);
        return [
          w * (0.5 + 0.365 * u * d),
          h * (0.71 - (y * 0.38 + v * 0.31) * d),
        ];
      };
      const rows = Array.from({ length: Math.min(25, frame.t + 1) }, (_, i) =>
        depth(symbol, frame.t - i, tape[frame.t - i].quotes[symbol].p),
      );
      for (const buy of [true, false]) {
        const color = css.getPropertyValue(buy ? "--up" : "--down").trim();
        for (let j = rows.length - 1; j >= 0; j--) {
          const list = buy ? rows[j].bids : rows[j].asks;
          const points = list.map((l, i) =>
            project(
              ((i + 1) / 16) * (buy ? -1 : 1),
              l.size / 3300,
              (j - 12) / 24,
            ),
          );
          ctx.beginPath();
          points.forEach(([x, y], i) =>
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
          );
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.94 - j * 0.027;
          ctx.lineWidth = j ? 0.8 : 2;
          ctx.stroke();
          const [x, y] = project(buy ? -1 : 1, 0, (j - 12) / 24),
            [a, b] = project(0, 0, (j - 12) / 24);
          ctx.lineTo(x, y);
          ctx.lineTo(a, b);
          ctx.closePath();
          const gradient = ctx.createLinearGradient(0, 0, 0, h);
          gradient.addColorStop(0, color);
          gradient.addColorStop(1, color + "00");
          ctx.fillStyle = gradient;
          ctx.globalAlpha = 0.19;
          ctx.fill();
          if (j) {
            const next = buy ? rows[j - 1].bids : rows[j - 1].asks;
            ctx.beginPath();
            points.forEach(([x, y], i) => {
              const [a, b] = project(
                ((i + 1) / 16) * (buy ? -1 : 1),
                next[i].size / 3300,
                (j - 13) / 24,
              );
              ctx.moveTo(x, y);
              ctx.lineTo(a, b);
            });
            ctx.stroke();
          }
        }
      }
    }
    const observer = new ResizeObserver(paint);
    observer.observe(node);
    paint();
    return () => observer.disconnect();
  }, [yaw, frame, theme, symbol]);
  return (
    <div className="landscape">
      <div className="flex justify-between num">
        <span className="up">Bids</span>
        {symbol} · ${price(frame.quotes[symbol].p)}
        <span className="down">Asks</span>
      </div>
      <canvas ref={canvas} />
      <small>16 levels · Last 2 min · Height by shares</small>
      <label>
        Rotate
        <input
          type="range"
          aria-label="Rotate landscape"
          min="-42"
          max="42"
          value={yaw}
          onChange={(e) => turn(+e.target.value)}
        />
      </label>
    </div>
  );
}
