// Run with node --import tsx --test scripts/portfolio-content.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeLandingContent, normalizeSiteSettings } from "../src/types/siteSettings.ts";
import { linkTarget, localize, mediaUrl, resolveLink, validateContactChannels } from "../src/types/portfolioContent.ts";
import { confirmRow } from "../src/lib/api/contentEvents.ts";

test("existing profiles inherit footer biographies and missing language defaults", () => {
  const { landing_content: landing } = normalizeSiteSettings({
    bio_id: "Profil lama",
    bio_en: "Old profile",
    landing_content: { projects_overview: { title: { id: "KARYA" } } },
  });
  assert.deepEqual(landing.footer.text.bio, { id: "Profil lama", en: "Old profile" });
  assert.equal(localize(landing.projects_overview, "id").title, "KARYA");
  assert.equal(localize(landing.projects_overview, "en").title, "MY PROJECTS");
  assert.equal(landing.contact.topics.length, 4);
  assert.equal(landing.footer.policies.length, 3);
});

test("cleared text, media, groups and lists stay cleared after serialization and a second read", () => {
  const draft = normalizeLandingContent({
    projects_overview: { heading: { id: "" } },
    skills_overview: { illustrations: { tools: "" }, groups: { tools: { title: { id: "" } } } },
    certifications_overview: { empty: { id: "" }, trailIds: [], featuredIds: [] },
    contact: { text: { summary: { en: "" } }, showArt: false, images: { pen: "" }, topics: [] },
    footer: { text: { bio: { id: "" }, wordmark: { en: "" } }, showClock: false,
      navigation: [], network: [], archive: [], policies: [] },
  });
  const data = normalizeSiteSettings({ landing_content: JSON.parse(JSON.stringify(draft)) }).landing_content;
  assert.equal(data.projects_overview.heading.id, "");
  assert.equal(data.skills_overview.illustrations.tools, "");
  assert.equal(data.skills_overview.groups.tools.title.id, "");
  assert.deepEqual(data.certifications_overview.trailIds, []);
  assert.deepEqual(data.certifications_overview.featuredIds, []);
  assert.equal(data.certifications_overview.empty.id, "");
  assert.equal(data.contact.text.summary.en, "");
  assert.equal(data.contact.images.pen, "");
  assert.equal(data.contact.showArt, false);
  assert.deepEqual(data.contact.topics, []);
  assert.equal(data.footer.text.bio.id, "");
  assert.equal(data.footer.text.wordmark.en, "");
  assert.equal(data.footer.showClock, false);
  for (const group of ["navigation", "archive", "network", "policies"]) assert.deepEqual(data.footer[group], []);
});

test("custom entries keep their displayed order, have unique ids, and ignore malformed input", () => {
  const data = normalizeLandingContent({
    contact: { topics: [null, { id: "same", label: { id: "Diskusi" } }, { id: "same", label: { id: "Audit" } }] },
    footer: { timeZone: "Invalid/Timezone", network: [null, { label: { id: "Profil" }, href: "javascript:bad" }] },
  });
  assert.deepEqual(data.contact.topics.map(item => item.label.id), ["Diskusi", "Audit"]);
  assert.equal(new Set(data.contact.topics.map(item => item.id)).size, 2);
  assert.equal(data.footer.timeZone, "Asia/Jakarta");
  assert.equal(data.footer.network[0].href, "");
});

test("contact and footer links follow shared settings, including removals", () => {
  const profile = normalizeSiteSettings({ email: "hi@example.org", whatsapp_number: "0812-345-6789" });
  assert.equal(resolveLink("@email", profile), "mailto:hi@example.org");
  assert.equal(resolveLink("@whatsapp", profile), "https://wa.me/628123456789");
  assert.equal(resolveLink("@github", { ...profile, github_url: "https://github.com/test" }), "https://github.com/test");
  const cleared = normalizeSiteSettings({ email: "", whatsapp_number: "", resume_url: "", github_url: "" });
  for (const target of ["@email", "@whatsapp", "@resume", "@github"]) assert.equal(resolveLink(target, cleared), "");
});

test("contact form visibility, contact validation and explicitly saved numbers stay consistent", () => {
  const settings = normalizeSiteSettings({
    email: "", whatsapp_number: "+6281234567890", landing_content: { contact: { showForm: false } },
  });
  assert.equal(resolveLink("#contact-form", settings), "");
  assert.equal(resolveLink("@whatsapp", settings), "https://wa.me/6281234567890");
  assert.equal(validateContactChannels(settings), undefined);
  assert.match(validateContactChannels({ ...settings, email: "missing-domain" }), /email/);
  assert.match(validateContactChannels({ ...settings, whatsapp_number: "abc1234567890" }), /WhatsApp/);
  assert.equal(validateContactChannels({ email: "", whatsapp_number: "" }), undefined);
});

test("media and navigation only allow supported destinations", () => {
  for (const raw of ["javascript:alert(1)", "data:text/html,foo", "//example.org", "/\\example.org", "https://u:p@example.org/", {}, null]) {
    assert.equal(linkTarget(raw), "");
    assert.equal(mediaUrl(raw), "");
  }
  assert.equal(mediaUrl(" /assets/with space.webp "), "/assets/with space.webp");
  assert.equal(linkTarget("#contact-form"), "#contact-form");
  assert.equal(linkTarget("#missing"), "");
  assert.equal(linkTarget("mailto:name@example.org"), "mailto:name@example.org");
  assert.equal(linkTarget("tel:+6281212345678"), "tel:+6281212345678");
  assert.equal(mediaUrl("mailto:name@example.org"), "");
});

test("mutations that affect no row or multiple rows never report success", () => {
  for (const data of [null, [], [{}, {}]]) assert.throws(() => confirmRow(data, "skills"), /tidak ditemukan/);
});
