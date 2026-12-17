import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, PageHero } from "@/components/ui";
import { inline, render } from "@/components/simple-page";
import { formatPostDate, getPost, getPosts } from "@/content/blog";

/** A line in a post that says where its photo goes. */
const PHOTO = "[photo]";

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

  // Paul Strohmeier asked for text first rather than a photo straight under
  // the title, and for the first sentence to stand out. So the opening
  // paragraph leads, and the photo sits where the post has a "[photo]" line,
  // or after the opening paragraph when it has none.
  const opening =
    post.body[0] !== undefined && !post.body[0].startsWith("#") && post.body[0] !== PHOTO
      ? post.body[0]
      : null;
  const rest = opening === null ? post.body : post.body.slice(1);
  const marker = rest.indexOf(PHOTO);
  const beforePhoto = marker >= 0 ? rest.slice(0, marker) : [];
  const afterPhoto = marker >= 0 ? rest.slice(marker + 1) : rest;
  const firstSentence = opening?.match(/^(.+?[.!?])(\s+[\s\S]*)?$/);

  return (
    <>
      <PageHero eyebrow="Blog" title={post.title} intro={byline} />
      <Container className="py-16 lg:py-24">
        <div className="max-w-2xl space-y-6">
          {opening !== null && (
            <p className="text-[17px] leading-[1.75] text-brume">
              {firstSentence ? (
                <>
                  <span className="font-display text-[1.45em] leading-snug text-neon-teal">
                    {inline(firstSentence[1], "first")}
                  </span>
                  {firstSentence[2] && inline(firstSentence[2], "opening")}
                </>
              ) : (
                inline(opening, "opening")
              )}
            </p>
          )}
          {render(beforePhoto)}
          {post.image && (
            <figure className="py-4">
              {/* A plain img: the photo's size is not known in advance, and
                  it is one picture on a static page. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.image} alt="" className="h-auto w-full" />
              {post.imageCredit && (
                <figcaption className="mt-3 text-[13px] text-brume">
                  {inline(post.imageCredit, "credit")}
                </figcaption>
              )}
            </figure>
          )}
          {render(afterPhoto)}
        </div>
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
