// Builds feed.xml (RSS) from the "moves" in data/graph.json.
import { readFileSync, writeFileSync } from "node:fs";
const site = (process.env.SITE_URL || "https://ascent-type1.vercel.app").replace(/\/$/, "");
const g = JSON.parse(readFileSync("data/graph.json", "utf8"));
const x = (s) => String(s ?? "").replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));
const nodeTitle = (id) => {
  const n = g.nodes.find((v) => v.id === id); if (!n) return "";
  const b = g.nodes.find((v) => v.id === n.parent); return (b ? b.title + " · " : "") + n.title;
};
const items = (g.moves || []).slice(0, 30).map((m) => `  <item>
   <title>${x(m.headline)}</title>
   <link>${x(m.url)}</link>
   <guid isPermaLink="false">${x(m.date + ":" + m.url)}</guid>
   <pubDate>${new Date(m.date + "T12:00:00Z").toUTCString()}</pubDate>
   <category>${x(nodeTitle(m.node))}</category>
   <description>${x(nodeTitle(m.node) + ". " + m.headline)}</description>
  </item>`).join("\n");
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
 <channel>
  <title>Ascent: what moved</title>
  <link>${site}/weekly/</link>
  <description>Research that shifted the picture on the barriers between humanity and a Type I civilization.</description>
  <language>en</language>
  <lastBuildDate>${new Date((g.updated || "2026-12-19") + "T12:00:00Z").toUTCString()}</lastBuildDate>
${items}
 </channel>
</rss>
`;
writeFileSync("feed.xml", xml);
console.log(`feed.xml: ${(g.moves || []).length} moves`);
