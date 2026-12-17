import { expect, it } from "vitest";
import { generate, step } from "../src/market";
import { wire, response } from "../src/events";
const tape = generate(2960);
it("keeps the wire and the event reaction inside the replay window", () => {
  const event = wire(tape, 2400)[0];
  expect(event.id).toBe("DOGE");
  const { rows, end, points } = response(tape, event, 2400);
  expect(end).toBe(2400);
  expect(points.at(-1)?.tick).toBe(end);
  expect(rows).toHaveLength(1);
  expect(rows[0].move).toBeCloseTo(
    (tape[2400].quotes.DOGE.p / tape[2394].quotes.DOGE.p - 1) * 100,
  );
  expect(wire(tape, 100)).toEqual([]);
});
it("caps the response at five minutes and only includes affected assets", () => {
  const event = wire(tape, 1814)[0];
  const { rows, end } = response(tape, event, 2960);
  expect(end).toBe(1874);
  expect(rows.every((row) => row.s.sector === 5)).toBe(true);
  const crash = step(tape[2959], true);
  const series = [...tape.slice(0, 2960), crash];
  const selloff = wire(series, 2960)[0];
  expect(selloff.city).toBe("Singapore");
  expect(response(series, selloff, 2960).rows).toHaveLength(37);
});
