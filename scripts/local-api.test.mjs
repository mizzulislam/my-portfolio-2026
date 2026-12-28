// Run with node --test scripts/local-api.test.mjs. Only use loopback and an isolated API process.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer as createHttpServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("Vite routes local JSON, XML and SPA requests without SMTP or hosted Supabase", async t => {
  const loopback = "127.0.0.1";
  let unavailable = false;
  const db = createHttpServer((req, res) => {
    if (unavailable) { res.writeHead(403); res.end(); return; }
    const url = new URL(req.url, "http://localhost");
    const project = url.pathname.endsWith("/projects");
    const start = Number(url.searchParams.get("offset"));
    const total = project ? 101 : 1;
    const data = Array.from({length: Math.min(total-start, 100)}, (_,i) =>
      ({id: project ? "fixture-project-" + (i+start+1) : url.pathname.endsWith("/cert_categories") ? "category" : "fixture-certificate", category_id: "category"}));
    res.writeHead(200, { "Content-Type": "application/json", "Content-Range": `${start}-${start+data.length-1}/${total}` });
    res.end(JSON.stringify(data));
  });
  db.listen(0, loopback);
  await once(db, "listening");
  t.after(() => db.close());
  const base = "http://" + loopback + ":";
  const probe = createHttpServer();
  probe.listen(0, loopback);
  await once(probe, "listening");
  const port = String(probe.address().port);
  probe.close();
  await once(probe, "close");
  const child = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
    windowsHide: true,
    env: {
      ...process.env, PORT: port, NODE_ENV: "test", DOTENV_CONFIG_PATH: ".env.test-disabled",
      VITE_SUPABASE_URL: base + db.address().port, VITE_SUPABASE_ANON_KEY: "local-fixture",
    },
  });
  t.after(() => child.kill());
  const previous = process.env.PORT;
  process.env.PORT = port;
  t.after(() => { if (previous === undefined) delete process.env.PORT; else process.env.PORT = previous; });
  const vite = await createServer({ server: { host: loopback, port: 0, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  t.after(() => vite.close());
  await vite.listen();
  const origin = base + vite.httpServer.address().port;
  for (let attempt = 0; attempt < 80; attempt++) {
    try { await fetch(base + port + "/api/missing"); break; }
    catch { await wait(100); }
  }
  for (const [route, expected] of [["reply", 401], ["contact", 400], ["missing", 404]]) {
    const response = await fetch(origin + "/api/" + route, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    assert.equal(response.status, expected, route);
    assert.match(response.headers.get("content-type"), /json/);
    assert.ok(await response.json());
  }
  for (const route of ["/sitemap.xml", "/api/sitemap"]) {
    const sitemap = await fetch(origin + route);
    assert.match(sitemap.headers.get("content-type"), /xml/);
    const xml = await sitemap.text();
    assert.match(xml, /project\/fixture-project-101/);
    assert.match(xml, /certifications\/fixture-certificate/);
    assert.doesNotMatch(xml, /lastmod/);
  }
  unavailable = true;
  const failed = await fetch(origin + "/sitemap.xml");
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get("cache-control"), "no-store");
  const deep = await fetch(origin + "/admin/projects/edit-detail/fixture", { headers: { Accept: "text/html" } });
  assert.match(await deep.text(), /id="root"/);
});
