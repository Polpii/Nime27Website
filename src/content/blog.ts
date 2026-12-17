import fs from "node:fs";
import path from "node:path";
import { parseMarkdown } from "./markdown";

/**
 * The blog: one markdown file per post in src/content/blog, with a short
 * header block for what is not prose.
 *
 *   ---
 *   title: Welcome to NIME 2027
 *   date: 2026-12-17
 *   author: Paul Strohmeier
 *   image: /blog/welcome-to-nime-2027.jpg      (optional, shown at the top)
 *   imageCredit: Photo by [Someone](https://...) (optional)
 *   status: published                           (or draft, which hides it)
 *   ---
 *
 * The file name is the address: welcome-to-nime-2027.md is
 * /blog/welcome-to-nime-2027. The general chairs write posts in the studio,
 * which produces exactly this format, so the two must stay in step: see
 * serializePost below, which the studio uses.
 */

export const BLOG_DIR = "src/content/blog";
const DIR = path.join(process.cwd(), BLOG_DIR);
/** Where uploaded photos go, relative to the repository root. */
export const BLOG_IMAGE_DIR = "public/blog";

export type PostMeta = {
  title: string;
  /** ISO, yyyy-mm-dd, so posts sort by it and a person can still read it. */
  date: string;
  author: string;
  image: string;
  imageCredit: string;
  status: "published" | "draft";
};

export type Post = PostMeta & { slug: string; body: string[] };

const KEYS: (keyof PostMeta)[] = ["title", "date", "author", "image", "imageCredit", "status"];

/** Splits a post file into its header values and its markdown. */
export function parsePostFile(raw: string): { meta: PostMeta; markdown: string } {
  const text = raw.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const values: Record<string, string> = {};
  if (match) {
    for (const line of match[1].split("\n")) {
      const colon = line.indexOf(":");
      if (colon < 1) continue;
      values[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
    }
  }
  return {
    meta: {
      title: values.title ?? "",
      date: values.date ?? "",
      author: values.author ?? "",
      image: values.image ?? "",
      imageCredit: values.imageCredit ?? "",
      status: values.status === "draft" ? "draft" : "published",
    },
    markdown: match ? text.slice(match[0].length) : text,
  };
}

/** The reverse of parsePostFile. A value never keeps a newline. */
export function serializePost(meta: PostMeta, markdown: string): string {
  const header = KEYS.filter((k) => meta[k] !== "")
    .map((k) => `${k}: ${String(meta[k]).replace(/\s+/g, " ").trim()}`)
    .join("\n");
  return `---\n${header}\n---\n\n${markdown.replace(/\r\n?/g, "\n").trim()}\n`;
}

/** Lowercase, unaccented, hyphenated: "Fête à Paris!" becomes "fete-a-paris". */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "2026-12-17" as "17 December 2026". Anything else is shown as written. */
export function formatPostDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** True when a photo path points at a file that is really in public/. */
function imageExists(src: string): boolean {
  if (!src.startsWith("/")) return true;
  return fs.existsSync(path.join(process.cwd(), "public", src));
}

function readPost(file: string): Post {
  const { meta, markdown } = parsePostFile(fs.readFileSync(path.join(DIR, file), "utf8"));
  // The title comes from the header, so it is put back as the document's
  // first heading: any "# Section" in the post is then a section, not a
  // second title.
  const parsed = parseMarkdown(`# ${meta.title}\n\n${markdown}`);
  const body = [...(parsed.intro ? [parsed.intro] : []), ...parsed.body];
  // A photo whose file has not arrived yet is left out, with its credit,
  // rather than shown as a broken image.
  const hasImage = meta.image !== "" && imageExists(meta.image);
  return {
    ...meta,
    image: hasImage ? meta.image : "",
    imageCredit: hasImage ? meta.imageCredit : "",
    slug: file.replace(/\.md$/, ""),
    body,
  };
}

/** Every published post, newest first. Runs at build time. */
export function getPosts(): Post[] {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    .filter((f) => f.endsWith(".md"))
    .map(readPost)
    .filter((p) => p.status === "published")
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((p) => p.slug === slug);
}
