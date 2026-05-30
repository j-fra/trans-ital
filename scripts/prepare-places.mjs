import { readFile, writeFile, mkdir } from "node:fs/promises";

const source = "data/source/geonames-IT/IT.txt";
const target = "public/data/italy-places.json";
const allowedFeatureCodes = new Set([
  "PPL",
  "PPLA",
  "PPLA2",
  "PPLA3",
  "PPLA4",
  "PPLC",
  "PPLF",
  "PPLG",
  "PPLL",
  "PPLR",
  "PPLS",
]);

const rows = (await readFile(source, "utf8")).split(/\r?\n/).filter(Boolean);
const places = rows
  .map((row) => {
    const cols = row.split("\t");
    return {
      id: Number(cols[0]),
      name: cols[1],
      asciiName: cols[2],
      lat: Number(cols[4]),
      lon: Number(cols[5]),
      featureClass: cols[6],
      featureCode: cols[7],
      admin1: cols[10],
      population: Number(cols[14] || 0),
      elevation: cols[15] ? Number(cols[15]) : null,
    };
  })
  .filter((place) => (
    place.featureClass === "P" &&
    allowedFeatureCodes.has(place.featureCode) &&
    Number.isFinite(place.lat) &&
    Number.isFinite(place.lon)
  ))
  .sort((a, b) => b.population - a.population || a.name.localeCompare(b.name));

await mkdir("public/data", { recursive: true });
await writeFile(target, `${JSON.stringify({
  source: "GeoNames IT.zip",
  generatedAt: new Date().toISOString(),
  count: places.length,
  places,
}, null, 2)}\n`, "utf8");

console.log(`Wrote ${places.length} places to ${target}`);
