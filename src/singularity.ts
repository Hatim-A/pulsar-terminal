// Paint a lensed disk into the static sky. All distances use the 900 × 530
// coordinate space of the spiral. No per-frame texture generation.
export function singularity(
  c: CanvasRenderingContext2D,
  random: () => number,
  mini: boolean,
  hue: string,
  theme: string,
  alarm: boolean,
) {
  const tau = 2 * Math.PI;
  const cold = alarm
    ? "#ff5574"
    : theme === "Solar"
      ? "#ff7130"
      : theme === "Glacier"
        ? "#37dcff"
        : "#8170ff";
  const hot = alarm ? "#ffc37f" : theme === "Glacier" ? "#bdfff6" : "#ffa771";
  const pearl = theme === "Glacier" ? "#8ee1ff" : "#ffcdb3";
  const scale = mini ? 1.3 : 0.86;
  c.save();
  c.rotate(0.115);
  c.scale(scale, scale);
  function aura(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    amount: number,
  ) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, color);
    glow.addColorStop(0.32, color + "99");
    glow.addColorStop(1, color + "00");
    c.globalAlpha = amount;
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  // Dim the background at the poles and leave the outlying arms visible.
  c.globalCompositeOperation = "source-over";
  aura(0, 0, 260, 160, "#070318", 1);
  aura(6, 5, 151, 128, "#030317", 1);
  c.globalCompositeOperation = "lighter";
  aura(-10, 0, 356, 49, cold, 0.64);
  aura(0, -11, 112, 101, hue, 0.55);
  aura(-34, -20, 53, 52, hot, 0.34);
  const light = c.createLinearGradient(-175, 0, 205, 0);
  for (const [t, col] of [
    [0, cold + "00"],
    [0.21, hue],
    [0.3, hot],
    [0.375, pearl],
    [0.49, "#fff8ef"],
    [0.59, "#cccdff"],
    [0.76, cold],
    [1, cold + "00"],
  ] as const)
    light.addColorStop(t, col);
  c.strokeStyle = light;
  // Multiple images of the far side wrap above and below the shadow.
  for (const sign of [-1, 1]) {
    const count = mini ? 80 : 150;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.2) / count,
        r = 45 + t * t * (sign < 0 ? 34 : 19);
      const h = r * (sign < 0 ? 1 : 0.985);
      c.beginPath();
      c.moveTo(-r * 2.3, 0);
      c.bezierCurveTo(
        -r * 1.13,
        0,
        -r * 1.07,
        sign * h * 0.31,
        -r * 0.8,
        sign * h * 0.63,
      );
      c.bezierCurveTo(
        -r * 0.38,
        sign * h * 1.16,
        r * 0.37,
        sign * h * 1.1,
        r * 0.8,
        sign * h * 0.6,
      );
      c.bezierCurveTo(r * 1.05, sign * h * 0.28, r * 1.2, 0, r * 2.5, 0);
      c.globalAlpha =
        (1 - t) ** 1.7 *
        (0.017 + random() ** 5 * 0.19) *
        (sign < 0 ? 1 : 0.43) *
        (150 / count);
      c.lineWidth = 0.36 + random() * 1.37;
      c.stroke();
    }
  }
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  const shadow = c.createRadialGradient(0, 0, 25, 0, 0, 48);
  shadow.addColorStop(0, "#02010b");
  shadow.addColorStop(0.65, "#040313");
  shadow.addColorStop(0.88, "#24173a");
  shadow.addColorStop(0.94, hue);
  shadow.addColorStop(1, hue + "00");
  c.fillStyle = shadow;
  c.beginPath();
  c.arc(0, 0, 48, 0, tau);
  c.fill();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = 0.85;
  c.lineWidth = 1.0;
  c.beginPath();
  c.arc(0, 0, 45.3, 0, tau);
  c.stroke();
  // Foreshortened foreground streaks. Their inner edge is brightest on
  // the approaching (left) side, and fades before it reaches the last orbit.
  aura(0, 8, 277, 19, cold, 0.64);
  aura(-54, 4, 105, 21, hot, 0.65);
  aura(49, 5, 87, 14, hue, 0.62);
  for (let i = 0; i < (mini ? 215 : 390); i++) {
    const r = 64 + random() ** 1.7 * 214;
    const a = random() * 0.45;
    c.lineWidth = 0.3 + random() ** 2 * 1.7;
    c.globalAlpha =
      (1 - (r - 64) / 214) * (0.02 + random() ** 6 * 0.31) * (mini ? 1.5 : 1);
    c.strokeStyle = i % 6 === 1 ? hot : i % 7 === 4 ? cold : light;
    c.beginPath();
    c.ellipse(
      0,
      -2 + random() * 3,
      r,
      r * (0.085 + random() * 0.061),
      0,
      a,
      Math.PI - a,
    );
    c.stroke();
  }
  aura(-50, 4, 65, 3.6, "#fff6da", 0.72);
  aura(52, 5, 210, 1.3, "#eefaff", 0.69);
  for (let i = 0; i < (mini ? 650 : 1700); i++) {
    const r = 62 + random() * 224;
    const a = Math.PI * random();
    c.globalAlpha = random() ** 3 * 0.74;
    c.fillStyle = i % 4 === 1 ? hot : "#fff6ff";
    c.fillRect(
      r * Math.cos(a),
      Math.sin(a) * r * 0.13 + (random() - 0.5) * r * 0.11,
      random() * 2.3,
      0.45,
    );
  }
  c.restore();
}
