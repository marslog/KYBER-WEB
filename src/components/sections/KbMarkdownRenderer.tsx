"use client";

import React, { useMemo, useState } from "react";
import { Check, ChevronRight, Copy, X } from "lucide-react";

const REF_DEF_LINE_RE =
  /^\[(img-[a-zA-Z0-9_-]+)\]:\s*(data:image\/[^\s]+|https?:\/\/[^\s]+|\/[^\s]+)\s*$/;

export interface KbHeadingTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export function stripImageDefinitions(raw: string): string {
  return raw
    .split("\n")
    .filter((line) => !REF_DEF_LINE_RE.test(line.trim()))
    .join("\n")
    .trimEnd();
}

export function parseContentAndImageRefs(raw: string): {
  bodyText: string;
  refs: Record<string, string>;
} {
  const refs: Record<string, string> = {};
  const bodyLines: string[] = [];

  for (const line of raw.split("\n")) {
    const m = line.trim().match(REF_DEF_LINE_RE);
    if (m) {
      refs[m[1].toLowerCase()] = m[2];
    } else {
      bodyLines.push(line);
    }
  }

  return {
    bodyText: bodyLines.join("\n").trimEnd(),
    refs,
  };
}

export function combineContentAndImageRefs(
  bodyText: string,
  refs: Record<string, string>,
): string {
  const trimmedBody = bodyText.trim();
  const usedEntries = Object.entries(refs).filter(([id]) => {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const usageRe = new RegExp(`!\\[[^\\]]*\\]\\[${escaped}\\]`, "i");
    return usageRe.test(trimmedBody);
  });

  if (usedEntries.length === 0) return trimmedBody;

  const refBlock = usedEntries.map(([id, url]) => `[${id}]: ${url}`).join("\n");
  return `${trimmedBody}\n\n${refBlock}`;
}

export function isSafeImageSrc(src: string): boolean {
  const s = src.trim();
  return (
    s.startsWith("https://") ||
    s.startsWith("http://") ||
    s.startsWith("/") ||
    /^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(s)
  );
}

export function getKbReadTime(content: string): string {
  const cleanText = stripImageDefinitions(content);
  const words = cleanText.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 180));
  return `${mins} min read`;
}

export function countPostImages(content: string): number {
  const matches = content.match(/!\[[^\]]*\](?:\([^)]+\)|\[[^\]]+\])/g);
  return matches ? matches.length : 0;
}

export function slugifyHeading(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\u0E00-\u0E7F\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base ? `sec-${index}-${base.slice(0, 48)}` : `sec-${index}`;
}

export function extractKbHeadings(content: string): KbHeadingTocItem[] {
  const { bodyText } = parseContentAndImageRefs(content);
  const lines = bodyText.split("\n");
  const toc: KbHeadingTocItem[] = [];
  let inCode = false;
  let headingCounter = 0;

  for (const line of lines) {
    if (line.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;

    if (line.startsWith("## ")) {
      const text = line.replace("## ", "").trim();
      if (text) {
        toc.push({
          id: slugifyHeading(text, headingCounter++),
          text,
          level: 2,
        });
      }
    } else if (line.startsWith("### ")) {
      const text = line.replace("### ", "").trim();
      if (text) {
        toc.push({
          id: slugifyHeading(text, headingCounter++),
          text,
          level: 3,
        });
      }
    }
  }

  return toc;
}

function renderInlineTokens(text: string): React.ReactNode {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] border border-[var(--border)] font-mono text-[12.5px] text-[#0a0a0a]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#ff5c00] underline hover:no-underline font-medium"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function KbMarkdownRenderer({
  content,
  extraRefs,
  fullPage = false,
}: {
  content: string;
  extraRefs?: Record<string, string>;
  fullPage?: boolean;
}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<{ src: string; alt: string } | null>(null);

  const handleCopyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sections = useMemo(() => {
    const { bodyText, refs } = parseContentAndImageRefs(content);
    const mergedRefs: Record<string, string> = { ...refs };
    if (extraRefs) {
      for (const [k, v] of Object.entries(extraRefs)) {
        mergedRefs[k.toLowerCase()] = v;
      }
    }

    const lines = bodyText.split("\n");
    const elements: Array<
      | { type: "h2"; id: string; content: string }
      | { type: "h3"; id: string; content: string }
      | { type: "p"; content: string }
      | { type: "code"; content: string; codeLang: string }
      | { type: "ulist"; items: string[] }
      | { type: "olist"; items: string[] }
      | { type: "image"; alt: string; src: string }
    > = [];

    let inCode = false;
    let codeBuffer: string[] = [];
    let codeLang = "";
    let ulistBuffer: string[] = [];
    let olistBuffer: string[] = [];
    let headingCounter = 0;

    const flushLists = () => {
      if (ulistBuffer.length > 0) {
        elements.push({ type: "ulist", items: [...ulistBuffer] });
        ulistBuffer = [];
      }
      if (olistBuffer.length > 0) {
        elements.push({ type: "olist", items: [...olistBuffer] });
        olistBuffer = [];
      }
    };

    const resolveImageLine = (trimmed: string): { alt: string; src: string } | null => {
      const refMatch = trimmed.match(/^!\[([^\]]*)\]\[([^\]]+)\]$/);
      if (refMatch) {
        const alt = refMatch[1].trim();
        const refId = refMatch[2].trim().toLowerCase();
        const resolved = mergedRefs[refId];
        if (resolved && isSafeImageSrc(resolved)) {
          return { alt, src: resolved };
        }
      }
      const inlineMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (inlineMatch) {
        const alt = inlineMatch[1].trim();
        const rawSrc = inlineMatch[2].trim();
        if (isSafeImageSrc(rawSrc)) {
          return { alt, src: rawSrc };
        }
      }
      return null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      if (line.startsWith("```")) {
        if (!inCode) {
          flushLists();
          inCode = true;
          codeLang = line.replace("```", "").trim();
          codeBuffer = [];
        } else {
          inCode = false;
          elements.push({
            type: "code",
            content: codeBuffer.join("\n"),
            codeLang,
          });
          codeBuffer = [];
        }
        continue;
      }

      if (inCode) {
        codeBuffer.push(line);
        continue;
      }

      const img = resolveImageLine(trimmed);
      if (img) {
        flushLists();
        elements.push({ type: "image", alt: img.alt, src: img.src });
        continue;
      }

      if (line.startsWith("## ")) {
        flushLists();
        const text = line.replace("## ", "").trim();
        elements.push({
          type: "h2",
          id: slugifyHeading(text, headingCounter++),
          content: text,
        });
      } else if (line.startsWith("### ")) {
        flushLists();
        const text = line.replace("### ", "").trim();
        elements.push({
          type: "h3",
          id: slugifyHeading(text, headingCounter++),
          content: text,
        });
      } else if (/^\s*[-*]\s+/.test(line)) {
        if (olistBuffer.length > 0) {
          elements.push({ type: "olist", items: [...olistBuffer] });
          olistBuffer = [];
        }
        ulistBuffer.push(line.replace(/^\s*[-*]\s+/, ""));
      } else if (/^\s*\d+\.\s+/.test(line)) {
        if (ulistBuffer.length > 0) {
          elements.push({ type: "ulist", items: [...ulistBuffer] });
          ulistBuffer = [];
        }
        olistBuffer.push(line.replace(/^\s*\d+\.\s+/, ""));
      } else if (trimmed.length > 0) {
        flushLists();
        elements.push({ type: "p", content: line });
      } else {
        flushLists();
      }
    }

    flushLists();
    if (inCode && codeBuffer.length > 0) {
      elements.push({ type: "code", content: codeBuffer.join("\n"), codeLang });
    }

    return elements;
  }, [content, extraRefs]);

  return (
    <>
      <div className={fullPage ? "space-y-5" : "space-y-4"}>
        {sections.map((el, idx) => {
          if (el.type === "h2") {
            return (
              <h2
                key={idx}
                id={el.id}
                className="scroll-mt-28 text-xl sm:text-2xl font-bold text-[var(--text)] pt-6 pb-2 border-b border-[var(--border)] flex items-center gap-2"
              >
                <ChevronRight className="w-5 h-5 text-[#ff5c00] shrink-0" />
                <span>{el.content}</span>
              </h2>
            );
          }
          if (el.type === "h3") {
            return (
              <h3
                key={idx}
                id={el.id}
                className="scroll-mt-28 text-base sm:text-lg font-semibold text-[var(--text)] pt-3"
              >
                {el.content}
              </h3>
            );
          }
          if (el.type === "ulist") {
            return (
              <ul
                key={idx}
                className={`list-disc list-inside space-y-2 pl-2 text-[var(--text)] ${
                  fullPage ? "text-[15px]" : "text-sm"
                }`}
              >
                {el.items.map((it, i) => (
                  <li key={i} className="leading-relaxed">
                    {renderInlineTokens(it)}
                  </li>
                ))}
              </ul>
            );
          }
          if (el.type === "olist") {
            return (
              <ol
                key={idx}
                className={`list-decimal list-inside space-y-2 pl-2 text-[var(--text)] ${
                  fullPage ? "text-[15px]" : "text-sm"
                }`}
              >
                {el.items.map((it, i) => (
                  <li key={i} className="leading-relaxed">
                    {renderInlineTokens(it)}
                  </li>
                ))}
              </ol>
            );
          }
          if (el.type === "image") {
            return (
              <figure
                key={idx}
                className="my-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] overflow-hidden shadow-sm"
              >
                <div
                  onClick={() => setZoomImage({ src: el.src, alt: el.alt })}
                  className="relative flex items-center justify-center bg-slate-950/5 p-3 sm:p-4 cursor-zoom-in group"
                  title="Click to enlarge image"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={el.src}
                    alt={el.alt || "Installation step screenshot"}
                    loading="lazy"
                    className={`${
                      fullPage ? "max-h-[640px]" : "max-h-[460px]"
                    } w-auto max-w-full rounded-xl border border-[var(--border)] bg-white object-contain transition-transform duration-200 group-hover:scale-[1.005]`}
                  />
                </div>
                {el.alt && (
                  <figcaption className="px-4 py-2.5 text-xs text-[var(--text-secondary)] border-t border-[var(--border)] bg-white flex items-center justify-between gap-2">
                    <span className="font-medium">{el.alt}</span>
                    <span className="text-[11px] text-[var(--text-muted)] shrink-0 print:hidden">
                      Click image to zoom
                    </span>
                  </figcaption>
                )}
              </figure>
            );
          }
          if (el.type === "code") {
            const codeId = `code-block-${idx}`;
            const isCopied = copiedId === codeId;
            return (
              <div
                key={idx}
                className="relative my-4 rounded-xl border border-slate-800 bg-slate-950 text-slate-100 overflow-hidden text-xs sm:text-[13px] font-mono shadow-inner"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-400">
                  <span>{el.codeLang || "bash / config"}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(el.content, codeId)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer print:hidden"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 sm:p-5 overflow-x-auto leading-relaxed">
                  <code>{el.content}</code>
                </pre>
              </div>
            );
          }
          return (
            <p
              key={idx}
              className={`${
                fullPage ? "text-[15px]" : "text-sm"
              } text-[var(--text)] leading-relaxed`}
            >
              {renderInlineTokens(el.content)}
            </p>
          );
        })}
      </div>

      {/* Click-to-Zoom Lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 cursor-zoom-out print:hidden"
          onClick={() => setZoomImage(null)}
        >
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/25 transition cursor-pointer"
            aria-label="Close enlarged image"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={zoomImage.src}
            alt={zoomImage.alt || "Enlarged screenshot"}
            className="max-w-[95vw] max-h-[86vh] rounded-xl object-contain shadow-2xl bg-white"
            onClick={(e) => e.stopPropagation()}
          />
          {zoomImage.alt && (
            <p className="mt-3 text-xs sm:text-sm text-white/90 font-medium text-center max-w-2xl">
              {zoomImage.alt}
            </p>
          )}
        </div>
      )}
    </>
  );
}
