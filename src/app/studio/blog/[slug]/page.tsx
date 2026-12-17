import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_DIR, parsePostFile } from "@/content/blog";
import { currentEditor, readPage } from "@/lib/studio";
import { PostEditor } from "../post-editor";

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-16 lg:px-8">
      <Link href="/studio" className="text-[13px] text-brume hover:text-neon-teal">
        ← All pages
      </Link>
      <h1 className="mt-6 font-display text-3xl text-craie sm:text-4xl">{title}</h1>
      {children}
    </main>
  );
}

/** /studio/blog/new writes a post; /studio/blog/<address> edits one. */
export default async function StudioPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { slug } = await params;
  const { created } = await searchParams;

  const editor = await currentEditor();
  if (!editor) {
    return (
      <Shell title="Please sign in first">
        <Link href="/studio" className="mt-6 inline-block text-neon-teal underline underline-offset-4">
          Go to the studio
        </Link>
      </Shell>
    );
  }

  if (slug === "new") {
    return (
      <Shell title="New blog post">
        <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-brume">
          A post set to visible appears on the public blog a minute or two after you save
          it. Choose &ldquo;a draft for now&rdquo; to keep it hidden while you work on it.
        </p>
        <PostEditor
          slug=""
          sha=""
          initial={{
            title: "",
            date: new Date().toISOString().slice(0, 10),
            author: editor,
            body: "",
            image: "",
            imageCredit: "",
            status: "published",
          }}
        />
      </Shell>
    );
  }

  if (!/^[a-z0-9-]+$/.test(slug)) notFound();
  const result = await readPage(`${BLOG_DIR}/${slug}.md`);
  if (!result.ok) {
    if (result.reason === "missing") notFound();
    return (
      <Shell title="Blog post">
        <p className="mt-6 max-w-xl border-l-2 border-neon-or pl-4 text-[15px] text-neon-or">
          The post could not be fetched just now. Try again in a moment, and tell
          Paul-Peter if it keeps happening. ({result.detail ?? "no detail"})
        </p>
      </Shell>
    );
  }

  const { meta, markdown } = parsePostFile(result.file.text);

  return (
    <Shell title={meta.title || "Blog post"}>
      <p className="mt-3 text-[13px] text-brume">/blog/{slug}</p>
      {created && (
        <p className="mt-6 max-w-2xl border-l-2 border-neon-teal pl-4 text-[15px] text-neon-teal">
          Saved.{" "}
          {meta.status === "published"
            ? "It will be on the blog in a minute or two. You can keep editing it here."
            : "It is a draft, so it stays hidden until you set it to visible."}
        </p>
      )}
      <PostEditor
        slug={slug}
        sha={result.file.sha}
        initial={{ ...meta, body: markdown.trim() }}
      />
      {meta.status === "published" && (
        <a
          href={`/blog/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="mt-10 inline-block text-[14px] text-neon-teal underline underline-offset-4"
        >
          See the post on the site
        </a>
      )}
    </Shell>
  );
}
