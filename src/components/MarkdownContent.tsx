import React from "react";

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex =
    /(!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    if (match[2] !== undefined && match[3] !== undefined) {
      parts.push(
        <img
          key={key++}
          src={match[3]}
          alt={match[2] || "blog image"}
          className="my-6 w-full rounded-md border border-[#E5E5E5] dark:border-[#26262a]"
        />
      );
    } else if (match[4] !== undefined && match[5] !== undefined) {
      parts.push(
        <a
          key={key++}
          href={match[5]}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 hover:text-black dark:hover:text-white"
        >
          {match[4]}
        </a>
      );
    } else if (match[6] !== undefined) {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.85em]"
        >
          {match[6]}
        </code>
      );
    } else if (match[7] !== undefined) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#1a1c1c] dark:text-[#f0f0f2]">
          {match[7]}
        </strong>
      );
    } else if (match[8] !== undefined) {
      parts.push(
        <em key={key++} className="italic">
          {match[8]}
        </em>
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export default function MarkdownContent({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <pre
          key={key++}
          className="my-5 p-4 rounded-md bg-zinc-100 dark:bg-zinc-900 overflow-x-auto font-mono text-xs leading-relaxed"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      i++;
      continue;
    }

    // Standalone image line
    const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      elements.push(
        <figure key={key++} className="my-6">
          <img
            src={imgMatch[2]}
            alt={imgMatch[1] || "blog image"}
            className="w-full rounded-md border border-[#E5E5E5] dark:border-[#26262a]"
          />
          {imgMatch[1] && (
            <figcaption className="mt-2 text-center font-mono text-xs text-[#5e5e5e] dark:text-[#9e9ea6]">
              {imgMatch[1]}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Headings
    if (line.startsWith("### ")) {
      elements.push(
        <h3
          key={key++}
          className="mt-7 mb-2 font-serif text-xl text-[#1a1c1c] dark:text-[#f0f0f2]"
        >
          {renderInline(line.slice(4))}
        </h3>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={key++}
          className="mt-8 mb-3 font-serif text-2xl text-[#1a1c1c] dark:text-[#f0f0f2]"
        >
          {renderInline(line.slice(3))}
        </h2>
      );
      i++;
      continue;
    }
    if (line.startsWith("# ")) {
      elements.push(
        <h1
          key={key++}
          className="mt-8 mb-4 font-serif text-3xl text-[#1a1c1c] dark:text-[#f0f0f2]"
        >
          {renderInline(line.slice(2))}
        </h1>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      elements.push(
        <blockquote
          key={key++}
          className="my-4 pl-4 border-l-2 border-[#d0d0d5] dark:border-[#26262a] italic text-[#5e5e5e] dark:text-[#9e9ea6]"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      i++;
      continue;
    }

    // List item
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))
      ) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <ul key={key++} className="my-4 list-disc pl-5 space-y-1.5">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Empty line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Paragraph
    elements.push(
      <p key={key++} className="my-4 leading-relaxed">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return (
    <div className="text-[15px] text-[#1a1c1c] dark:text-[#f0f0f2]">
      {elements}
    </div>
  );
}
