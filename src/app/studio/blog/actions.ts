"use server";

import { redirect } from "next/navigation";
import {
  BLOG_DIR,
  BLOG_IMAGE_DIR,
  serializePost,
  slugify,
  type PostMeta,
} from "@/content/blog";
import { currentEditor, readPage, writeFile } from "@/lib/studio";

export type PostState = {
  error?: string;
  saved?: string;
  /** The file as now stored, so the next save in the same form is not refused. */
  sha?: string;
  image?: string;
};

/** What a stored photo path may look like. Anything else is ignored. */
const IMAGE_PATH = /^\/blog\/[a-z0-9-]+\.(jpg|png|webp)$/;
/** The photo arrives already shrunk by the browser; this is a backstop. */
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

/**
 * Creates a post, or saves an existing one.
 *
 * The file is rebuilt here from the known fields, like the other studio
 * forms, so a post cannot be saved in a shape the site fails to read. The
 * photo, if any, is written first: a post that points at a photo that never
 * arrived would be worse than a save that did not happen.
 */
export async function savePost(_previous: PostState, form: FormData): Promise<PostState> {
  const editor = await currentEditor();
  if (!editor) return { error: "Your session has expired. Please sign in again." };

  const field = (name: string) => String(form.get(name) ?? "").replace(/\r\n?/g, "\n");
  const existing = field("slug");
  const isNew = existing === "";

  const title = field("title").replace(/\s+/g, " ").trim();
  const date = field("date").trim();
  const author = field("author").replace(/\s+/g, " ").trim();
  const body = field("body").trim();
  const imageCredit = field("imageCredit").replace(/\s+/g, " ").trim();
  const status = field("status") === "draft" ? "draft" : "published";

  const missing = [
    title === "" && "the title",
    date === "" && "the date",
    author === "" && "the author",
    body === "" && "the text",
  ].filter(Boolean);
  if (missing.length > 0) return { error: `Please fill in ${missing.join(", ")}.` };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "The date is not a date." };

  // The address is fixed when the post is created, so a later change of
  // title does not break links people have already shared.
  const slug = isNew ? slugify(title) : existing;
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return { error: "The title needs at least one letter or number in it." };
  }
  const postPath = `${BLOG_DIR}/${slug}.md`;

  let sha: string | undefined;
  if (isNew) {
    const clash = await readPage(postPath);
    if (clash.ok) {
      return { error: "There is already a post with this title. Please choose another title." };
    }
  } else {
    sha = field("sha");
    if (sha === "") return { error: "Something went wrong loading this post. Reload and try again." };
  }

  let image = field("currentImage");
  if (!IMAGE_PATH.test(image) || form.get("removePhoto") === "on") image = "";

  const photo = field("photo");
  if (photo !== "") {
    const match = photo.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return { error: "The photo could not be read. Try a JPG or PNG file." };
    if ((match[2].length * 3) / 4 > MAX_PHOTO_BYTES) {
      return { error: "The photo is too large. Please try a smaller one." };
    }
    // A new name for every upload, so nobody's browser keeps showing the
    // photo it replaced.
    const ext = match[1] === "jpeg" ? "jpg" : match[1];
    const name = `${slug}-${Date.now().toString(36)}.${ext}`;
    const written = await writeFile(
      `${BLOG_IMAGE_DIR}/${name}`,
      match[2],
      `Blog photo for "${title}", added by ${editor}\n\nAdded in the studio.`,
    );
    if (!written.ok) {
      return { error: `The photo did not upload, so nothing was saved. ${written.detail ?? ""}`.trim() };
    }
    image = `/blog/${name}`;
  }

  const meta: PostMeta = {
    title,
    date,
    author,
    image,
    imageCredit: image ? imageCredit : "",
    status,
  };

  const result = await writeFile(
    postPath,
    Buffer.from(serializePost(meta, body), "utf8").toString("base64"),
    `Blog: "${title}" ${isNew ? "written" : "edited"} by ${editor}\n\nEdited in the studio.`,
    sha,
  );

  if (!result.ok) {
    if (result.reason === "conflict") {
      return {
        error: isNew
          ? "There is already a post with this title. Please choose another title."
          : "Someone else saved this post while you were editing. Open it again in another tab, copy your version across, and save once more.",
      };
    }
    return { error: `The save did not go through. ${result.detail ?? ""}`.trim() };
  }

  // A new post gets its own editing page, so a second save edits it rather
  // than trying to create it again.
  if (isNew) redirect(`/studio/blog/${slug}?created=1`);
  return { saved: result.commit, sha: result.sha, image };
}
