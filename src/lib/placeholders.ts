import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { validateMarkdocMarkdown } from "@/lib/markdoc";

/** Writing behind the live essay, relative to the project root. `compressed-essay/` (/original) is left out. */
const sources = [
  "src/content/introduction.md",
  "src/content/sections",
  "src/content/draft-opening.md",
  "src/content/settings.yaml",
  "src/content/version-log",
];

// {diagram}-style notes (not `{% %}` Markdoc tags), <ontological?> / <>, and [PLACEHOLDER: …].
const placeholderPattern = /\{(?!%)[^{}\n]*\}|\\?<(?:[^<>\n]{0,40}\?)?>|\[PLACEHOLDER[^\]\n]*\]/g;
const frontmatterPattern = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const contextLength = 160;

export interface Placeholder {
  file: string;
  line: number;
  offset: number;
  token: string;
  revision: string;
  /** Frontmatter/YAML key. When set, saving replaces the whole field value. */
  field: string | null;
  before: string;
  after: string;
}

async function listFiles(): Promise<string[]> {
  const files = await Promise.all(
    sources.map(async (source) => {
      if (path.extname(source)) return [source];
      const names = await readdir(path.join(process.cwd(), source));
      return names
        .filter((name) => name.endsWith(".md") && !name.startsWith("."))
        .sort()
        .map((name) => `${source}/${name}`);
    }),
  );
  return files.flat();
}

async function readSource(file: string) {
  const text = await readFile(path.join(process.cwd(), file), "utf8");
  const revision = createHash("sha256").update(text).digest("hex");
  const bodyStart = file.endsWith(".yaml")
    ? text.length
    : (text.match(frontmatterPattern)?.[0].length ?? 0);
  return { text, revision, bodyStart };
}

export async function findPlaceholders(): Promise<Placeholder[]> {
  const found = await Promise.all(
    (await listFiles()).map(async (file) => {
      const { text, revision, bodyStart } = await readSource(file);
      return Array.from(text.matchAll(placeholderPattern), (match): Placeholder => {
        const offset = match.index;
        const end = offset + match[0].length;
        const lineStart = text.lastIndexOf("\n", offset) + 1;
        const newline = text.indexOf("\n", end);
        const lineEnd = newline === -1 ? text.length : newline;
        const field =
          offset < bodyStart ? (text.slice(lineStart, offset).match(/^(\w+):/)?.[1] ?? null) : null;
        return {
          file,
          line: text.slice(0, offset).split("\n").length,
          offset,
          token: match[0],
          revision,
          field,
          before: field ? "" : text.slice(Math.max(lineStart, offset - contextLength), offset),
          after: field ? "" : text.slice(end, Math.min(lineEnd, end + contextLength)),
        };
      });
    }),
  );
  return found.flat();
}

async function storeImage(file: string, image: File): Promise<string> {
  const slug = path.basename(file, ".md");
  const name = `${Date.now()}-${image.name.replace(/[^a-zA-Z0-9._-]+/g, "-")}`;
  const directory = path.join(process.cwd(), "public/images/sections", slug);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, name), Buffer.from(await image.arrayBuffer()), {
    flag: "wx",
  });
  return `![](/images/sections/${slug}/${name})`;
}

export async function replacePlaceholder(
  target: { file: string; offset: number; token: string; revision: string },
  value: string,
  image: File | null,
): Promise<void> {
  const { file, offset, token, revision } = target;
  // Only files the scanner lists can be written.
  if (!(await listFiles()).includes(file)) {
    throw new Error("Unknown file.");
  }

  const source = await readSource(file);
  const { text, bodyStart } = source;
  if (source.revision !== revision || text.slice(offset, offset + token.length) !== token) {
    throw new Error("The file changed since this page loaded. Copy your text, then reload.");
  }

  const replacement = value.replace(/\r\n?/g, "\n");
  let next: string;

  if (offset < bodyStart || file.endsWith(".yaml")) {
    if (image) throw new Error("Images can only be added to body text.");
    const lineStart = text.lastIndexOf("\n", offset) + 1;
    const newline = text.indexOf("\n", offset);
    const lineEnd = newline === -1 ? text.length : newline;
    const key = text.slice(lineStart, offset).match(/^(\w+):/)?.[1];
    if (!key) throw new Error("This field spans several lines; edit the file directly.");
    // A JSON string is a valid double-quoted YAML scalar, so quotes and newlines are safe.
    next = `${text.slice(0, lineStart)}${key}: ${JSON.stringify(replacement)}${text.slice(lineEnd)}`;
  } else {
    const inserted = image
      ? [replacement, await storeImage(file, image)].filter(Boolean).join("\n\n")
      : replacement;
    next = text.slice(0, offset) + inserted + text.slice(offset + token.length);
    const errors = validateMarkdocMarkdown(next.slice(bodyStart));
    if (errors.length > 0) throw new Error(errors.join(" "));
  }

  const destination = path.join(process.cwd(), file);
  const temporary = `${destination}.${process.pid}.tmp`;
  await writeFile(temporary, next);
  await rename(temporary, destination);
}
