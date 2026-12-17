"use client";

import { useActionState, useState } from "react";
import { savePost, type PostState } from "./actions";

/** The longest side of an uploaded photo, in pixels. Plenty for a web page. */
const MAX_SIDE = 1800;

/**
 * Shrinks a photo in the browser before it is sent. A phone picture is often
 * 5 to 10 MB, more than the server will accept in one request, and far more
 * than a web page needs. Re-encoding as JPEG also strips its location data.
 */
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    img.src = url;
  });
}

const input =
  "mt-2 w-full border border-white/15 bg-white/[0.03] px-4 py-3 text-[15px] text-craie outline-none focus:border-neon-teal";
const label = "block text-[12px] font-semibold uppercase tracking-[0.14em] text-brume";

export function PostEditor({
  slug,
  sha,
  initial,
}: {
  /** Empty for a new post. */
  slug: string;
  sha: string;
  initial: {
    title: string;
    date: string;
    author: string;
    body: string;
    image: string;
    imageCredit: string;
    status: "published" | "draft";
  };
}) {
  const [photo, setPhoto] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [state, action, pending] = useActionState<PostState, FormData>(
    async (previous, form) => {
      const result = await savePost(previous, form);
      // Once saved, the photo is stored, so it must not be sent again.
      if (result.saved !== undefined) setPhoto("");
      return result;
    },
    {},
  );
  // After a save the stored file has changed: its new version and photo are
  // what the next save must build on.
  const currentSha = state.sha ?? sha;
  const currentImage = state.image ?? initial.image;

  return (
    <form action={action} className="mt-10 max-w-3xl space-y-8">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="sha" value={currentSha} />
      <input type="hidden" name="currentImage" value={currentImage} />
      <input type="hidden" name="photo" value={photo} />

      <div>
        <label className={label} htmlFor="title">
          Title
        </label>
        <input id="title" name="title" defaultValue={initial.title} className={input} required />
        {slug === "" && (
          <p className="mt-2 text-[13px] text-brume">
            The title also makes the address of the post, and the address does not change
            afterwards.
          </p>
        )}
      </div>

      <div className="grid gap-8 sm:grid-cols-3">
        <div>
          <label className={label} htmlFor="date">
            Date
          </label>
          <input
            id="date"
            name="date"
            type="date"
            defaultValue={initial.date}
            className={input}
            required
          />
        </div>
        <div>
          <label className={label} htmlFor="author">
            Author
          </label>
          <input id="author" name="author" defaultValue={initial.author} className={input} required />
        </div>
        <div>
          <label className={label} htmlFor="status">
            Visible on the site
          </label>
          <select id="status" name="status" defaultValue={initial.status} className={input}>
            <option value="published">Yes, published</option>
            <option value="draft">No, a draft for now</option>
          </select>
        </div>
      </div>

      <div>
        <label className={label} htmlFor="body">
          The post
        </label>
        <p className="mt-2 text-[13px] leading-relaxed text-brume">
          Leave a blank line between paragraphs. <code>## </code> starts a section heading,{" "}
          <code>- </code> a bullet, <code>**like this**</code> is bold and{" "}
          <code>[the words](https://example.com)</code> is a link.
        </p>
        <textarea
          id="body"
          name="body"
          defaultValue={initial.body}
          spellCheck
          className="mt-3 h-[55vh] w-full resize-y border border-white/15 bg-white/[0.03] p-5 font-mono text-[14px] leading-[1.7] text-craie outline-none focus:border-neon-teal"
          required
        />
      </div>

      <fieldset className="space-y-4 border-t border-white/10 pt-8">
        <legend className={label}>Photo (optional)</legend>
        <p className="text-[13px] leading-relaxed text-brume">
          It goes after the first paragraph. To put it somewhere else, write{" "}
          <code>[photo]</code> on its own line in the post, where you want it.
        </p>
        {currentImage && !photo && (
          <div className="flex flex-wrap items-end gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={currentImage} alt="" className="h-28 w-auto border border-white/10" />
            <label className="text-[14px] text-brume">
              <input type="checkbox" name="removePhoto" className="mr-2" />
              Remove this photo
            </label>
          </div>
        )}
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-28 w-auto border border-white/10" />
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="block text-[14px] text-brume file:mr-4 file:border file:border-white/20 file:bg-transparent file:px-4 file:py-2 file:text-craie"
          onChange={async (e) => {
            setPhotoError("");
            const file = e.target.files?.[0];
            if (!file) return setPhoto("");
            try {
              setPhoto(await shrink(file));
            } catch {
              setPhoto("");
              setPhotoError("That file could not be read as a photo. Try a JPG or PNG.");
            }
          }}
        />
        {photoError && <p className="text-[14px] text-neon-rose">{photoError}</p>}
        <div>
          <label className={label} htmlFor="imageCredit">
            Photo credit (optional)
          </label>
          <input
            id="imageCredit"
            name="imageCredit"
            defaultValue={initial.imageCredit}
            placeholder="Photo by [Name](https://link) on Unsplash"
            className={input}
          />
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-white/10 pt-8">
        <button
          type="submit"
          disabled={pending}
          className="border border-neon-teal px-7 py-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-neon-teal hover:bg-neon-teal hover:text-nuit disabled:opacity-50"
        >
          {pending ? "Saving" : "Save"}
        </button>
        {state.saved !== undefined && (
          <p className="text-[15px] text-neon-teal">
            Saved. The site rebuilds itself, so give it a minute or two.
          </p>
        )}
        {state.error && (
          <p className="max-w-xl border-l-2 border-neon-rose pl-4 text-[15px] text-neon-rose">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
