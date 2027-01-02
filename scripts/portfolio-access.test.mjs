// npm run test:access. No connection string, persisted database or network is required.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import submit from "../api/contact.ts";
import { readProjectColumns } from "../src/lib/api/projectColumns.ts";
import { requireRow } from "../src/lib/api/contentEvents.ts";
import { rememberDraft, restoreDraft } from "../src/components/admin/landingDrafts.ts";
import reply from "../api/reply.ts";
import { verifySupabaseAdmin } from "../api/_security.ts";

const sql = file => readFile(new URL("../supabase/" + file, import.meta.url), "utf8");
const access = await sql("migrations/20261209000000_portfolio_admin_access.sql");
const audit = await sql("migrations/20261209000100_portfolio_audit_trail.sql");
const maintenance = await sql("migrations/20261222000100_revoke_public_table_maintenance.sql");
const harden = await sql("security_hardening.sql");
const inventory = await sql("verify_access.sql");
const tables = [
  "projects", "certifications", "cert_categories", "education", "experience",
  "skills", "hard_skills", "soft_skills", "about_photos", "site_settings",
];
const admin = "00000000-0000-4000-8000-000000000001";
const member = "00000000-0000-4000-8000-000000000002";
const contact = `INSERT INTO public.messages(name,lastname,email,subject,message)
  VALUES ('Visitor','Fixture','demo@example.test','Hello','A synthetic message')`;

// Model only the columns needed for policy checks. The real Storage API is never called.
async function prepare(db) {
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE SCHEMA storage;
    CREATE TABLE public.site_settings (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
    INSERT INTO public.site_settings DEFAULT VALUES;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, raw_app_meta_data jsonb, raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    INSERT INTO auth.users VALUES
      ('${admin}', '{}', '{}'),
      ('${member}', '{}', '{"portfolio_admin":true}');
    CREATE TABLE public.messages (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text, lastname text,
      email text, subject text, message text, is_read boolean DEFAULT false, created_at timestamp DEFAULT now()
    );
    CREATE TABLE storage.objects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), bucket_id text, name text);
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    CREATE POLICY fixture_storage_read ON storage.objects FOR SELECT TO anon, authenticated USING (true);
    CREATE POLICY fixture_storage_write ON storage.objects FOR ALL TO authenticated USING (true) WITH CHECK (true);
    INSERT INTO storage.objects(bucket_id, name) VALUES ('portfolio','cover.webp');
    GRANT USAGE ON SCHEMA storage TO anon, authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON storage.objects TO anon, authenticated;
  `);
  for (const table of tables.filter(name => name !== "site_settings")) {
    await db.exec(`
      CREATE TABLE public.${table} (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text);
      INSERT INTO public.${table}(title) VALUES ('Fixture');
    `);
  }
  await db.exec(await sql("migrations/20261205_site_settings_landing_content.sql"));
  await db.exec(await sql("migrations/20261205_about_page_content.sql"));
  await db.exec(`
    GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
    CREATE POLICY "Admin read messages" ON public.messages FOR SELECT TO authenticated USING (true);
    CREATE POLICY "Admin update projects" ON public.projects FOR UPDATE TO authenticated USING (true);
  `);
}

async function asUser(db, uid, action) {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [uid]);
  await db.exec(uid ? "SET ROLE authenticated" : "SET ROLE anon");
  try {
    await action();
  } finally {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub', '', false)");
  }
}

async function blocked(query) {
  await assert.rejects(query, { code: "42501" });
}

test("portfolio access and audit on isolated PostgreSQL", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await prepare(db);
  const count = async table => (await db.query("SELECT count(*)::int AS n FROM " + table)).rows[0].n;
  const changed = async (query, expected) => {
    assert.equal((await db.query(query)).affectedRows, expected, query);
  };

  await t.test("setup stops before broad access can be granted", async () => {
    await assert.rejects(db.exec(harden), /portfolio_admin_access/);
    await db.exec("ROLLBACK");
    assert.equal((await db.query("SELECT 1 FROM pg_policies WHERE tablename='projects' AND cmd='INSERT'")).rows.length, 0);
    await assert.rejects(db.exec(access), /Assign portfolio_admin/);
    await db.exec("ROLLBACK");
  });

  await db.query("UPDATE auth.users SET raw_app_meta_data = '{\"portfolio_admin\":true}' WHERE id=$1", [admin]);
  await db.exec(access);
  await db.exec(audit);
  await db.exec(maintenance);
  await db.exec(await sql("migrations/20261214000000_projects_short_title.sql"));
  await db.exec(await sql("migrations/20261222000000_projects_gallery_images.sql"));

  await t.test("missing guard aborts the entire supplemental script", async () => {
    await db.exec('DROP POLICY "Portfolio inbox insert guard" ON public.messages');
    await assert.rejects(db.exec(harden), /messages/);
    await db.exec("ROLLBACK");
    assert.equal(await count("pg_policies WHERE policyname = 'Portfolio public read'"), 0);
    const inbox = (await db.query(inventory)).rows.find(row => row.relation === "public.messages");
    assert.equal(inbox.guard_count, 3);
  });
  await db.exec(access);
  await db.exec(audit);
  await db.exec(maintenance);
  await db.exec(maintenance);
  await t.test("supplement preserves narrower policies and supports rollback", async () => {
    await db.exec(`CREATE POLICY "Published projects only" ON public.projects
      FOR SELECT TO anon, authenticated USING (title = 'Published')`);
    const before = (await db.query(inventory)).rows;
    await db.exec(harden);
    await asUser(db, member, async () => {
      assert.equal(await count("projects"), 0);
      assert.equal(await count("certifications"), 1);
    });
    // Revert only the policies added to this fixture, leaving all existing ones intact.
    const added = tables.filter(name => !["projects", "site_settings"].includes(name));
    await db.exec(`BEGIN;
      ${added.map(name => 'DROP POLICY "Portfolio public read" ON public.' + name + ';').join("\n")}
      DROP POLICY "Portfolio contact submission" ON public.messages;
      COMMIT;`);
    assert.deepEqual((await db.query(inventory)).rows, before);
    await db.exec('DROP POLICY "Published projects only" ON public.projects');
  });
  await db.exec(harden);
  await db.exec(harden);

  await t.test("all tables are covered after repeat application", async () => {
    const result = await db.query(inventory);
    assert.equal(result.rows.length, tables.length + 3);
    for (const row of result.rows) {
      assert.equal(row.table_present, true, row.relation);
      assert.equal(row.rls_enabled, true, row.relation);
      assert.equal(row.role_bypass, false, row.relation);
      assert.equal(row.truncate_granted, false, row.relation);
      if (row.relation === "public.portfolio_audit_events") {
        assert.deepEqual(row.grants.anon.table, []);
        assert.deepEqual(row.grants.authenticated.table, ["SELECT"]);
        continue;
      }
      assert.equal(row.guard_count, row.relation === "public.messages" ? 4 : 3, row.relation);
      if (row.relation !== "storage.objects") assert.equal(row.audit_enabled, true, row.relation);
    }
    // The short-title migration updates the existing fixture as the database owner.
    const initial = await db.query("SELECT table_name, operation, actor_id FROM portfolio_audit_events");
    assert.deepEqual(initial.rows, [{ table_name: "projects", operation: "UPDATE", actor_id: null }]);
  });

  await t.test("inventory detects disabled protections, unsafe grants and omitted tables", async () => {
    await db.exec(`BEGIN;
      ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
      ALTER TABLE public.projects DISABLE TRIGGER portfolio_audit_change;
      GRANT TRUNCATE ON public.projects TO anon;
      ALTER ROLE authenticated BYPASSRLS;
      ALTER TABLE public.certifications RENAME TO hidden_fixture;
    `);
    try {
      const { rows } = await db.query(inventory);
      const projects = rows.find(row => row.relation === "public.projects");
      assert.equal(projects.rls_enabled, false);
      assert.equal(projects.audit_enabled, false);
      assert.equal(projects.truncate_granted, true);
      assert.equal(projects.role_bypass, true);
      assert.equal(rows.find(row => row.relation === "public.certifications").table_present, false);
    } finally {
      await db.exec("ROLLBACK");
    }
  });

  async function checkRestricted(uid) {
    await asUser(db, uid, async () => {
      assert.equal((await db.query("SELECT public.is_portfolio_admin() AS ok")).rows[0].ok, false);
      for (const table of tables) {
        assert.equal(await count(table), 1, table);
        await blocked(db.query("INSERT INTO " + table + " DEFAULT VALUES"));
        const field = table === "site_settings" ? "full_name" : "title";
        await changed("UPDATE " + table + " SET " + field + "='Changed'", 0);
        await changed("DELETE FROM " + table, 0);
      }
      await changed(contact, 1);
      await blocked(db.query(contact.replace("A synthetic message", "short")));
      await blocked(db.query(contact.replace("demo@example.test", "invalid")));
      await blocked(db.query(contact.replace("message)", "message,is_read)").replace("message')", "message',true)")));
      assert.equal(await count("messages"), 0);
      await changed("UPDATE messages SET is_read=true", 0);
      await changed("DELETE FROM messages", 0);
      if (uid) assert.equal(await count("portfolio_audit_events"), 0);
      else await blocked(db.query("SELECT id FROM portfolio_audit_events"));
      const assets = "storage.objects WHERE bucket_id='portfolio'";
      assert.equal(await count(assets), 1);
      await blocked(db.query("INSERT INTO storage.objects(bucket_id,name) VALUES ('portfolio','sample.webp')"));
      await changed("UPDATE storage.objects SET name='new' WHERE bucket_id='portfolio'", 0);
      await changed("DELETE FROM " + assets, 0);
    });
  }

  await t.test("anonymous can read published content and submit valid contact only", () => checkRestricted(""));
  await t.test("ordinary account has no CMS rights, including with profile metadata", () => checkRestricted(member));

  await t.test("other buckets keep their existing permissions", async () => {
    await asUser(db, member, async () => {
      await changed("INSERT INTO storage.objects(bucket_id,name) VALUES ('other','other.webp')", 1);
      await blocked(db.query("UPDATE storage.objects SET bucket_id='portfolio' WHERE bucket_id='other'"));
    });
  });

  await t.test("admin CRUD, inbox, Storage and exact audit attribution", async () => {
    await asUser(db, admin, async () => {
      assert.equal(await count("messages"), 2);
      assert.equal(await count("portfolio_audit_events"), 1);
      for (const table of tables) {
        const { rows: [item] } = await db.query("INSERT INTO " + table + " DEFAULT VALUES RETURNING id");
        const field = table === "site_settings" ? "full_name" : "title";
        await changed(`UPDATE ${table} SET ${field}='Changed' WHERE id='${item.id}' RETURNING id`, 1);
        await changed(`DELETE FROM ${table} WHERE id='${item.id}' RETURNING id`, 1);
        const events = await db.query(`SELECT operation, actor_id, row_id FROM portfolio_audit_events
          WHERE table_name=$1 AND actor_id IS NOT NULL ORDER BY id`, [table]);
        assert.deepEqual(events.rows, ["INSERT", "UPDATE", "DELETE"].map(operation =>
          ({ operation, actor_id: admin, row_id: item.id })), table);
      }
      const { rows: [message] } = await db.query("SELECT id FROM messages LIMIT 1");
      await changed(`UPDATE messages SET is_read=true WHERE id='${message.id}'`, 1);
      await changed(`DELETE FROM messages WHERE id='${message.id}'`, 1);
      const inbox = await db.query(`SELECT operation, actor_id, row_id FROM portfolio_audit_events
        WHERE table_name='messages' ORDER BY id`);
      assert.deepEqual(inbox.rows, ["UPDATE", "DELETE"].map(operation =>
        ({ operation, actor_id: admin, row_id: message.id })));
      await changed("INSERT INTO storage.objects(bucket_id,name) VALUES ('portfolio','new.webp')", 1);
      await changed("UPDATE storage.objects SET name='updated.webp' WHERE name='new.webp'", 1);
      await changed("DELETE FROM storage.objects WHERE name='updated.webp'", 1);
      await blocked(db.query("DELETE FROM portfolio_audit_events"));
      await blocked(db.query("UPDATE portfolio_audit_events SET operation='DELETE'"));
      await blocked(db.query("INSERT INTO portfolio_audit_events(table_name,operation) VALUES ('projects','INSERT')"));
    });
  });

  await t.test("revocation takes effect for the same account without a new claim", async () => {
    await db.query("UPDATE auth.users SET raw_app_meta_data='{}' WHERE id=$1", [admin]);
    await checkRestricted(admin);
    assert.equal(await count("portfolio_audit_events WHERE actor_id IS NOT NULL"), 32);
    assert.equal(await count("portfolio_audit_events"), 33);
  });
});

test("reply requires a verified server role and observes revocation without sending mail", async t => {
  const keys = ["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"];
  const prior = keys.map(key => process.env[key]);
  t.after(() => keys.forEach((key, i) => {
    if (prior[i] === undefined) delete process.env[key];
    else process.env[key] = prior[i];
  }));
  process.env.VITE_SUPABASE_URL = "https://fixture.invalid";
  process.env.VITE_SUPABASE_ANON_KEY = "local-fixture";
  const user = { id: member, user_metadata: { portfolio_admin: true }, app_metadata: {} };
  const auth = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(String(url), "https://fixture.invalid/auth/v1/user");
    assert.equal(new Headers(options.headers).get("authorization"), "Bearer fixture");
    return Response.json(user);
  });
  const req = { method: "POST", headers: { authorization: "Bearer fixture" }, body: {} };
  const response = { setHeader() {}, status(code) { return { json: () => code }; } };
  assert.equal(await reply({ ...req, headers: {} }, response), 401);
  assert.equal(auth.mock.callCount(), 0);
  assert.equal(await reply(req, response), 401);
  user.app_metadata.portfolio_admin = true;
  assert.equal((await verifySupabaseAdmin(req))?.id, member);
  // An empty payload must be rejected at validation, before the email provider.
  assert.equal(await reply(req, response), 400);
  user.app_metadata.portfolio_admin = false;
  assert.equal(await reply(req, response), 401);
  assert.equal(auth.mock.callCount(), 4);
});

test("phase 2 • legacy upgrade, two publishers, direct submissions and retries", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await prepare(db);
  await db.query(`UPDATE auth.users SET raw_app_meta_data='{"portfolio_admin":true}' WHERE id=$1`, [admin]);
  for (const script of [access, audit, maintenance, harden]) await db.exec(script);
  const upgrade = await sql("migrations/20261222224723_portfolio_contact_and_project_revision.sql");
  await db.exec(upgrade);
  await db.exec(upgrade);
  const verification = await db.query(await sql("verify_phase2.sql"));
  assert.equal(verification.rows.length, 2);
  for (const row of verification.rows) {
    assert.ok(row.rls && row.trigger_ok && row.permissions_ok && row.schema_ok, row.target);
  }
  await asUser(db, admin, async () => {
    const publish = title => db.query("UPDATE projects SET title=$1 WHERE revision=1 RETURNING revision", [title]);
    assert.deepEqual((await publish("Latest")).rows, [{ revision: 2 }]);
    assert.deepEqual((await publish("Stale")).rows, []);
    assert.deepEqual((await db.query("SELECT title FROM projects")).rows, [{title: "Latest"}]);
  });
  const id = "55a69341-c292-4f51-a28b-7b8c7ebc806a";
  const send = contact.replace("messages(name", "messages(id,name").replace("VALUES (", "VALUES ('" + id + "',");
  await asUser(db, "", async () => {
    assert.equal((await db.query(send)).affectedRows, 1);
    assert.equal((await db.query(send)).affectedRows, 0);
    await assert.rejects(db.query(send.replace("Visitor", "Other")), {code: "PT409"});
    await blocked(db.query(contact.replace("'Hello'", "null")));
    await blocked(db.query(contact.replace("'A synthetic message'", "repeat('x',1001)")));
    assert.equal((await db.query("SELECT * FROM messages")).rows.length, 0);
    assert.equal((await db.query("UPDATE projects SET title='Denied'")).affectedRows, 0);
    await db.query(contact);
    await db.query(contact.replace("demo@", "DEMO@"));
    await assert.rejects(db.query(contact), {code: "PT429"});
    assert.equal((await db.query(send)).affectedRows, 0);
  });
  const count = async () => (await db.query("SELECT count(*)::int AS n FROM messages")).rows[0].n;
  assert.equal(await count(), 3);
  // The audit trail deliberately excludes incoming mail and records admin edits only.
  assert.equal((await db.query("SELECT * FROM portfolio_audit_events WHERE table_name='messages'")).rows.length, 0);
  await asUser(db, member, async () => {
    for (let i = 0; i < 27; i++) await db.query(contact.replace("demo@", i + "@"));
    await assert.rejects(db.query(contact.replace("demo@", "extra@")), {code: "PT429"});
  });
  assert.equal(await count(), 30);
  await db.exec("UPDATE messages SET created_at=now()-interval '11 minutes'");
  await asUser(db, "", () => db.query(contact));
  assert.equal(await count(), 31);
});

test("phase 2 • legacy schema retries only missing optional columns for list and detail", async () => {
  for (const code of ["42703", "PGRST204"]) {
    const columns = await readProjectColumns(async names => {
      for (const field of ["revision", "short_title_id", "gallery_images", "short_title"]) {
        if (names.split(",").includes(field)) throw { code, message: "column projects." + field + " missing" };
      }
      return names;
    });
    assert.ok(columns.includes("detailed_content"));
    assert.doesNotMatch(columns, /revision|gallery_images|short_title/);
    await assert.rejects(readProjectColumns(async () => { throw {code, message: "missing title"}; }), {code});
  }
});

test("phase 2 • keep draft fields across menus and preserve conflicts on the same section", () => {
  const drafts = new Map();
  const base = {
    updated_at: "v1", email: "admin@example.test", whatsapp_number: "",
    landing_content: { contact: { title: "Contact" }, footer: { title: "Footer" } },
  };
  const changed = { ...base, email: "edited@example.test" };
  const latest = { ...base, updated_at: "v2", landing_content: { ...base.landing_content, footer: { title: "New footer" } } };
  rememberDraft(drafts, "contact", base, changed);
  rememberDraft(drafts, "footer", base, latest);
  const restored = restoreDraft("contact", drafts.get("contact"), latest);
  assert.equal(restored.base.updated_at, "v2");
  assert.equal(restored.value.email, changed.email);
  assert.equal(restored.value.landing_content.footer.title, "New footer");
  const conflict = restoreDraft("contact", drafts.get("contact"), { ...latest, email: "elsewhere@example.test" });
  assert.equal(conflict.base.updated_at, "v1");
  assert.equal(conflict.value.email, changed.email);
  rememberDraft(drafts, "contact", base, base);
  assert.deepEqual([...drafts.keys()], ["footer"]);
});

test("phase 2 • only a single matching row confirms a change", () => {
  const row = { id: "id" };
  for (const invalid of [null, [], [row, row], [{ id: "wrong" }]]) assert.throws(() => requireRow(invalid, "id"));
  assert.equal(requireRow([row], "id"), row);
});

test("phase 2 • inbox API uses one anonymous insert and never sends email", async t => {
  const prior = process.env;
  process.env = { ...prior, VITE_SUPABASE_URL: "https://fixture.invalid", VITE_SUPABASE_ANON_KEY: "fixture" };
  t.after(() => { process.env = prior; });
  const body = { requestId: member, name: " First ", lastname: "Last", email: "TEST@example.test", subject: "Test", message: "Text for the fixture" };
  const req = { method: "POST", headers: {origin: "http://localhost:5173"}, body };
  const headers = {};
  const res = { setHeader(k,v) { headers[k] = v; }, status(status) { return { json: result => ({status, result}) }; } };
  let code;
  const mock = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(String(url), "https://fixture.invalid/rest/v1/messages");
    assert.equal(options.method, "POST");
    assert.deepEqual(JSON.parse(options.body), {id: member, name: "First", lastname: "Last", email: "test@example.test", subject: "Test", message: body.message});
    return code ? Response.json({code}, {status: 400}) : new Response(null, {status: 201});
  });
  for (const invalid of [{website:"bot"}, {lastname:""}, {subject:"ab"}, {message:"x".repeat(1001)}, {requestId:"fake"}])
    assert.equal((await submit({...req, body: {...body,...invalid}}, res)).status, 400);
  assert.equal(mock.mock.callCount(), 0);
  assert.deepEqual(await submit(req,res), {status:200,result:{id:member}});
  for (const [err,status] of [["PT429",429],["PT409",409],["42501",503]]) {
    code = err;
    assert.equal((await submit(req,res)).status, status);
  }
  assert.equal(headers["Retry-After"], "600");
  assert.equal(mock.mock.callCount(), 4);
});

test("admin RPCs keep list changes atomic and include old inbox messages", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await prepare(db);
  await db.query(`UPDATE auth.users SET raw_app_meta_data = '{"portfolio_admin":true}' WHERE id=$1`, [admin]);
  await db.exec(access);
  await db.exec(audit);
  await db.exec(maintenance);
  await db.exec(harden);
  await db.exec(`ALTER TABLE public.experience ADD COLUMN type text, ADD COLUMN "order" integer;
    INSERT INTO public.experience(type,"order") VALUES ('work',1),('work',NULL),('org',1),('org',2);`);
  await db.exec(await sql("migrations/20261230000000_portfolio_experience_order.sql"));
  const reorderExperience = (type, rows) => db.query(
    "SELECT public.portfolio_reorder_experience($1,$2) AS n", [type, JSON.stringify(rows)]);
  const experienceList = async type => (await db.query(
    'SELECT id, "order" AS previous FROM public.experience WHERE type=$1 ORDER BY "order" NULLS LAST', [type])).rows;
  const lists = ["projects", "certifications", "cert_categories"];
  for (const table of lists) {
    await db.exec(`ALTER TABLE public.${table} ADD COLUMN "order" integer;
      INSERT INTO public.${table} ("order") VALUES (1),(2);`);
  }
  await db.exec(`INSERT INTO public.messages (subject, message, created_at, is_read)
    SELECT CASE WHEN i=1 THEN 'Lama 100%_A' ELSE '1000' END, 'fixture', now()+i*interval '1 minute', i>1
    FROM generate_series(1,201) i;`);
  await db.exec(await sql("migrations/20261228014242_portfolio_admin_order_and_inbox.sql"));
  const verification = await db.query(await sql("verify_phase3.sql"));
  assert.equal(verification.rows.length, 2);
  assert.ok(verification.rows.every(row => row.installed && row.invoker && row.has_admin_check &&
    row.authenticated_execute && !row.anon_execute));
  const sort = (table, rows) => db.query("SELECT public.portfolio_reorder($1,$2) AS n", [table,JSON.stringify(rows)]);
  const search = (term, status, offset = 0) => db.query(`SELECT subject FROM public.portfolio_search_inbox($1,$2)
    ORDER BY created_at DESC,id DESC LIMIT 10 OFFSET $3`, [term,status,offset]);
  for (const user of ["", member]) {
    await asUser(db, user, async () => {
      await blocked(search("", "all"));
      await blocked(sort("projects", []));
      await blocked(reorderExperience("work", []));
    });
  }
  await asUser(db, admin, async () => {
    assert.deepEqual((await search("", "all", 200)).rows, [{subject:"Lama 100%_A"}]);
    assert.equal((await search("100%_a", "unread")).rows.length, 1);
    assert.equal((await search("lama", "read")).rows.length, 0);
    await assert.rejects(sort("messages", []), {code:"22023"});
    const work = await experienceList("work");
    const org = await experienceList("org");
    await assert.rejects(reorderExperience("other", work), {code:"22023"});
    await assert.rejects(reorderExperience("work", [{id:work[1].id},work[0]]), {code:"22023"});
    for (const invalid of [[work[1]], [work[1],work[1]], [work[1],org[0]], [work[1],{...work[0],previous:99}]]) {
      await assert.rejects(reorderExperience("work", invalid), {code:"PT409"});
      assert.deepEqual(await experienceList("work"), work);
      assert.deepEqual(await experienceList("org"), org);
    }
    const reversed = [...work].reverse();
    assert.equal((await reorderExperience("work", reversed)).rows[0].n, 2);
    await assert.rejects(reorderExperience("work", work), {code:"PT409"});
    assert.deepEqual(await experienceList("work"), reversed.map((item,i) => ({...item, previous:i+1})));
    assert.deepEqual(await experienceList("org"), org);
    assert.equal((await reorderExperience("org", [...org].reverse())).rows[0].n, 2);
    for (const table of lists) {
      const snapshot = async () => (await db.query(`SELECT id, "order" AS previous FROM public.${table} ORDER BY "order" NULLS LAST`)).rows;
      const original = await snapshot();
      const next = [...original].reverse();
      await assert.rejects(sort(table,[next[0],next[1],{...next[2],previous:99}]), {code:"PT409"});
      await assert.rejects(sort(table,[next[0],next[1],next[1]]), {code:"PT409"});
      await assert.rejects(sort(table,next.slice(1)), {code:"PT409"});
      assert.deepEqual(await snapshot(),original);
      assert.equal((await sort(table,next)).rows[0].n,3);
      assert.deepEqual(await snapshot(),next.map((row,i)=>({...row,previous:i+1})));
      await assert.rejects(sort(table,original), {code:"PT409"});
    }
  });

  await t.test("reordering rolls back when the second row fails after the first write", async () => {
    // This database is private to this test and discarded on close.
    await db.exec(`
      CREATE FUNCTION public.qa_fail_second_write() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF current_setting('qa.first_written', true) = 'yes' THEN
          RAISE EXCEPTION 'QA second write failed';
        END IF;
        PERFORM set_config('qa.first_written', 'yes', true);
        RETURN NEW;
      END;
      $$;
      CREATE TRIGGER qa_order_failure AFTER UPDATE OF "order" ON public.experience
        FOR EACH ROW EXECUTE FUNCTION public.qa_fail_second_write();
    `);
    await asUser(db, admin, async () => {
      const before = await experienceList("work");
      await assert.rejects(reorderExperience("work", [...before].reverse()), /QA second write failed/);
      assert.deepEqual(await experienceList("work"), before);
    });
  });
});
