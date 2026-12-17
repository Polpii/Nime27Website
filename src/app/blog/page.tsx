import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHero } from "@/components/ui";
import { formatPostDate, getPosts } from "@/content/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "News and notes from the NIME 2027 organisers.",
};

export default function BlogPage() {
  const posts = getPosts();

  return (
    <>
      <PageHero
        eyebrow="NIME 2027"
        title="Blog"
        intro="News and notes from the people organising NIME 2027 in Paris."
      />
      <Container className="py-16 lg:py-24">
        {posts.length === 0 ? (
          <p className="text-[17px] text-brume">Nothing posted yet.</p>
        ) : (
          <ul className="max-w-3xl space-y-12">
            {posts.map((post) => (
              <li key={post.slug} className="border-b border-white/10 pb-12 last:border-0">
                <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-neon-or">
                  {formatPostDate(post.date)}
                  {post.author && <span className="ml-3 text-brume">{post.author}</span>}
                </p>
                <h2 className="mt-3 font-display text-3xl text-neon-purple">
                  <Link href={`/blog/${post.slug}`} className="hover:text-neon-teal">
                    {post.title}
                  </Link>
                </h2>
                {post.body[0] && !post.body[0].startsWith("#") && post.body[0] !== "[photo]" && (
                  <p className="mt-4 line-clamp-3 text-[17px] leading-[1.75] text-brume">
                    {/* The first paragraph, stripped of its markup, as a teaser. */}
                    {post.body[0].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`]/g, "")}
                  </p>
                )}
                <Link
                  href={`/blog/${post.slug}`}
                  className="mt-5 inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-neon-teal hover:text-neon-or"
                >
                  Read the post
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
