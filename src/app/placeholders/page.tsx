import type { Metadata } from "next";
import { connection } from "next/server";
import { findPlaceholders, type Placeholder } from "@/lib/placeholders";
import { PlaceholderItem } from "./placeholder-item";

export const metadata: Metadata = {
  title: "Placeholders",
  robots: { index: false, follow: false },
};

export default async function PlaceholdersPage() {
  await connection();
  const placeholders = await findPlaceholders();
  const groups: [string, Placeholder[]][] = [
    ["In the text", placeholders.filter((item) => !item.field)],
    ["Summaries, titles, and settings", placeholders.filter((item) => item.field)],
  ];

  return (
    <main id="main-content" className="page-shell editor-index">
      <header className="editor-index__header">
        <p className="eyebrow">Browser editor</p>
        <h1>Placeholders</h1>
        <p>{placeholders.length} left. Click one, type its replacement, save.</p>
      </header>

      {groups.map(([title, items]) => (
        <section className="editor-section-group" key={title}>
          <h2>
            {title} ({items.length})
          </h2>
          <ul className="editor-section-list">
            {items.map((item) => (
              <PlaceholderItem key={`${item.file}:${item.offset}:${item.token}`} placeholder={item} />
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
