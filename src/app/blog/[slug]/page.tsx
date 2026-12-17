import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, PageHero } from "@/components/ui";
import { inline, render } from "@/components/simple-page";
import { formatPostDate, getPost, getPosts } from "@/content/blog";

/** Only the posts that exist at build time have a page; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  const first = post.body.find((line) => !line.startsWith("#")) ?? "";
  return {
    title: post.title,
    description: first.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "").slice(0, 200),
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  const byline = [formatPostDate(post.date), post.author].filter(Boolean).join(" · ");

  return (
    <>
      <PageHero eyebrow="Blog" title={post.title} intro={byline} />
      <Container className="py-16 lg:py-24">
        {post.image && (
          <figure className="mb-14 max-w-3xl">
            {/* A plain img: the photo's size is not known in advance, and it
                is one picture on a static page. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.image} alt="" className="h-auto w-full" />
            {post.imageCredit && (
              <figcaption className="mt-3 text-[13px] text-brume">
                {inline(post.imageCredit, "credit")}
              </figcaption>
            )}
          </figure>
        )}
        <div className="max-w-2xl space-y-6">{render(post.body)}</div>
        <Link
          href="/blog"
          className="mt-16 inline-block text-[13px] text-brume underline underline-offset-4 hover:text-neon-teal"
        >
          All posts
        </Link>
      </Container>
    </>
  );
}
