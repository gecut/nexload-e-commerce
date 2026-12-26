import type { FieldHook } from "payload";

export const headingSizes = ["h2", "h3"] as const;

type TextNode = { children?: unknown; tag?: unknown; type?: unknown };

const isNode = (value: unknown): value is TextNode => typeof value === "object" && value !== null;

const knownSizes: ReadonlySet<unknown> = new Set(headingSizes);

/** The same list when nothing in it changes. */
function withKnownSizesIn(nodes: unknown[]): unknown[] {
  const next = nodes.map(withKnownSizes);

  return next.some((node, index) => node !== nodes[index]) ? next : nodes;
}

/** The same node when nothing in it changes, so that a save without a change stays one. */
function withKnownSizes(node: unknown): unknown {
  if (!isNode(node)) return node;

  let next = node;

  if (node.type === "heading" && !knownSizes.has(node.tag)) next = { ...next, tag: "h3" };
  if (Array.isArray(node.children)) {
    const children = withKnownSizesIn(node.children);

    if (children !== node.children) next = { ...next, children };
  }

  return next;
}

/**
 * An older editor offered more sizes of headings, and the validation refuses each of them. The panel already draws such
 * a heading as the smaller of the two sizes, so it is stored as that. Nothing else in the text is repaired here.
 */
export const keepHeadingSizes: FieldHook = ({ value }) => {
  const text: unknown = value;

  if (typeof text !== "object" || text === null || !("root" in text)) return text;

  const root = withKnownSizes(text.root);

  return root === text.root ? text : { ...text, root };
};
