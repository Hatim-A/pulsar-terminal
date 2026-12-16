// Build compact strips of filled longitude pairs from Natural Earth's world land polygons.
import { createRequire } from "node:module";
import { writeFileSync, copyFileSync } from "node:fs";
import { feature } from "topojson-client";
const require = createRequire(import.meta.url);
const world = require("world-atlas/land-50m.json");
const polys = feature(world, world.objects.land).features[0].geometry
  .coordinates;
const rows = Array.from({ length: 225 }, () => []);
for (const polygon of polys)
  for (const ring of polygon) {
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = ring[i - 1],
        [c, d] = ring[i];
      const y0 = Math.ceil((Math.min(b, d) + 89.6) / 0.8);
      const y1 = Math.ceil((Math.max(b, d) + 89.6) / 0.8);
      for (let j = Math.max(0, y0); j < Math.min(rows.length, y1); j++) {
        const lon = a + ((c - a) * (j * 0.8 - 89.6 - b)) / (d - b);
        rows[j].push(Math.round(lon * 100));
      }
    }
  }
for (const row of rows) {
  row.sort((a, b) => a - b);
  if (row.length % 2) throw Error("Open ring");
}
writeFileSync("src/land.json", JSON.stringify(rows));
copyFileSync(
  require.resolve("world-atlas/LICENSE"),
  "public/world-atlas-LICENSE.txt",
);
