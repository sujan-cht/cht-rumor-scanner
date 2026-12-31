import sanitizeHtml from "sanitize-html";

function decodeBasicEntities(str: string): string {
  return str
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&amp;/gi, "&");
}

/**
 * Strips all HTML tags and unsafe entities — used for scraped metadata, RSS titles,
 * snippets, and plain-text user submissions.
 */
export function stripHtmlToText(input: string | null | undefined, maxLen = 2000): string {
  if (!input) return "";
  // Decode entities up to two passes (handles double-encoded RSS XML descriptions)
  const decoded = decodeBasicEntities(decodeBasicEntities(String(input)));
  const cleaned = decodeBasicEntities(
    sanitizeHtml(decoded, {
      allowedTags: [],
      allowedAttributes: {},
      disallowedTagsMode: "discard",
    })
  )
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen).trim()}…` : cleaned;
}

/**
 * Restrictive HTML sanitization for rich editorial copy if ever rendered as HTML.
 */
export function sanitizeEditorialHtml(input: string | null | undefined): string {
  if (!input) return "";
  return sanitizeHtml(String(input), {
    allowedTags: ["p", "br", "strong", "em", "b", "i", "u", "ul", "ol", "li", "blockquote", "a", "code"],
    allowedAttributes: {
      a: ["href", "rel", "target"],
    },
    allowedSchemes: ["http", "https"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      }),
    },
  });
}

/**
 * Sanitizes external href URLs so javascript:/data:/vbscript: links can never render.
 */
export function safeHref(rawUrl: string | null | undefined): string {
  if (!rawUrl) return "#";
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}

/**
 * Neutralizes CSV spreadsheet formula injection (=, +, -, @, \t, \r).
 */
export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Escapes `<` so embedded JSON-LD inside `<script>` tags cannot break out with `</script>`.
 */
export function safeJsonForScriptTag(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
}
