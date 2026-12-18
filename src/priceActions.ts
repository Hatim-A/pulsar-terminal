import { quoteInput } from "./market";
import { get, set, chooseSide } from "./store";

// Book and chart shortcuts only prepare a draft. Recenter it without opening the keyboard.
export function prefillLimit(p: number, buy: boolean) {
  chooseSide(buy ? "Buy" : "Sell");
  set({
    kind: "Limit",
    limit: quoteInput(get().symbol, p),
  });
  requestAnimationFrame(() => {
    const ticket = document.querySelector<HTMLElement>(".ticket");
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (matchMedia("(max-width:959px)").matches)
      ticket?.closest("section")?.scrollIntoView({
        block: "center",
        behavior: reduced ? "instant" : "smooth",
      });
    if (!reduced)
      ticket?.querySelector(".limit-row .field")?.animate(
        [
          { borderColor: "var(--accent)", backgroundColor: "var(--tint)" },
          { borderColor: "var(--border)", backgroundColor: "var(--deep)" },
        ],
        { duration: 1000, easing: "ease-out" },
      );
  });
}

export function armAlert(threshold: number) {
  const { symbol, frame, alerts, replay } = get();
  if (
    replay ||
    !Number.isInteger(threshold) ||
    threshold < 1 ||
    threshold > 1e8
  )
    return false;
  if (alerts.some((a) => a.symbol === symbol && a.threshold === threshold))
    return false;
  set({
    alerts: [
      { symbol, threshold, above: threshold >= frame.quotes[symbol].p },
      ...alerts,
    ],
  });
  return true;
}
