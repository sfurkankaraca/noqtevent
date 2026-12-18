import { Fragment, type ReactNode } from "react";
import Link from "next/link";

/**
 * Journal yazılarının gövdesi. Veritabanındaki sade markdown'ı (##, ###, -, 1., ---, **kalın**, [bağlantı](/yol))
 * HTML'e dökmeden React öğesine çevirir. Bazı yazılar \r\n ile kaydedilmiş, bazılarında başlık ile
 * paragraf arasında tek satır var; ikisi de burada düzelir.
 */

const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;
const linkCls = "underline decoration-1 underline-offset-4 transition-opacity hover:opacity-50";

function inline(text: string, bold = true): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (bold && part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={i} className="font-semibold">{inline(part.slice(2, -2), false)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith("/") && !href.startsWith("//")) return <Link key={i} href={href} className={linkCls}>{label}</Link>;
      if (/^https?:\/\//.test(href)) return <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>{label}</a>;
      return <Fragment key={i}>{label}</Fragment>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type Block =
  | { kind: "h2" | "h3" | "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "hr" };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    const bullet = line.match(/^[-*]\s+(.*)$/);
    const ordered = line.match(/^\d+[.)]\s+(.*)$/);
    const last = blocks[blocks.length - 1];
    if (!line) flush();
    else if (/^(-{3,}|\*{3,})$/.test(line)) { flush(); blocks.push({ kind: "hr" }); }
    else if (heading) { flush(); blocks.push({ kind: heading[1].length <= 2 ? "h2" : "h3", text: heading[2] }); }
    else if (bullet || ordered) {
      flush();
      const kind = bullet ? "ul" : "ol";
      const item = (bullet ?? ordered)![1];
      if (last && last.kind === kind && para.length === 0) last.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else para.push(line);
  }
  flush();
  return blocks;
}

export default function Markdown({ source }: { source: string }) {
  return (
    <div className="text-[17px] leading-[1.75] tracking-[0.01em] lg:text-[18px]">
      {parse(source).map((b, i) => {
        switch (b.kind) {
          case "h2":
            return <h2 key={i} className="mt-14 mb-5 text-[clamp(22px,1.9vw,30px)] leading-[1.25] tracking-[0.02em] first:mt-0">{inline(b.text)}</h2>;
          case "h3":
            return <h3 key={i} className="mt-10 mb-3 text-[19px] leading-snug font-medium first:mt-0 lg:text-[20px]">{inline(b.text)}</h3>;
          case "ul":
          case "ol": {
            const List = b.kind;
            return (
              <List key={i} className={`my-6 space-y-2.5 pl-5 marker:text-[#55555B] ${b.kind === "ul" ? "list-disc" : "list-decimal"}`}>
                {b.items.map((t, j) => <li key={j} className="pl-1.5">{inline(t)}</li>)}
              </List>
            );
          }
          case "hr":
            return <hr key={i} className="my-12 border-[#0E0E10]/15" />;
          default:
            return <p key={i} className="my-5 first:mt-0">{inline(b.text)}</p>;
        }
      })}
    </div>
  );
}
