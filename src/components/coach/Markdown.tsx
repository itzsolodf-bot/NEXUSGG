import { Fragment, type ReactNode } from "react";

/** Tiny safe markdown renderer for coach messages: **bold**, *italic*, `code`, bullets, paragraphs. */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (/^(\*[^*]+\*|_[^_]+_)$/.test(p)) return <em key={i}>{p.slice(1, -1)}</em>;
    if (/^`[^`]+`$/.test(p)) return <code key={i} className="rounded bg-canvas px-1 text-lime">{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={`u${blocks.length}`}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>);
    list = [];
  };
  text.split("\n").forEach((line) => {
    const t = line.trim();
    const bullet = t.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
    if (bullet) list.push(bullet[1]);
    else {
      flush();
      if (t.startsWith("#")) blocks.push(<p key={`h${blocks.length}`}><strong>{inline(t.replace(/^#+\s*/, ""))}</strong></p>);
      else if (t) blocks.push(<p key={`p${blocks.length}`}>{inline(t)}</p>);
    }
  });
  flush();
  return <div className="prose-coach text-[15px] leading-relaxed text-[#dfe2ea]">{blocks}</div>;
}
