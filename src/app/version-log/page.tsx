import type { Metadata } from "next";
import { BackToReadingLink } from "@/components/back-to-reading-link";
import { MarkdocContent } from "@/components/markdoc-content";
import { getVersionLog } from "@/lib/content";

export const metadata: Metadata = {
  title: "Version log",
};

// UTC on both ends, so the stored YYYY-MM-DD never shifts by a day.
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export default async function VersionLogPage() {
  const versions = await getVersionLog();

  return (
    <main id="main-content" className="page-shell continuous-essay version-log">
      <article>
        <BackToReadingLink />
        {versions.map(({ slug, entry }) => (
          <section key={slug} id={`version-${slug}`} className="version-log__entry">
            <h2>Version {entry.version}</h2>
            {entry.date ? (
              <p className="version-log__date">
                <time dateTime={entry.date}>{dateFormat.format(new Date(entry.date))}</time>
              </p>
            ) : null}
            <MarkdocContent content={entry.content} />
            <hr className="version-log__divider" />
          </section>
        ))}
      </article>
    </main>
  );
}
