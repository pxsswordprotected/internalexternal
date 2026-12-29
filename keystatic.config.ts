import { collection, config, fields, singleton } from "@keystatic/core";

const richText = (label: string) =>
  fields.markdoc({
    label,
    extension: "md",
    options: {
      image: {
        directory: "public/images/sections",
        publicPath: "/images/sections/",
      },
    },
  });

export default config({
  storage: { kind: "local" },
  ui: { brand: { name: "Internal, then External" } },
  collections: {
    sections: collection({
      label: "Essay sections",
      slugField: "title",
      path: "src/content/sections/*",
      columns: ["sectionNumber"],
      format: { contentField: "content" },
      schema: {
        title: fields.slug({ name: { label: "Title" } }),
        sectionNumber: fields.text({ label: "Section number" }),
        parentNumber: fields.text({
          label: "Parent section number",
          description: "Leave blank for a top-level section.",
        }),
        summary: fields.text({
          label: "Homepage summary",
          multiline: true,
        }),
        tldr: fields.text({
          label: "TL;DR",
          description: "Shown under the subsection heading on the homepage. Leave blank for none.",
          multiline: true,
        }),
        draft: fields.checkbox({
          label: "Rough draft",
          defaultValue: true,
        }),
        incomplete: fields.checkbox({
          label: "Mark as incomplete",
          description:
            "Shows an alert icon and a note next to the title that the section is outdated and needs a rewrite.",
          defaultValue: false,
        }),
        content: richText("Section text"),
      },
    }),
    versionLog: collection({
      label: "Version log",
      slugField: "version",
      path: "src/content/version-log/*",
      format: { contentField: "content" },
      schema: {
        version: fields.slug({ name: { label: "Version" } }),
        date: fields.date({ label: "Release date", description: "Leave blank for none." }),
        content: richText("Version notes"),
      },
    }),
  },
  singletons: {
    settings: singleton({
      label: "Site settings",
      path: "src/content/settings",
      schema: {
        siteTitle: fields.text({ label: "Site title" }),
        siteSubtitle: fields.text({ label: "Site subtitle" }),
        author: fields.text({ label: "Author" }),
        publicationDate: fields.text({ label: "Publication date" }),
        pdfUrl: fields.url({ label: "Full essay PDF URL" }),
      },
    }),
    introduction: singleton({
      label: "Introduction page",
      path: "src/content/introduction",
      format: { contentField: "content" },
      schema: {
        title: fields.text({ label: "Page title" }),
        content: richText("Introduction text"),
      },
    }),
    draftOpening: singleton({
      label: "Unplaced opening draft",
      path: "src/content/draft-opening",
      format: { contentField: "content" },
      schema: {
        title: fields.text({ label: "Placement note" }),
        content: richText("Original unnumbered text"),
      },
    }),
  },
});
