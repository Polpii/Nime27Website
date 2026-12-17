import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";
import { Button } from "@/components/ui";
import fs from "node:fs";
import path from "node:path";
import { getPage } from "@/content/get-page";
import { parseMarkdown } from "@/content/markdown";
import type { PageContent } from "@/content/pages";
import { links } from "@/content/site";

/**
 * Paul Strohmeier's full instructions, sent on 16 December, which he asked to
 * be readable by the chairs before they go public, so every chair can agree
 * to them first. They are shown on the preview deployment only, which needs
 * the Vercel share link to open; the public site keeps the page it has. To
 * publish them, move src/content/drafts/submission-instructions.md over
 * src/content/calls/submission-instructions.md and delete this switch.
 */
const DRAFT = path.join(process.cwd(), "src", "content", "drafts", "submission-instructions.md");
const showDraft = process.env.VERCEL_ENV === "preview" && fs.existsSync(DRAFT);

function draftPage(): PageContent {
  const base = getPage("submission-instructions");
  const parsed = parseMarkdown(fs.readFileSync(DRAFT, "utf8"));
  return {
    ...base,
    title: parsed.title ?? base.title,
    intro: parsed.intro ?? base.intro,
    body: parsed.body,
  };
}

const page = showDraft ? draftPage() : getPage("submission-instructions");

/**
 * Microsoft's condition for providing CMT free of charge, sent by Florent
 * Berthaut (CMT chair). Their rules: the exact wording, as plain text in a
 * paragraph, with no bold or italics, in the HTML source rather than added by
 * script, and never removed. It lives here rather than in the studio-editable
 * markdown so nobody can delete or reword it without knowing why it is there.
 * Keep it a single string so React adds nothing inside the paragraph.
 */
const CMT_ACKNOWLEDGMENT =
  "The Microsoft CMT service was used for managing the peer-reviewing process for this conference. This service was provided for free by Microsoft and they bore all expenses, including costs for Azure cloud services as well as for software development and support.";

export const metadata: Metadata = {
  title: page.title,
  // The intro may hold markdown links; a search snippet wants the words only.
  description: page.intro?.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
};

export default function Page() {
  return (
    <SimplePage
      page={page}
      cta={
        showDraft ? (
          <p className="max-w-2xl border-l-2 border-neon-or pl-4 text-[15px] leading-relaxed text-neon-or">
            Draft for the chairs to review. This version is only on the preview site; the
            public site still shows the previous page.
          </p>
        ) : undefined
      }
    >
      {links.submissions && (
        <div className="mt-14 border-t border-white/10 pt-10">
          <Button href={links.submissions} external>
            Go to the submission system
          </Button>
        </div>
      )}
      <p className="mt-16 max-w-2xl border-t border-white/10 pt-8 text-[13px] leading-relaxed text-brume">
        {CMT_ACKNOWLEDGMENT}
      </p>
    </SimplePage>
  );
}
