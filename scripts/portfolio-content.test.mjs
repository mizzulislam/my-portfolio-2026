import { videoEmbed } from "../src/lib/mediaUrl.ts";
import { validProjectMedia } from "../src/features/projects/projectContent.ts";
// Run with node --import tsx --test scripts/portfolio-content.test.mjs
import test from "node:test";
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
import { applySiteEditorScope, hasSiteEditorChanges } from "../src/components/admin/managers/siteEditorScope.ts";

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
