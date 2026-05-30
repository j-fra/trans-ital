import { readFile, writeFile, mkdir } from "node:fs/promises";

const sources = [
  { file: "data/source/ev5-full.gpx", route: "EuroVelo 5", from: 49, to: 65 },
  { file: "data/source/ev7-full.gpx", route: "EuroVelo 7", from: 117, to: 138 },
];

const trkPattern = /<trk>\s*<name>([\s\S]*?)<\/name>[\s\S]*?<\/trk>/g;
const pointPattern = /<trkpt lat="([^"]+)" lon="([^"]+)">\s*<ele>([^<]+)<\/ele>\s*<\/trkpt>/g;

function decodeXml(text) {
  return text
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("â€“", "-")
    .replaceAll("Ã¥", "å")
    .replaceAll("Ã¶", "ö")
    .replaceAll("Ã¼", "ü")
    .replaceAll("Ã©", "é")
    .replaceAll("Ã¨", "è")
    .replaceAll("Ã´", "ô");
}

function extractStageNumber(name) {
  const match = name.match(/^(\d+):/);
  return match ? Number(match[1]) : null;
}

function haversine(a, b) {
  const r = 6371000;
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function stageMetrics(points) {
  let meters = 0;
  let ascent = 0;
  for (let index = 1; index < points.length; index += 1) {
    meters += haversine(points[index - 1], points[index]);
    const climb = points[index].ele - points[index - 1].ele;
    if (climb > 0) ascent += climb;
  }
  return {
    km: Number((meters / 1000).toFixed(1)),
    hm: Math.round(ascent),
  };
}

function stageSlug(route, stageNumber) {
  return `${route.toLowerCase().replace(/\s+/g, "")}-${stageNumber}`;
}

await mkdir("public/routes", { recursive: true });
await mkdir("src/data", { recursive: true });

const stages = [];
const mergedSegments = [];

for (const source of sources) {
  const gpx = await readFile(source.file, "utf8");
  for (const match of gpx.matchAll(trkPattern)) {
    const name = decodeXml(match[1].trim());
    const number = extractStageNumber(name);
    if (!number || number < source.from || number > source.to) continue;

    const points = [...match[0].matchAll(pointPattern)].map((point) => ({
      lat: Number(point[1]),
      lon: Number(point[2]),
      ele: Number(point[3]),
    }));

    stages.push({
      id: stageSlug(source.route, number),
      route: source.route,
      sourceStage: number,
      name,
      pointCount: points.length,
      ...stageMetrics(points),
    });
    mergedSegments.push(points);
  }
}

const totals = stages.reduce(
  (sum, stage) => ({
    km: Number((sum.km + stage.km).toFixed(1)),
    hm: sum.hm + stage.hm,
    points: sum.points + stage.pointCount,
  }),
  { km: 0, hm: 0, points: 0 },
);
const gpxSegments = mergedSegments
  .map((segment) => {
    const points = segment
      .map(
        (point) =>
          `      <trkpt lat="${point.lat}" lon="${point.lon}">\n        <ele>${point.ele}</ele>\n      </trkpt>`,
      )
      .join("\n");
    return `    <trkseg>\n${points}\n    </trkseg>`;
  })
  .join("\n");

const mergedGpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx creator="trans-ital route merge" version="1.1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns="http://www.topografix.com/GPX/1/1"
  xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata>
    <name>Trans Italia: EV5 bis Rom, EV7 ab Rom</name>
    <desc>Abgeleitet aus offiziellen EuroVelo-GPX-Tracks, ODbL. EV5 Stages 49-65 und EV7 Stages 117-138.</desc>
  </metadata>
  <trk>
    <name>Trans Italia</name>
    <desc>Eine zusammengeführte Route für die Planung.</desc>
${gpxSegments}
  </trk>
</gpx>
`;

const metadata = {
  title: "Trans Italia",
  subtitle: "EV5 bis Rom, danach EV7 Richtung Süden",
  generatedAt: new Date().toISOString(),
  sources: sources.map(({ file, route, from, to }) => ({ file, route, from, to })),
  totals: {
    km: totals.km,
    hm: totals.hm,
    points: totals.points,
    stages: stages.length,
    segments: mergedSegments.length,
  },
  stages,
  regions: [
    "Trentino-Südtirol",
    "Venetien",
    "Lombardei",
    "Emilia-Romagna",
    "Toskana",
    "Umbrien",
    "Latium",
    "Kampanien",
    "Basilikata",
    "Apulien",
  ],
  highlights: [
    { name: "Bolzano / Bozen", type: "Stadt", note: "Alpenstadt und Einstieg in den italienischen Abschnitt." },
    { name: "Lucca", type: "Stadt", note: "Historisches Zentrum am nördlichen EV5-Abschnitt." },
    { name: "Siena", type: "Stadt", note: "Toskana-Klassiker auf dem Weg nach Rom." },
    { name: "Rom", type: "Etappenknoten", note: "Wechsel von EV5 auf EV7." },
    { name: "Neapel / Kampanien", type: "Region", note: "Südlicher EV7-Korridor Richtung Kalabrien." },
    { name: "Reggio Calabria", type: "Zielraum", note: "Südliches Ende der ersten EV7-Planungsversion." },
  ],
};

await writeFile("public/routes/trans-italia.gpx", mergedGpx, "utf8");
await writeFile("src/data/route-meta.json", `${JSON.stringify(metadata, null, 2)}\n`, "utf8");

console.log(`Wrote ${totals.points} points across ${stages.length} stages.`);
