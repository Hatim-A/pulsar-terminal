import { quote, time } from "./market";

// Use Lightweight Charts' composite canvas so annotations, series visibility,
// panning and DPR match the view the trader chose. Never capture other panels.
export function saveChart(
  chart: HTMLCanvasElement,
  panel: HTMLElement,
  symbol: string,
  p: number,
  tick: number,
  interval: number,
  replay: boolean,
) {
  const target = document.createElement("canvas");
  const scale = chart.width / panel.clientWidth;
  const width = chart.width / scale,
    height = chart.height / scale;
  const slim = width < 460;
  const banner = slim ? 74 : 62;
  target.width = chart.width;
  target.height = chart.height + Math.round((banner + 32) * scale);
  const ctx = target.getContext("2d")!;
  const style = getComputedStyle(panel);
  const color = (key: string) => style.getPropertyValue("--" + key).trim();
  ctx.scale(scale, scale);
  ctx.fillStyle = color("panel");
  ctx.fillRect(0, 0, width, height + banner + 32);
  const fill = ctx.createLinearGradient(0, 0, width, 0);
  fill.addColorStop(0, color("tint"));
  fill.addColorStop(1, color("deep"));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, width, banner);
  ctx.fillStyle = color("ink");
  ctx.font = "600 " + (slim ? 16 : 21) + 'px "Geist Mono"';
  ctx.fillText(symbol + "/USDT  $" + quote(symbol, p), 14, slim ? 28 : 39);
  ctx.fillStyle = color("accent");
  ctx.font = "700 12px Geist";
  ctx.textAlign = slim ? "left" : "right";
  ctx.fillText(
    "PULSAR   /   SIMULATED" + (replay ? " REPLAY" : ""),
    slim ? 14 : width - 14,
    slim ? 48 : 27,
  );
  ctx.fillStyle = color("muted");
  ctx.font = '500 11px "Geist Mono"';
  ctx.fillText(
    interval + "m   ·   " + time(tick, true) + " UTC",
    slim ? 14 : width - 14,
    slim ? 64 : 44,
  );
  ctx.drawImage(chart, 0, banner, width, height);
  ctx.textAlign = "left";
  ctx.fillText("TradingView Lightweight Charts™", 10, banner + height + 20);
  target.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download =
      "Pulsar-" +
      symbol +
      "-" +
      interval +
      "m-" +
      time(tick, true).replaceAll(":", "") +
      "-sim.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
}
