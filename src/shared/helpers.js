import { capabilityBullets } from "./constants.js";

export function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function buildBulletList(items) {
  return "<ul>" + items.map(item => "<li>" + escapeHtml(item) + "</li>").join("") + "</ul>";
}

export function buildCapabilityHtml(extraItems = []) {
  const guidance = extraItems.length ? capabilityBullets.concat(extraItems) : capabilityBullets;
  return buildBulletList(guidance);
}

export function isHelpInquiry(text) {
  const lower = (text || "").toLowerCase();
  return /\b(help|what can you help with|what can you do|what laws do you cover|what do you cover|legal advice|legal advices|what are you able to help with)\b/.test(lower);
}
