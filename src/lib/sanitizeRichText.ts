import DOMPurify from "dompurify";

const textStyleProperties = new Set([
  "color", "background-color", "font-family", "font-size", "font-style",
  "font-weight", "letter-spacing", "line-height", "margin-top", "margin-bottom",
  "padding", "padding-top", "padding-bottom", "text-align", "text-decoration",
  "text-indent", "text-transform", "vertical-align", "white-space",
]);

DOMPurify.addHook("uponSanitizeAttribute", (node, attribute) => {
  if (attribute.attrName !== "style") return;

  const parsed = node.ownerDocument.createElement("span").style;
  parsed.cssText = attribute.attrValue;
  attribute.attrValue = Array.from(parsed)
    .filter((property) => textStyleProperties.has(property))
    .map((property) => `${property}: ${parsed.getPropertyValue(property)};`)
    .join(" ");
  attribute.keepAttr = attribute.attrValue.length > 0;
});

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node instanceof HTMLAnchorElement && node.target === "_blank") {
    node.relList.add("noopener", "noreferrer");
  }
});

export function sanitizeRichText(html: string | null | undefined): string {
  if (!html) return "";

  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ["target"],
    FORBID_TAGS: ["style", "form", "input", "textarea", "button", "select"],
    ALLOW_DATA_ATTR: false,
  });
}
