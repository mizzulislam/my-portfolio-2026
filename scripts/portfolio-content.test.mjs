import { videoEmbed } from "../src/lib/mediaUrl.ts";
import { validProjectMedia } from "../src/features/projects/projectContent.ts";
// Run with node --import tsx --test scripts/portfolio-content.test.mjs
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readCompleteList } from "../src/lib/api/readCompleteList.ts";
import { AdminEditorLanguage } from "../src/components/admin/AdminEditorLanguage.ts";
import { BilingualInput } from "../src/components/admin/AdminBilingualInput.tsx";
import { AdminDraftActions } from "../src/components/admin/AdminDraftActions.tsx";
import { AdminOrderButtons, matchesListSearch } from "../src/components/admin/AdminListControls.tsx";
import { AdminInfoPanel, AdminTitleInfo } from "../src/components/admin/AdminTitleInfo.tsx";
import assert from "node:assert/strict";
import { normalizeLandingContent, normalizeSiteSettings } from "../src/types/siteSettings.ts";
import { linkTarget, localize, mediaFieldUrl, mediaUrl, resolveLink, validateContactChannels } from "../src/types/portfolioContent.ts";
import { confirmRow } from "../src/lib/api/contentEvents.ts";
import { isVideoFile, isVideoMediaUrl, resolveVideoExtension } from "../src/lib/mediaTypes.ts";
import { isMediaCarouselValue, parseMediaList, serializeMediaList } from "../src/lib/mediaCarousel.ts";
import {
  buildMediaPresentationUrl,
  getMediaPresentationStyle,
  parseMediaPresentation,
  resolveVideoClipDurationMs,
} from "../src/lib/mediaFragments.ts";
import { workImageUrl } from "../src/features/work-experience/workDeskContent.ts";
import { mergeAboutSection } from "../src/lib/api/aboutSection.ts";
import { profileDraft, upsertDraftItem, withProfile } from "../src/components/admin/managers/aboutDraft.ts";
import { validMessageSelection } from "../src/hooks/messageSelection.ts";
import { translateBilingual, translateDraftFields } from "../src/components/admin/AdminDraftActions.tsx";
import { translateForEditor } from "../src/lib/translate.ts";
import { applySiteEditorScope, hasSiteEditorChanges, invalidEditorMedia } from "../src/components/admin/managers/siteEditorScope.ts";

test("the experience editor saves and clears a strap pattern independently of the holder and desk trigger", () => {
  const base = normalizeSiteSettings({ landing_content: {
    work_desk: { assets: { lanyard: "/desk.webp" } },
    work_id_card_holder_url: "/holder.webp",
  } });
  assert.equal(base.landing_content.work_id_card_lanyard_url, "");
  const draft = structuredClone(base);
  const pattern = "https://example.org/strap.png#pos=40,60&zoom=1.2";
  draft.landing_content.work_id_card_lanyard_url = pattern;
  assert.equal(hasSiteEditorChanges(base, draft, "experience"), true);
  assert.equal(hasSiteEditorChanges(base, draft, "settings"), false);
  draft.landing_content.work_desk.assets.lanyard = "/unsaved.webp";
  draft.landing_content.work_id_card_holder_url = "/other.webp";
  const saved = normalizeSiteSettings(applySiteEditorScope(base, draft, "experience"));
  assert.equal(saved.landing_content.work_id_card_lanyard_url, pattern);
  assert.equal(saved.landing_content.work_id_card_holder_url, "/holder.webp");
  assert.equal(saved.landing_content.work_desk.assets.lanyard, "/desk.webp");
  assert.equal(applySiteEditorScope(saved, base, "settings").landing_content.work_id_card_lanyard_url, pattern);
  assert.equal(applySiteEditorScope(saved, base, "experience").landing_content.work_id_card_lanyard_url, "");
});

test("strap patterns only accept a single image URL", () => {
  const pattern = (value) => normalizeLandingContent({ work_id_card_lanyard_url: value }).work_id_card_lanyard_url;
  assert.equal(pattern(" /assets/strap.webp "), "/assets/strap.webp");
  for (const value of [null, {}, "javascript:alert(1)", "//example.org", "/movie.mp4#t=1", serializeMediaList(["/a", "/b"])]) {
    assert.equal(pattern(value), "");
  }
});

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

test("video media detection supports uploaded and relative video paths while rejecting images", () => {
  for (const url of [
    "https://example.supabase.co/storage/v1/object/public/portfolio/uploads/123-demo.mp4",
    "/assets/creative-ledger/hero/mode-fat.webm?v=2",
    "https://cdn.example.com/clip.MOV#t=1",
    "/assets/demo.m4v",
    "/assets/demo.ogv",
  ]) {
    assert.equal(isVideoMediaUrl(url), true);
  }
  for (const url of ["/assets/portfolio/izzul-2.webp", "https://example.com/photo.jpg", "", null]) {
    assert.equal(isVideoMediaUrl(url), false);
  }
  assert.equal(isVideoFile({ name: "clip", type: "video/webm" }), true);
  assert.equal(isVideoFile({ name: "clip.mp4", type: "" }), true);
  assert.equal(isVideoFile({ name: "photo.webp", type: "image/webp" }), false);
  assert.equal(resolveVideoExtension({ name: "clip", type: "video/quicktime" }), "mov");
});

test("media carousel serializes multiple items, collapses single items, and validates every slide URL", () => {
  assert.equal(serializeMediaList([]), "");
  assert.equal(serializeMediaList(["/assets/one.webp"]), "/assets/one.webp");
  const serialized = serializeMediaList([
    "/assets/one.webp",
    "https://example.supabase.co/storage/v1/object/public/portfolio/uploads/two.webp",
  ]);
  assert.equal(isMediaCarouselValue(serialized), true);
  assert.deepEqual(parseMediaList(serialized), [
    "/assets/one.webp",
    "https://example.supabase.co/storage/v1/object/public/portfolio/uploads/two.webp",
  ]);
  assert.equal(mediaFieldUrl(serialized), serialized);
  assert.equal(workImageUrl(serialized), serialized);
  assert.equal(mediaUrl(serialized), "");
  assert.equal(mediaFieldUrl('carousel:["/assets/ok.webp","javascript:alert(1)"]'), "");
  assert.equal(workImageUrl('carousel:["/assets/ok.webp","//evil.example/a.png"]'), "");

  const settings = normalizeSiteSettings({
    landing_content: {
      hero: { backdrop_url: serialized },
      work_approach: { analyst: { photoUrl: serialized } },
    },
  });
  assert.equal(settings.landing_content.hero.backdrop_url, serialized);
  assert.equal(settings.landing_content.work_approach.analyst.photoUrl, serialized);
});

test("media presentation fragments encode crop/pan position and video clip durations cleanly", () => {
  const positioned = buildMediaPresentationUrl("/assets/portfolio/izzul-2.webp", {
    posX: 25,
    posY: 80,
    zoom: 1.35,
  });
  assert.equal(positioned, "/assets/portfolio/izzul-2.webp#pos=25,80&zoom=1.35");
  const parsedImg = parseMediaPresentation(positioned);
  assert.equal(parsedImg.cleanUrl, "/assets/portfolio/izzul-2.webp");
  assert.equal(parsedImg.objectPosition, "25% 80%");
  assert.equal(parsedImg.zoom, 1.35);
  const style = getMediaPresentationStyle(positioned);
  assert.equal(style?.objectPosition, "25% 80%");
  assert.equal(style?.transform, "scale(1.35)");
  assert.equal(mediaFieldUrl(positioned), positioned);

  const trimmedVideo = buildMediaPresentationUrl(
    "https://example.supabase.co/storage/v1/object/public/portfolio/uploads/clip.mp4",
    { videoStart: 2, videoEnd: 7.5 },
  );
  assert.equal(
    trimmedVideo,
    "https://example.supabase.co/storage/v1/object/public/portfolio/uploads/clip.mp4#t=2,7.5",
  );
  assert.equal(isVideoMediaUrl(trimmedVideo), true);
  assert.equal(resolveVideoClipDurationMs(trimmedVideo), 5500);
  const parsedVid = parseMediaPresentation(trimmedVideo);
  assert.equal(parsedVid.videoStart, 2);
  assert.equal(parsedVid.videoEnd, 7.5);
  assert.equal(mediaFieldUrl(trimmedVideo), trimmedVideo);
  assert.equal(workImageUrl(trimmedVideo), trimmedVideo);

  const resetImg = buildMediaPresentationUrl(positioned, { clearPosition: true });
  assert.equal(resetImg, "/assets/portfolio/izzul-2.webp");
  const resetVid = buildMediaPresentationUrl(trimmedVideo, { clearTrim: true });
  assert.equal(
    resetVid,
    "https://example.supabase.co/storage/v1/object/public/portfolio/uploads/clip.mp4",
  );
});

test("URLs for media and trusted players match editor validation", () => {
  const valid = url => validProjectMedia([{type:"media",data:{mediaType:"video",url}}]);
  const id = "abc12345678";
  for (const raw of ["http://example.com/a", "data:text/html,hello", "javascript:alert(1)", "blob:local", "a.jpg",
    "//example.org", "https://u:p@example.org/", "https://example.org\\x"]) {
    assert.equal(mediaUrl(raw), "");
    assert.equal(valid(raw), false);
  }
  for (const raw of ["/assets/file.svg", "https://example.com/x.svg", "https://youtube.com.example.com/embed/"+id,
    "https://youtube.com:123/embed/"+id, "https://www.youtube.com/embed/file.svg", "https://player.vimeo.com/abc"]) {
    assert.equal(videoEmbed(raw), "");
    assert.equal(valid(raw), false);
  }
  assert.equal(mediaUrl("/icons/logo.svg"), "/icons/logo.svg");
  assert.equal(valid("/uploads/video.webm"),true);
  assert.equal(valid("https://example.supabase.co/storage/v1/object/public/portfolio/clip.mp4#t=1"),true);
  assert.equal(videoEmbed("https://youtu.be/"+id+"?t=90s"), "https://www.youtube.com/embed/"+id+"?start=90");
  assert.equal(videoEmbed("https://www.youtube.com/watch?v="+id), "https://www.youtube.com/embed/"+id);
  assert.equal(videoEmbed("https://www.youtube-nocookie.com/embed/"+id), "https://www.youtube-nocookie.com/embed/"+id);
  assert.equal(videoEmbed("https://vimeo.com/123456"),"https://player.vimeo.com/video/123456");
});

test("About Me keeps profile changes out of chapter writes and resolves edits by ID", () => {
  const saved = normalizeSiteSettings(null).about_page_content;
  const [a, b] = saved.chapters;
  const draft = profileDraft(saved);
  draft.bio = { ...draft.bio, id: "Private draft" };
  draft.metrics = draft.metrics.slice(1);
  assert.ok(!("chapters" in draft));
  const edited = { ...b, year_range: "2026" };
  const chapterWrite = { ...saved, chapters: upsertDraftItem([b, a], edited) };
  assert.deepEqual(chapterWrite.chapters, [edited, a]);
  assert.notEqual(chapterWrite.bio.id, "Private draft");
  assert.deepEqual(chapterWrite.metrics, saved.metrics);
  const profileWrite = withProfile(chapterWrite, draft);
  assert.deepEqual(profileWrite.chapters, [edited, a]);
  assert.equal(profileWrite.bio.id, "Private draft");
  assert.deepEqual(profileWrite.tags, saved.tags);
  assert.equal(upsertDraftItem([a], edited), null);
  assert.equal(upsertDraftItem([b,b], edited), null);
});

test("duplicate tag labels and edits after deleting a preceding metric preserve identity", () => {
  const saved = normalizeSiteSettings(null).about_page_content;
  const draft = profileDraft({ ...saved, tags: ["same", "same"] });
  const [first, second] = draft.tags;
  assert.notEqual(first.id, second.id);
  draft.tags = upsertDraftItem([second], { ...second, label: "edited" });
  const metric = draft.metrics[1];
  draft.metrics = upsertDraftItem(draft.metrics.slice(1), { ...metric, value: "7" });
  const result = withProfile(saved, draft);
  assert.deepEqual(result.tags, ["edited"]);
  assert.equal(result.metrics[0].id, metric.id);
  assert.equal(result.metrics[0].value, "7");
});

test("media validation blocks only the current editor and allows intentional removal", () => {
  const saved = normalizeSiteSettings(null);
  const draft = structuredClone(saved);
  draft.landing_content.showcase.video_url = "http://example.test/invalid.mp4";
  assert.ok(invalidEditorMedia(draft, "about-me"));
  assert.ok(!invalidEditorMedia(draft, "hero"));
  assert.deepEqual(applySiteEditorScope(saved, draft, "hero").landing_content.showcase, saved.landing_content.showcase);
  draft.landing_content.showcase.video_url = "";
  draft.landing_content.hero.backdrop_url = 'carousel:["/ok.webp","http://example.test/bad.webp"]';
  assert.ok(!invalidEditorMedia(draft, "about-me"));
  assert.ok(invalidEditorMedia(draft, "hero"));
  draft.landing_content.showcase.video_url = "/assets/video.mp4";
  assert.ok(!invalidEditorMedia(draft, "about-me"));
});

test("bulk inbox operations require the same selection and a fully loaded visible page", () => {
  const page = [{ id: "a" }, { id: "b" }];
  const ids = ["a", "b"];
  assert.ok(validMessageSelection(page, ids, ids, false));
  assert.ok(!validMessageSelection(page, ids, ids, true));
  assert.ok(!validMessageSelection(page.slice(1), ids, ids, false));
  assert.ok(!validMessageSelection(page, [...ids], ids, false));
  assert.ok(!validMessageSelection([], ids, ids, false));
});

test("editor translation never sends filled targets and leaves drafts intact on provider failure", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => ({ ok: false, json: async () => ({}) }));
  const manual = { id: "Manual", en: "Source" };
  assert.equal(await translateBilingual(manual, "en", "id"), manual);
  assert.equal(fetch.mock.callCount(), 0);
  await assert.rejects(translateForEditor("Source", "en", "id"), /tidak tersedia/);
  assert.equal(fetch.mock.callCount(), 2);
  const source = { title: "Source", title_id: "" };
  const translate = translateDraftFields(source, () => assert.fail("failed translation changed the draft"), [["title_id", "title"]]);
  await assert.rejects(translate("en", "id"));
});

test("a late translation cannot overwrite newer input and empty targets can be retried", async t => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: true, json: async () => [[["Hasil"]]] }));
  const source = { title: "Source", title_id: "", tags: ["Tag"], tags_id: ["Manual"] };
  let current = source;
  const translate = translateDraftFields(source, update => { current = update(current); }, [["title_id", "title"], ["tags_id", "tags"]]);
  const pending = translate("en", "id");
  current = { ...source, title_id: "Koreksi" };
  await pending;
  assert.equal(current.title_id, "Koreksi");
  current = source;
  await translate("en", "id");
  assert.equal(current.title_id, "Hasil");
  assert.deepEqual(current.tags_id, ["Manual"]);
});

test("About Me writes preserve unknown fields and the untouched section exactly", () => {
  const content = normalizeSiteSettings(null).about_page_content;
  const raw = { custom: ["v1"], chapters: [{ id: "old", extra: true }], bio: { id: "stored" } };
  assert.deepEqual(mergeAboutSection(raw, content, "chapters"), { ...raw, chapters: content.chapters });
  const profile = mergeAboutSection(raw, content, "profile");
  assert.deepEqual(profile.chapters, raw.chapters);
  assert.deepEqual(profile.custom, raw.custom);
  assert.deepEqual(profile.bio, content.bio);
  assert.throws(() => mergeAboutSection("invalid", content, "chapters"));
});

test("portfolio title information has a separate non-submit button and no empty trigger", () => {
  const render = info => renderToStaticMarkup(h(AdminTitleInfo, { label: "Hero", info }, h("h1", null, "Hero")));
  const html = render("Penjelasan Hero");
  assert.match(html, /<h1[^>]*>Hero<\/h1><button /);
  assert.match(html, /<button [^>]*type="button"/);
  assert.match(html, /aria-label="Informasi Hero"/);
  assert.match(html, /aria-expanded="false"/);
  const id = html.match(/aria-controls="([^"]+)"/)[1];
  assert.ok(html.includes(`<p id="${id}" hidden=""`));
  assert.equal(html.split("Penjelasan Hero").length, 2);
  assert.doesNotMatch(render("   "), /<button|<p /);
});

test("repeated portfolio panels keep separate controls for the form and its explanation", () => {
  const html = renderToStaticMarkup(h("form", null,
    ["Navigasi", "Jejaring"].map(label => h(AdminInfoPanel, {
      key: label, label, info: "Penjelasan tautan", status: " (2)",
    }, h("input", { name: label })))));
  const ids = Array.from(html.matchAll(/aria-controls="([^"]+)"/g), match => match[1]);
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, 4);
  for (const id of ids) assert.ok(html.includes(`id="${id}" hidden=""`));
  assert.equal(html.match(/type="button"/g).length, 4);
  assert.equal(html.match(/aria-expanded="false"/g).length, 4);
  assert.equal(html.match(/<\/button><button /g).length, 2);
  assert.match(html, /aria-label="Informasi Navigasi"/);
  assert.match(html, /aria-label="Informasi Jejaring"/);
});

test("CMS reads beyond 50 photos and 100 experiences even when page sizes are capped", async () => {
  for (const [size, cap] of [[51, 50], [101, 100], [413, 63], [0, 50]]) {
    const data = Array.from({ length: size }, (_, index) => ({ id: String(index) }));
    const rows = await readCompleteList(async (from, to) => ({
      data: data.slice(from, Math.min(to + 1, from + cap)), count: size, error: null,
    }));
    assert.deepEqual(rows, data);
  }
});

test("incomplete, duplicate or changing lists cannot be used for ordering", async () => {
  for (const last of [{ data: [], count: 2 }, { data: [{ id: "a" }], count: 2 },
    { data: [{ id: "b" }], count: 3 }, { data: [], count: null }]) {
    await assert.rejects(readCompleteList(async from => from ? last : { data: [{ id: "a" }], count: 2 }));
  }
});

test("required English fields stay discoverable in the Indonesian editor", () => {
  const view = language => renderToStaticMarkup(h(AdminEditorLanguage.Provider, {
    value: { language, missingLanguage: "en", setLanguage() {}, issue: { language: "en", id: "role-en", message: "Isi jabatan." } },
  }, h(AdminDraftActions, { onReset() {}, resetLabel: "Batalkan edit" }),
  h(BilingualInput, { id: "role", label: "Jabatan", value: { id: "", en: "" }, required: true, requiredLanguage: "en", onChange() {} })));
  assert.match(view("id"), /aria-label="EN, isian wajib belum lengkap"/);
  assert.match(view("id"), /aria-label="Batalkan edit"/);
  assert.doesNotMatch(view("id"), /id="role-en"/);
  assert.match(view("en"), /id="role-en"[^>]*aria-invalid="true"[^>]*aria-describedby="role-error"[^>]*required/);
  assert.match(view("en"), /id="role-error"[^>]*>Isi jabatan/);
});

test("CMS search normalizes equivalent Unicode and ordering has named single-click controls", () => {
  assert.ok(matchesListSearch("  Café ", null, "CAFE\u0301"));
  assert.ok(matchesListSearch(" ", undefined));
  assert.ok(!matchesListSearch("abc", null, "def"));
  const html = renderToStaticMarkup(h(AdminOrderButtons, { index: 0, total: 2, label: "Proyek A", move() {} }));
  assert.match(html, /Naik · Proyek A/);
  assert.match(html, /Turun · Proyek A/);
  assert.equal((html.match(/ disabled=/g) ?? []).length, 1);
});
