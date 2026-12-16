import { orderLabel, type Account, type Order, type Entry } from "./broker";
import { time } from "./market";

function usd(cents?: number) {
  return cents === undefined ? "" : (cents / 100).toFixed(2);
}
// All fields come from the simulated broker. Pending orders are separate from fills.
export function journal(account: Account) {
  const header =
    "Mode,Order ID,Event time ET,Symbol,Side,Order type,Status,Shares,Limit USD,Stop USD,Average fill USD,Value USD,Realized P&L USD";
  const items = [...account.history, ...account.pending].sort(
    (a, b) => a.tick - b.tick || a.id - b.id,
  );
  const body = items.map((o: Order | Entry) => {
    const done = "status" in o && o.status === "Filled";
    return [
      "Simulated",
      o.id,
      time(o.tick, true),
      o.symbol,
      o.side,
      orderLabel(o),
      "status" in o ? o.status : "Open",
      o.qty,
      usd(o.limit),
      usd(o.stop),
      done ? (o.value / o.qty / 100).toFixed(6) : "",
      done ? usd(o.value) : "",
      done && o.side === "Sell" ? usd(o.profit) : "",
    ].join(",");
  });
  return [header, ...body, ""].join("\r\n");
}
export function saveJournal(account: Account, tick: number) {
  const url = URL.createObjectURL(
    new Blob([journal(account)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "pulsar-paper-" + time(tick, true).replaceAll(":", "") + ".csv";
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
