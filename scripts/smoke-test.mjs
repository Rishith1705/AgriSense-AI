#!/usr/bin/env node
/**
 * Smoke-tests a running AgriSense AI instance (local or deployed).
 * Usage: node scripts/smoke-test.mjs [baseUrl]   (default http://localhost:3000)
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const nashik = { id: "nashik", name: "Nashik", state: "Maharashtra", latitude: 19.9975, longitude: 73.7898 };
const azadpur = { id: "azadpur", name: "Azadpur", state: "NCT of Delhi", latitude: 28.7106, longitude: 77.1767 };

const pages = ["/", "/dashboard", "/market-intelligence", "/ai-insights", "/crop-risk", "/logistics", "/risk-analytics", "/reports", "/settings", "/login"];
const apis = [
  ["GET", "/api/health"],
  ["GET", "/api/status"],
  ["GET", "/api/market/prices?commodity=Onion"],
  ["GET", "/api/market/history?commodity=Onion&days=30"],
  ["GET", "/api/market/summary?commodities=Onion,Wheat"],
  ["GET", `/api/weather?lat=${nashik.latitude}&lon=${nashik.longitude}`],
  ["GET", "/api/geocode?q=Nashik"],
  ["POST", "/api/ai/insights", { commodity: "Onion", days: 90 }],
  ["POST", "/api/risk/crop", { cropId: "onion", location: nashik }],
  ["POST", "/api/risk/combined", { commodity: "Onion", cropId: "onion", location: nashik }],
  ["POST", "/api/logistics", { source: nashik, destination: azadpur, commodity: "Onion", quantityQuintals: 50, vehicleId: "medium", destinationPrice: 2000, localPrice: 1800 }],
  ["GET", "/api/reports/csv?type=prices&commodity=Onion"],
];

let failed = 0;
async function check(label, fn) {
  const t = Date.now();
  try {
    const detail = await fn();
    console.log(`  ok   ${label.padEnd(58)} ${String(Date.now() - t).padStart(5)} ms ${detail ?? ""}`);
  } catch (err) {
    failed++;
    console.log(`  FAIL ${label.padEnd(58)} ${err.message}`);
  }
}

console.log(`\nSmoke testing ${base}\n\nPages`);
for (const p of pages) {
  await check(`GET ${p}`, async () => {
    const res = await fetch(base + p);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    if (!html.includes("AgriSense")) throw new Error("brand missing from HTML");
  });
}

console.log("\nAPI");
for (const [method, path, body] of apis) {
  await check(`${method} ${path.split("?")[0]}`, async () => {
    const res = await fetch(base + path, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`);
    if (path.includes("/csv")) return `(${(await res.text()).split("\n").length} lines)`;
    const data = await res.json();
    const source = data.source ?? data.priceSource ?? data.weather?.source ?? data.sources?.prices ?? data.distanceSource ?? data.engine ?? data.mode;
    return source ? `[${source}]` : "";
  });
}

console.log(failed ? `\n${failed} check(s) failed\n` : "\nAll checks passed\n");
process.exit(failed ? 1 : 0);
