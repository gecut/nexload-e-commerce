import type { Article, Product } from "@/generated/payload-types";

import type { SourceBlogBlock } from "./source-data";

type RichTextDocument = NonNullable<Product["description"]>;
type RichTextNode = RichTextDocument["root"]["children"][number];

function textNode(text: string) {
  return {
    detail: 0,
    format: 0,
    mode: "normal",
    style: "",
    text,
    type: "text",
    version: 1,
  };
}

function paragraph(text: string): RichTextNode {
  return {
    children: [textNode(text)],
    direction: "rtl",
    format: "",
    indent: 0,
    textFormat: 0,
    textStyle: "",
    type: "paragraph",
    version: 1,
  };
}

/** The editor has two sizes of headings, so a deeper one of the source becomes the smaller of them. */
function heading(text: string, level: number): RichTextNode {
  return {
    children: [textNode(text)],
    direction: "rtl",
    format: "",
    indent: 0,
    tag: level === 2 ? "h2" : "h3",
    type: "heading",
    version: 1,
  };
}

function quote(text: string): RichTextNode {
  return {
    children: [textNode(text)],
    direction: "rtl",
    format: "",
    indent: 0,
    type: "quote",
    version: 1,
  };
}

export function richTextFromParagraphs(paragraphs: string[]): RichTextDocument {
  return richTextDocument(paragraphs.map(paragraph));
}

export function richTextFromBlogBlocks(
  blocks: SourceBlogBlock[],
): Article["content"] {
  const children: RichTextNode[] = [];

  for (const block of blocks) {
    if (block.type === "paragraph") children.push(paragraph(block.text));
    if (block.type === "heading") children.push(heading(block.text, block.level));
    if (block.type === "checklist") {
      if (block.title) children.push(heading(block.title, 3));
      children.push(...block.items.map((item) => paragraph(`• ${item}`)));
    }
    if (block.type === "callout") {
      if (block.title) children.push(heading(block.title, 3));
      children.push(paragraph(block.text));
    }
    if (block.type === "image") {
      children.push(paragraph(block.caption ?? block.alt));
    }
    if (block.type === "quote") {
      const attribution = block.attribution ? ` — ${block.attribution}` : "";
      children.push(quote(`${block.text}${attribution}`));
    }
  }

  return richTextDocument(children);
}

function richTextDocument(children: RichTextNode[]): RichTextDocument {
  return {
    root: {
      children,
      direction: "rtl",
      format: "",
      indent: 0,
      type: "root",
      version: 1,
    },
  };
}
