"use client"

import * as React from "react"

/**
 * Minimal markdown renderer for chat bubbles (Module 18 revision).
 * Deliberately dependency-free: handles the subset models actually emit —
 * paragraphs, **bold**, *italic*, `code`, [links](url), lists, blockquotes,
 * headings, horizontal rules. Everything is parsed to React elements (never
 * dangerouslySetInnerHTML), so model output can't inject markup.
 */

const INLINE_RE =
  /(\*\*[^*]+?\*\*|\*[^*\n]+?\*|_[^_\n]+?_|\`[^\`\n]+?\`|\[[^\]]+?\]\([^)\s]+?\))/g

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  let last = 0
  let m: RegExpExecArray | null
  INLINE_RE.lastIndex = 0
  let i = 0
  while ((m = INLINE_RE.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const token = m[0]
    const k = `${keyPrefix}-${i++}`
    if (token.startsWith("**")) {
      parts.push(<strong key={k}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith("*") || token.startsWith("_")) {
      parts.push(<em key={k}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith("`")) {
      parts.push(
        <code
          key={k}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      )
    } else {
      const link = /^\[([^\]]+?)\]\(([^)\s]+?)\)$/.exec(token)
      if (link) {
        const [, label, href] = link
        const safe =
          href.startsWith("http://") ||
          href.startsWith("https://") ||
          href.startsWith("mailto:")
        parts.push(
          safe ? (
            <a
              key={k}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              {label}
            </a>
          ) : (
            <span key={k}>{label}</span>
          )
        )
      } else {
        parts.push(token)
      }
    }
    last = m.index + token.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

export function MarkdownText({ text }: { text: string }) {
  const blocks = React.useMemo(() => {
    const lines = text.replace(/\r\n/g, "\n").split("\n")
    const out: React.ReactNode[] = []
    let i = 0
    let key = 0

    const isBlank = (s: string) => s.trim() === ""
    const ulRe = /^\s*[-*•]\s+(.*)$/
    const olRe = /^\s*\d+[.)]\s+(.*)$/

    while (i < lines.length) {
      const line = lines[i]
      if (isBlank(line)) {
        i++
        continue
      }

      // Fenced code block
      if (/^```/.test(line.trim())) {
        const buf: string[] = []
        i++
        while (i < lines.length && !/^```/.test(lines[i].trim())) {
          buf.push(lines[i])
          i++
        }
        i++ // closing fence (if present)
        out.push(
          <pre
            key={key++}
            className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed"
          >
            {buf.join("\n")}
          </pre>
        )
        continue
      }

      // Horizontal rule
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        out.push(<hr key={key++} className="my-1 border-border" />)
        i++
        continue
      }

      // Heading
      const heading = /^(#{1,6})\s+(.*)$/.exec(line)
      if (heading) {
        const level = heading[1].length
        const content = renderInline(heading[2], `h${key}`)
        const cls =
          level <= 2
            ? "mt-2 text-[15px] font-semibold"
            : "mt-2 text-sm font-semibold"
        out.push(
          <p key={key++} className={cls}>
            {content}
          </p>
        )
        i++
        continue
      }

      // Blockquote (consecutive lines)
      if (/^\s*>/.test(line)) {
        const buf: string[] = []
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ""))
          i++
        }
        out.push(
          <blockquote
            key={key++}
            className="border-l-2 border-border pl-3 text-muted-foreground"
          >
            {buf.map((l, j) => (
              <p key={j}>{renderInline(l, `q${key}-${j}`)}</p>
            ))}
          </blockquote>
        )
        continue
      }

      // Unordered list
      if (ulRe.test(line)) {
        const items: string[] = []
        while (i < lines.length) {
          const mm = ulRe.exec(lines[i])
          if (!mm) break
          items.push(mm[1])
          i++
        }
        out.push(
          <ul key={key++} className="list-disc space-y-0.5 pl-5">
            {items.map((it, j) => (
              <li key={j}>{renderInline(it, `ul${key}-${j}`)}</li>
            ))}
          </ul>
        )
        continue
      }

      // Ordered list
      if (olRe.test(line)) {
        const items: string[] = []
        while (i < lines.length) {
          const mm = olRe.exec(lines[i])
          if (!mm) break
          items.push(mm[1])
          i++
        }
        out.push(
          <ol key={key++} className="list-decimal space-y-0.5 pl-5">
            {items.map((it, j) => (
              <li key={j}>{renderInline(it, `ol${key}-${j}`)}</li>
            ))}
          </ol>
        )
        continue
      }

      // Paragraph: consecutive non-blank, non-special lines joined with <br>
      const buf: string[] = [line]
      i++
      while (
        i < lines.length &&
        !isBlank(lines[i]) &&
        !ulRe.test(lines[i]) &&
        !olRe.test(lines[i]) &&
        !/^\s*>/.test(lines[i]) &&
        !/^(#{1,6})\s+/.test(lines[i]) &&
        !/^```/.test(lines[i].trim()) &&
        !/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
      ) {
        buf.push(lines[i])
        i++
      }
      out.push(
        <p key={key++}>
          {buf.map((l, j) => (
            <React.Fragment key={j}>
              {j > 0 && <br />}
              {renderInline(l, `p${key}-${j}`)}
            </React.Fragment>
          ))}
        </p>
      )
    }
    return out
  }, [text])

  return <div className="flex flex-col gap-2">{blocks}</div>
}
