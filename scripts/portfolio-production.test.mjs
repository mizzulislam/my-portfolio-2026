// Local fixtures only. Run with node --import tsx --test scripts/portfolio-production.test.mjs
import { readFile, mkdir, writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import share from "../api/share.ts";
import reply from "../api/reply.ts";

const id = "00000000-0000-4000-8000-000000000001";
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const response = () => ({
  headers: {}, setHeader(k,v){this.headers[k]=v}, status(code){this.code=code;return this},
  send(html){this.body=html}, json(obj){this.body=obj}, end(){},
});

function mock(t, fetch) {
  t.mock.method(globalThis, "fetch", fetch);
  for (const [key,value] of Object.entries({
    VITE_SUPABASE_URL:"http://127.0.0.1:54321", VITE_SUPABASE_ANON_KEY:"mock", RESEND_API_KEY:"mock",
  })) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key]=previous; });
  }
}

test("HTML includes route metadata before hydration, with escaping and uncached failure states", async t => {
  const dir = await mkdtemp(join(tmpdir(),"portfolio-share-"));
  const cwd = process.cwd();
  const shell = await readFile(new URL("../index.html", import.meta.url),"utf8");
  await mkdir(join(dir,"dist"));
  await writeFile(join(dir,"dist/index.html"),shell);
  process.chdir(dir);
  t.after(()=>process.chdir(cwd));
  let rows = [{id, title:"Project",title_id:'Judul "$&" <script>', image_url:"/asset.jpg",category_id:id}];
  mock(t, async () => rows ? json(rows) : json({},403));
  const render = async route => {
    const res = response();
    await share({headers:{},query:{route}},res);
    return res;
  };
  for (const route of ["project/"+id,"certifications/"+id]) {
    const {body,code} = await render(route);
    assert.equal(code,200);
    assert.ok(body.includes('rel="canonical" href="https://mizzulislam.site/'+route+'"'));
    assert.match(body,/og:title" content="Judul &quot;\$&amp;&quot; &lt;script&gt;/);
    assert.ok(body.includes('twitter:image" content="https://mizzulislam.site/asset.jpg"'));
    assert.ok(body.includes('id="root"'));
    assert.doesNotMatch(body,/application\/ld\+json/);
  }
  assert.match((await render("about-me")).body,/<title>Tentang /);
  rows = [];
  assert.equal((await render("project/"+id)).code,404);
  rows = null;
  const error = await render("project/"+id);
  assert.equal(error.code,503);
  assert.match(error.body,/noindex, nofollow/);
  assert.equal(error.headers["Cache-Control"],"no-store");
});

test("manual reply records provider acceptance only with a receipt, without logging message contents", async t => {
  let receipt = {id:"fixture-receipt"};
  const logs=[];
  t.mock.method(console,"info",(...args)=>logs.push(args));
  t.mock.method(console,"error",(...args)=>logs.push(args));
  mock(t, async input => {
    const url = new URL(input.url || input);
    if (url.pathname === "/auth/v1/user") return json({id,app_metadata:{portfolio_admin:true}});
    assert.equal(url.hostname,"api.resend.com");
    return json(receipt);
  });
  const request = {method:"POST",headers:{authorization:"Bearer fixture"},body:{
    to:"recipient@example.test",subject:"Subject",replyText:"Private reply",
  }};
  const accepted = response();
  await reply(request,accepted);
  assert.equal(accepted.code,200);
  assert.equal(accepted.body.status,"accepted");
  assert.equal(accepted.body.data.id,receipt.id);
  receipt = {};
  const denied = response();
  await reply(request,denied);
  assert.equal(denied.code,502);
  assert.match(JSON.stringify(logs),/fixture-receipt/);
  assert.doesNotMatch(JSON.stringify(logs),/recipient@example|Private reply/);
});
