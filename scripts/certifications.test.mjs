// Run with node --import tsx --test scripts/certifications.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { translations } from "../src/constants.tsx";
import { normalizeLandingContent } from "../src/types/siteSettings.ts";
import { nextTrailStep, trailFrames } from "../src/features/certifications/trail.ts";
import { CERTIFICATE_TRAIL } from "../src/lib/motion-tokens.ts";
import { categoryLabel, certificateSummary, featuredItems, trailItems, credentialUrl, localizeCollection } from "../src/features/certifications/collection.ts";

test("only absolute HTTPS credential links without embedded credentials are published", () => {
  for (const input of ["", undefined, "#", "http://example.org", "//example.org", "javascript:alert(1)", "https://user:secret@example.org"]) {
    assert.equal(credentialUrl(input), "");
  }
  assert.equal(credentialUrl("  https://example.org/check/123  "), "https://example.org/check/123");
});

test("a successful empty response stays empty, only failures use the local archive", () => {
  const local = translations.id.certsCategories;
  const empty = localizeCollection({ categories: [], certificates: [] }, local, "id");
  assert.deepEqual(empty, { categories: [], items: [] });
  const ids = lang => localizeCollection(null, translations[lang].certsCategories, lang).items.map(item => item.id);
  assert.ok(ids("id").length > 0);
  assert.deepEqual(ids("id"), ids("en"));
  assert.equal(new Set(ids("id")).size, ids("id").length);
});

test("category views keep global order and use the same localized records", () => {
  const categories = [{ id: "a", name: "Training", name_id: "Pelatihan" }, { id: "b", name: "Skills" }];
  const certificates = ["b", "a", "b", "missing"].map((category_id, i) => ({
    id: String(i), category_id, title: "English", title_id: i ? "Indonesia" : "  ",
    issue_year: "2020", issue_month: "", expiry_year: "2022", expiry_month: "Jan", credential_id: "0003",
  }));
  const { categories: groups, items } = localizeCollection({ categories, certificates }, [], "id");
  assert.deepEqual(items.map(c => c.id), ["0", "1", "2"]);
  assert.deepEqual(groups.map(c => c.name), ["Pelatihan", "Skills"]);
  assert.equal(groups[1].items[1], items[2]);
  assert.equal(items[0].title, "English");
  assert.equal(items[1].title, "Indonesia");
  assert.equal(items[1].credentialId, "0003");
  assert.equal(items[1].issued, "2020");
  assert.equal(items[1].expired, true);
});

test("existing CMS settings gain editable defaults without restoring deliberately removed content", () => {
  const legacy = { heading: { id: "Lisensi" }, cta: { en: "My archive" } };
  const migrated = normalizeLandingContent({ certifications_overview: legacy }).certifications_overview;
  assert.equal(migrated.heading.id, "Lisensi");
  assert.equal(migrated.cta.en, "My archive");
  assert.equal(migrated.trailIds, null);
  assert.equal(migrated.featuredIds, null);
  assert.equal(certificateSummary(migrated.summary.id, 36, 4, "id"), "36 sertifikat dalam 4 kategori");
  assert.equal(certificateSummary(migrated.summary.en, 1, 1, "en"), "1 certificate in 1 category");
  const cleared = { ...migrated, heading: { id: "", en: "" }, summary: { id: "", en: "" }, trailIds: [], featuredIds: [] };
  assert.deepEqual(normalizeLandingContent({ certifications_overview: cleared }).certifications_overview, cleared);
});

test("featured certificates have independent front, left and right slots and match their category", () => {
  const { items, categories } = localizeCollection(null, translations.id.certsCategories, "id");
  const auto = featuredItems(items, categories, null);
  assert.equal(auto.length, 3);
  assert.equal(auto[0].categoryId, "competency");
  assert.equal(new Set(auto.map(item => item.categoryId)).size, 3);
  const chosen = [items[7].id, items[5].id, items[3].id];
  assert.deepEqual(featuredItems(items, categories, chosen).map(item => item.id), chosen);
  assert.deepEqual(featuredItems(items, categories, []), []);
  assert.deepEqual(featuredItems(items, categories, ["deleted", chosen[0], chosen[0]]), [items[7]]);
  assert.deepEqual(featuredItems(categories[1].items, [], null), categories[1].items.slice(0, 3));
  assert.deepEqual(featuredItems([items[1], { ...items[2], image: "" }], [], null), [items[1]]);
  assert.equal(categoryLabel("Sertifikat Kompetensi"), "Kompetensi");
  assert.equal(categoryLabel("Certificate of Completion"), "Completion");
  assert.equal(categoryLabel("Brevet Pajak"), "Brevet Pajak");
});

test("trail follows CMS order, image edits, removal and manual selection", () => {
  const { items, categories } = localizeCollection(null, translations.id.certsCategories, "id");
  const auto = trailItems(items, categories, null);
  assert.equal(auto.length, 9);
  assert.equal(auto[1], categories[1].items[0]);
  const selection = [items[3].id, items[1].id, "deleted", items[1].id];
  assert.deepEqual(trailItems(items, categories, selection), [items[3], items[1]]);
  items[1].image = "replacement.webp";
  assert.deepEqual(trailItems(items.slice(0, 2), categories, selection).map(item => item.image), ["replacement.webp"]);
  assert.deepEqual(trailItems(items, categories, []), []);
});

test("the trail samples movement at about 10% overlap horizontally and vertically", () => {
  const from = { x: 200, y: 100 };
  const step = (x, y) => nextTrailStep(from, { x, y }, 100, 70, 200);
  assert.equal(step(289, 100), undefined);
  assert.ok(step(290, 100));
  assert.equal(step(200, 162), undefined);
  assert.ok(step(200, 163));
  assert.ok(step(110, 100));
  assert.ok(step(200, 37));
  assert.equal(step(200, 100), undefined);
});

test("the trail waits for the next step without replaying a fast sweep", () => {
  const from = { x: 20, y: 20 };
  const to = { x: 290, y: 36 };
  assert.equal(nextTrailStep(from, to, 100, 70, 119), undefined);
  assert.equal(nextTrailStep(from, to, 100, 70, 120).end, to);
  assert.equal(CERTIFICATE_TRAIL.enter, 300);
});

test("each sheet enters along the pointer direction then fades at its fixed size and position", () => {
  const from = { x: 200, y: 200 };
  for (const to of [{ x: 350, y: 200 }, { x: 0, y: 200 }, { x: 200, y: 20 }, { x: 250, y: 390 }]) {
    const { start, end } = nextTrailStep(from, to, 100, 70, 150);
    for (const axis of ["x", "y"]) {
      assert.equal(Math.sign(end[axis] - start[axis]), Math.sign(to[axis] - from[axis]));
    }
    const frames = trailFrames(start, end);
    assert.equal(frames[0].opacity, 0);
    assert.equal(frames.at(-1).opacity, 0);
    assert.equal(new Set(frames.slice(1).map(frame => frame.transform)).size, 1);
    assert.doesNotMatch(frames.at(-1).transform, /scale/);
  }
});
