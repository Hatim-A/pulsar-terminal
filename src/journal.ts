import { orderLabel, type Account, type Order, type Entry } from "./broker";
import { time, utcDate, MICRO, byId, quoteInput, amountInput } from "./market";

function usd(micros?: number) {
  return micros === undefined ? "" : (micros / MICRO).toFixed(6);
}
// All fields come from the simulated broker. Pending orders are separate from fills.
export function journal(account: Account) {
  const header =
    "Mode,Order ID,Event time UTC,Symbol,Side,Order type,Status,Quantity,Limit USDT,Stop USDT,Average fill USDT,Value USDT,Realized P&L USDT";
  const items = [...account.history, ...account.pending].sort(
    (a, b) => a.tick - b.tick || a.id - b.id,
  );
  const body = items.map((o: Order | Entry) => {
    const done = "status" in o && o.status === "Filled";
    return [
      "Simulated",
      o.id,
      utcDate(o.tick) + " " + time(o.tick, true),
      o.symbol + "/USDT",
      o.side,
      orderLabel(o),
      "status" in o ? o.status : "Open",
      amountInput(o.symbol, o.qty),
      o.limit ? quoteInput(o.symbol, o.limit) : "",
      o.stop ? quoteInput(o.symbol, o.stop) : "",
      done
        ? (o.value / o.qty / byId[o.symbol].scale).toFixed(
            byId[o.symbol].precision + 3,
          )
        : "",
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
