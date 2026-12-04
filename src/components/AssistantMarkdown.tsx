import type { ReactNode } from "react";

interface AssistantMarkdownProps {
  text: string;
  isDark: boolean;
}

const splitTableRow = (line: string) =>
  line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());

const isTableDelimiter = (line: string) => {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
};

const safeHref = (href: string) => {
  const value = href.trim();
  if (/^(https?:|mailto:)/i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (value.startsWith("#")) return value;
  return null;
};

const renderInline = (value: string, dark: boolean, prefix: string): ReactNode[] => {
  const tokenPattern = /(`[^`]*`|\[[^\]]+\]\([^)]+\]|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\n]+\*|_[^_\n]+_)/g;
  const output: ReactNode[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = tokenPattern.exec(value)) !== null) {
    if (match.index > cursor) output.push(value.slice(cursor, match.index));
    const token = match[0];
    const key = `${prefix}-${index++}`;

    if (token.startsWith("`")) {
      output.push(
        <code key={key} className={`rounded px-1 py-0.5 font-mono text-[0.92em] ${dark ? "bg-black/25 text-amber-200" : "bg-black/[0.06] text-rose-700"}`}>
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const href = safeHref(linkMatch[2]);
        if (href) {
          output.push(
            <a key={key} href={href} target={/^https?:/i.test(href) ? "_blank" : undefined} rel="noopener noreferrer" className={`underline underline-offset-2 ${dark ? "text-sky-300" : "text-blue-700"}`}>
              {renderInline(linkMatch[1], dark, key)}
            </a>,
          );
        } else {
          output.push(linkMatch[1]);
        }
      } else {
        output.push(token);
      }
    } else if (token.startsWith("**") || token.startsWith("__")) {
      output.push(<strong key={key} className="font-semibold">{renderInline(token.slice(2, -2), dark, key)}</strong>);
    } else if (token.startsWith("~~")) {
      output.push(<del key={key}>{renderInline(token.slice(2, -2), dark, key)}</del>);
    } else {
      output.push(<em key={key}>{renderInline(token.slice(1, -1), dark, key)}</em>);
    }
    cursor = match.index + token.length;
  }

  if (cursor < value.length) output.push(value.slice(cursor));
  return output;
};

const AssistantMarkdown = ({ text, isDark }: AssistantMarkdownProps) => {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const elements: ReactNode[] = [];
  let index = 0;
  let key = 0;
  const headingColor = isDark ? "text-white/95" : "text-gray-900";
  const borderColor = isDark ? "border-white/15" : "border-gray-300";
  const tableHeader = isDark ? "bg-white/[0.08] text-white/95" : "bg-gray-200/80 text-gray-800";
  const tableRowA = isDark ? "bg-white/[0.025]" : "bg-white/5";
  const tableRowB = isDark ? "bg-white/[0.06]" : "bg-black/[0.025]";

  const inline = (value: string, prefix: string) => renderInline(value, isDark, prefix);
  const isHeading = (line: string) => /^\s{0,3}#{1,6}\s+/.test(line);
  const isFence = (line: string) => /^\s{0,3}(```|~~~)/.test(line);
  const isList = (line: string) => /^\s{0,3}(?:[-+*]|\d+[.)])\s+/.test(line);
  const isQuote = (line: string) => /^\s{0,3}>/.test(line);
  const isRule = (line: string) => /^\s{0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line);
  const isBlockStart = (line: string) => isHeading(line) || isFence(line) || isList(line) || isQuote(line) || isRule(line);

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed) {
      index++;
      continue;
    }

    const fenceMatch = /^\s{0,3}(```|~~~)(.*)$/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const language = fenceMatch[2].trim().split(/\s+/)[0];
      const closingFence = new RegExp(`^\\s{0,3}(?:${marker}){3,}\\s*$`);
      const codeLines: string[] = [];
      index++;
      while (index < lines.length && !closingFence.test(lines[index])) {
        codeLines.push(lines[index++]);
      }
      if (index < lines.length) index++;
      elements.push(
        <div key={`block-${key++}`} className={`my-2 min-w-0 overflow-hidden rounded-lg border ${borderColor} ${isDark ? "bg-black/20" : "bg-gray-50"}`}>
          {language && <div className={`border-b px-2 py-1 font-mono text-[10px] ${borderColor} ${isDark ? "text-white/45" : "text-gray-500"}`}>{language}</div>}
          <pre className="max-w-full overflow-x-auto p-2 text-[11px] leading-relaxed"><code className="font-mono">{codeLines.join("\n")}</code></pre>
        </div>,
      );
      continue;
    }

    const headingMatch = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const className = `${headingColor} font-semibold ${level <= 2 ? "mt-3 mb-1 text-sm" : "mt-2 mb-1 text-xs"}`;
      const content = inline(headingMatch[2], `heading-${key}`);
      const headingKey = `block-${key++}`;
      const heading = level === 1 ? <h1 key={headingKey} className={`${className} text-base`}>{content}</h1>
        : level === 2 ? <h2 key={headingKey} className={`${className} text-sm`}>{content}</h2>
          : level === 3 ? <h3 key={headingKey} className={className}>{content}</h3>
            : level === 4 ? <h4 key={headingKey} className={className}>{content}</h4>
              : level === 5 ? <h5 key={headingKey} className={className}>{content}</h5>
                : <h6 key={headingKey} className={className}>{content}</h6>;
      elements.push(heading);
      index++;
      continue;
    }

    if (isRule(line)) {
      elements.push(<hr key={`block-${key++}`} className={`my-2 ${borderColor}`} />);
      index++;
      continue;
    }

    if (isQuote(line)) {
      const quoteLines: string[] = [];
      while (index < lines.length && isQuote(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s{0,3}> ?/, ""));
        index++;
      }
      elements.push(
        <blockquote key={`block-${key++}`} className={`my-2 border-l-2 pl-2 ${borderColor} ${isDark ? "text-white/65" : "text-gray-600"}`}>
          {quoteLines.map((quoteLine, quoteIndex) => <p key={quoteIndex} className="my-1">{inline(quoteLine, `quote-${key}-${quoteIndex}`)}</p>)}
        </blockquote>,
      );
      continue;
    }

    if (index + 1 < lines.length && trimmed.includes("|") && isTableDelimiter(lines[index + 1])) {
      const headers = splitTableRow(line);
      const alignments = splitTableRow(lines[index + 1]).map((cell) => cell.startsWith(":") ? (cell.endsWith(":") ? "center" : "left") : cell.endsWith(":") ? "right" : "left");
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && lines[index].trim().includes("|")) {
        rows.push(splitTableRow(lines[index]));
        index++;
      }
      elements.push(
        <div key={`block-${key++}`} className={`my-2 max-w-full overflow-x-auto rounded-lg border ${borderColor}`}>
          <table className="w-full border-collapse text-left text-[11px]">
            <thead><tr className={tableHeader}>
              {headers.map((header, cellIndex) => <th key={cellIndex} style={{ textAlign: alignments[cellIndex] as "left" | "center" | "right" }} className={`border px-2 py-1 font-semibold ${borderColor}`}>{inline(header, `th-${key}-${cellIndex}`)}</th>)}
            </tr></thead>
            <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex} className={rowIndex % 2 === 0 ? tableRowA : tableRowB}>
              {headers.map((_, cellIndex) => <td key={cellIndex} style={{ textAlign: alignments[cellIndex] as "left" | "center" | "right" }} className={`border px-2 py-1 align-top ${borderColor}`}>{inline(row[cellIndex] ?? "", `td-${key}-${rowIndex}-${cellIndex}`)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (isList(line)) {
      const ordered = /^\s{0,3}\d+[.)]\s+/.test(line);
      const listItems: string[] = [];
      while (index < lines.length && isList(lines[index]) && /^\s{0,3}\d+[.)]\s+/.test(lines[index]) === ordered) {
        listItems.push(lines[index].replace(/^\s{0,3}(?:[-+*]|\d+[.)])\s+/, ""));
        index++;
      }
      const ListTag = ordered ? "ol" : "ul";
      elements.push(
        <ListTag key={`block-${key++}`} className={`my-1 space-y-0.5 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}>
          {listItems.map((item, itemIndex) => {
            const task = /^\[([ xX])\]\s*(.*)$/.exec(item);
            return <li key={itemIndex} className="pl-0.5">{task && <span className={`mr-1 ${isDark ? "text-white/60" : "text-gray-500"}`}>{task[1].toLowerCase() === "x" ? "☑" : "☐"}</span>}{inline(task ? task[2] : item, `list-${key}-${itemIndex}`)}</li>;
          })}
        </ListTag>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() && !(index + 1 < lines.length && lines[index].trim().includes("|") && isTableDelimiter(lines[index + 1])) && !isBlockStart(lines[index])) {
      paragraph.push(lines[index]);
      index++;
    }
    if (paragraph.length === 0) {
      paragraph.push(lines[index]);
      index++;
    }
    elements.push(
      <p key={`block-${key++}`} className={`my-1 whitespace-normal leading-relaxed ${isDark ? "text-white/85" : "text-gray-800"}`}>
        {paragraph.map((paragraphLine, lineIndex) => {
          const hardBreak = / {2,}$/.test(paragraphLine);
          return <span key={lineIndex}>{lineIndex > 0 && " "}{inline(paragraphLine.trimEnd(), `paragraph-${key}-${lineIndex}`)}{hardBreak && <br />}</span>;
        })}
      </p>,
    );
  }

  return <div className="assistant-markdown min-w-0 break-words">{elements}</div>;
};

export default AssistantMarkdown;
