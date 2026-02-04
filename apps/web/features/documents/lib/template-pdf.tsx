import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  page: {
    padding: 50,
    fontSize: 12,
    fontFamily: "Helvetica",
    lineHeight: 1.5,
  },
  title: {
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    marginBottom: 16,
    textAlign: "center",
  },
  heading1: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    marginTop: 16,
    marginBottom: 8,
  },
  heading2: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    marginTop: 12,
    marginBottom: 6,
  },
  heading3: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginTop: 10,
    marginBottom: 4,
  },
  paragraph: {
    marginBottom: 8,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
  },
  italic: {
    fontFamily: "Helvetica-Oblique",
  },
  boldItalic: {
    fontFamily: "Helvetica-BoldOblique",
  },
  listItem: {
    flexDirection: "row",
    marginBottom: 4,
    paddingLeft: 16,
  },
  listBullet: {
    width: 16,
  },
  listContent: {
    flex: 1,
  },
  hr: {
    borderBottomWidth: 1,
    borderBottomColor: "#cccccc",
    marginTop: 12,
    marginBottom: 12,
  },
});

// ---------------------------------------------------------------------------
// Simple HTML → React-PDF node converter
// ---------------------------------------------------------------------------

interface PdfNode {
  type: "text" | "element";
  tag?: string;
  text?: string;
  children?: PdfNode[];
}

/**
 * Minimal HTML parser that converts HTML to a simple AST.
 * Handles the tags typically produced by Tiptap: p, h1-h3, strong, em, ul, ol, li, br, hr.
 */
function parseHtml(html: string): PdfNode[] {
  const nodes: PdfNode[] = [];

  // Normalize whitespace and strip wrapper tags
  let content = html.replace(/\n/g, " ").trim();

  // Process the HTML by splitting on tags
  const tagRegex = /<(\/?)(\w+)([^>]*)>/g;
  const stack: PdfNode[] = [];
  let current: PdfNode = { type: "element", tag: "root", children: [] };
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(content)) !== null) {
    // Capture text before this tag
    const textBefore = content.slice(lastIndex, match.index).trim();
    if (textBefore) {
      // Decode basic HTML entities
      const decoded = textBefore
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, " ");
      current.children!.push({ type: "text", text: decoded });
    }
    lastIndex = match.index + match[0].length;

    const isClosing = match[1] === "/";
    const tag = match[2].toLowerCase();

    if (isClosing) {
      // Pop from stack
      if (stack.length > 0) {
        const parent = stack.pop()!;
        parent.children!.push(current);
        current = parent;
      }
    } else if (tag === "br") {
      current.children!.push({ type: "text", text: "\n" });
    } else if (tag === "hr") {
      current.children!.push({
        type: "element",
        tag: "hr",
        children: [],
      });
    } else {
      // Opening tag — push current and create new node
      stack.push(current);
      current = { type: "element", tag, children: [] };
    }
  }

  // Remaining text after last tag
  const remaining = content.slice(lastIndex).trim();
  if (remaining) {
    const decoded = remaining
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");
    current.children!.push({ type: "text", text: decoded });
  }

  // Unwind remaining stack
  while (stack.length > 0) {
    const parent = stack.pop()!;
    parent.children!.push(current);
    current = parent;
  }

  return current.children ?? [];
}

/**
 * Convert PdfNode AST to React-PDF elements.
 */
function renderNode(node: PdfNode, key: number): React.ReactElement | string | null {
  if (node.type === "text") {
    return node.text ?? "";
  }

  const children = (node.children ?? []).map((child, i) =>
    renderNode(child, i),
  );

  switch (node.tag) {
    case "h1":
      return (
        <Text key={key} style={styles.heading1}>
          {children}
        </Text>
      );
    case "h2":
      return (
        <Text key={key} style={styles.heading2}>
          {children}
        </Text>
      );
    case "h3":
      return (
        <Text key={key} style={styles.heading3}>
          {children}
        </Text>
      );
    case "p":
      return (
        <Text key={key} style={styles.paragraph}>
          {children}
        </Text>
      );
    case "strong":
    case "b":
      return (
        <Text key={key} style={styles.bold}>
          {children}
        </Text>
      );
    case "em":
    case "i":
      return (
        <Text key={key} style={styles.italic}>
          {children}
        </Text>
      );
    case "ul":
    case "ol":
      return <View key={key}>{children}</View>;
    case "li":
      return (
        <View key={key} style={styles.listItem}>
          <Text style={styles.listBullet}>•</Text>
          <Text style={styles.listContent}>{children}</Text>
        </View>
      );
    case "hr":
      return <View key={key} style={styles.hr} />;
    case "br":
      return <Text key={key}>{"\n"}</Text>;
    case "div":
    case "span":
    case "section":
      return <View key={key}>{children}</View>;
    default:
      // Unknown tags: just render children as text
      return (
        <Text key={key} style={styles.paragraph}>
          {children}
        </Text>
      );
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

interface TemplatePdfProps {
  title: string;
  htmlContent: string;
}

/**
 * Create a React-PDF Document element from filled HTML template content.
 * Used by the generateFromTemplate server action.
 */
export function createTemplatePdf({
  title,
  htmlContent,
}: TemplatePdfProps): React.ReactElement {
  const nodes = parseHtml(htmlContent);
  const pdfElements = nodes.map((node, i) => renderNode(node, i));

  return (
    <Document title={title} author="Poultry Pro HR">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{title}</Text>
        {pdfElements}
      </Page>
    </Document>
  );
}
