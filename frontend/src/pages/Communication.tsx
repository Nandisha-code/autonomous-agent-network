import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Copy, Download, Workflow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PageProps } from './types';
import { arr } from './types';

function messageText(raw: unknown) {
  if (typeof raw !== 'string') return String(raw ?? '');
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed?.text === 'string'
      ? parsed.text
      : JSON.stringify(parsed, null, 2);
  } catch {
    return raw.replace(/\\n/g, '\n').replace(/\\"/g, '"');
  }
}

const inline = (text: string): ReactNode[] =>
  text.split(/(\*\*.*?\*\*|`[^`]+`)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? (
      <strong key={i}>{p.slice(2, -2)}</strong>
    ) : p.startsWith('`') && p.endsWith('`') ? (
      <code key={i} className="rounded bg-muted px-1 text-xs">
        {p.slice(1, -1)}
      </code>
    ) : (
      p
    )
  );

function Markdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('```')) {
      const code: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith('```'))
        code.push(lines[i]);
      out.push(
        <pre
          key={i}
          className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-5 text-slate-100"
        >
          {code.join('\n')}
        </pre>
      );
    } else if (line.startsWith('|')) {
      const rows: string[][] = [];
      for (; i < lines.length && lines[i].trim().startsWith('|'); i++)
        rows.push(
          lines[i]
            .trim()
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((c) => c.trim())
        );
      i--;
      const [head, ...body] = rows.filter(
        (r) => !r.every((c) => /^:?-+:?$/.test(c))
      );
      out.push(
        <div key={i} className="overflow-x-auto rounded-xl border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted">
              <tr>
                {head?.map((c, k) => (
                  <th key={k} className="p-2">
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, j) => (
                <tr key={j} className="border-t">
                  {r.map((c, k) => (
                    <td key={k} className="p-2 align-top">
                      {inline(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    } else if (/^#{1,6}\s/.test(line))
      out.push(
        <h3 key={i} className="pt-2 text-base font-bold">
          {inline(line.replace(/^#+\s+/, ''))}
        </h3>
      );
    else if (/^[-*]\s/.test(line))
      out.push(
        <p key={i} className="pl-4 -indent-3">
          • {inline(line.replace(/^[-*]\s+/, ''))}
        </p>
      );
    else if (line === '---') out.push(<hr key={i} />);
    else if (line) out.push(<p key={i}>{inline(line)}</p>);
  }
  return <div className="space-y-2 text-sm leading-6">{out}</div>;
}

const kind = (type: string) =>
  type === 'WORKFLOW_RESULT' ? 'Final result' : 'Handoff';
const time = (d?: string) => (d ? new Date(d).toLocaleTimeString() : '');

const green = 'bg-emerald-100 text-emerald-800',
  amber = 'bg-amber-100 text-amber-800',
  red = 'bg-red-100 text-red-800';
const badgeColor = (label: string, value: unknown) =>
  label === 'Status'
    ? value === 'COMPLETED'
      ? green
      : value === 'FAILED' || value === 'CANCELLED'
        ? red
        : amber
    : label === 'Priority'
      ? value === 'HIGH' || value === 'CRITICAL'
        ? red
        : value === 'MEDIUM'
          ? amber
          : green
      : label === 'Quality'
        ? 'bg-violet-100 text-violet-800'
        : label === 'Messages'
          ? 'bg-sky-100 text-sky-800'
          : 'bg-teal-100 text-teal-800';

// Only the report is printed; choose "Save as PDF" in the print window
const printCss = `.print-report{display:none}
@media print{body>*:not(.print-report){display:none!important}.print-report{display:block;color:#111;background:#fff}
.print-report pre{white-space:pre-wrap;color:#111;background:#f3f3f3}.print-report section+section{break-before:page}@page{margin:16mm}}`;

export default function Communication({ task, tasks }: PageProps) {
  const [taskId, setTaskId] = useState('');
  const [messageId, setMessageId] = useState('');
  const [copied, setCopied] = useState('');
  const [height, setHeight] = useState(500);
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLElement>(null);
  const withMessages: any[] = arr(tasks).filter((t: any) => t.messages?.length);
  const current: any =
    withMessages.find((t) => t.id === taskId) ||
    withMessages.find((t) => t.id === (task as any)?.id) ||
    withMessages[0];
  const messages: any[] = arr(current?.messages);
  const selected = messages.find((m) => m.id === messageId) || messages[0];

  // Fit the reader to the space left under the app header
  useLayoutEffect(() => {
    const fit = () => {
      if (root.current)
        setHeight(
          Math.max(
            420,
            window.innerHeight -
              (root.current.getBoundingClientRect().top + window.scrollY) -
              24
          )
        );
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [current?.id]);

  if (!selected)
    return (
      <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">
        No agent messages yet. Create a workflow to see them here.
      </p>
    );

  const text = messageText(selected.content);
  const headings = text
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .filter((l:any) => /^##\s/.test(l))
    .map((l:any) => l.replace(/^#+\s+|\*\*/g, ''));
  const seconds =
    current.startedAt && current.completedAt
      ? Math.round(
          (new Date(current.completedAt).getTime() -
            new Date(current.startedAt).getTime()) /
            1000
        )
      : null;
  const details = [
    ['Status', current.status],
    ['Priority', current.priority],
    [
      'Quality',
      current.result?.evaluation
        ? `${current.result.evaluation.qualityScore}/100`
        : null,
    ],
    ['Messages', messages.length],
    ['Duration', seconds !== null ? `${seconds}s` : null],
  ].filter((d) => d[1] != null);

  const exportPdf = () => {
    const title = document.title;
    document.title = current.title;
    window.addEventListener(
      'afterprint',
      () => {
        document.title = title;
      },
      { once: true }
    );
    window.print();
  };
  const jump = (name: string) =>
    Array.from(body.current?.querySelectorAll('h3') || [])
      .find((h) => h.textContent === name)
      ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  return (
    <div ref={root} style={{ height }} className="relative flex flex-col gap-3">
      {/* Sits on the breadcrumb line from lg up; adjust lg:-top-20 if needed */}
      <Button
        onClick={exportPdf}
        className="self-end rounded-xl lg:absolute lg:-top-20 lg:right-0 lg:z-40"
      >
        <Download size={16} />
        Export PDF
      </Button>
      <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-2xl border bg-card p-2">
        <div
          className="relative min-w-0 flex-1 basis-72"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node))
              setMenu(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMenu(false);
          }}
        >
          <button
            type="button"
            aria-expanded={menu}
            onClick={(e) => {
              e.currentTarget.focus();
              setMenu(!menu);
            }}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-1 text-left transition-colors hover:bg-muted"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-secondary text-success">
              <Workflow size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm">{current.title}</b>
              <span className="text-xs text-muted-foreground">
                {new Date(current.createdAt).toLocaleString()}
              </span>
            </span>
            <ChevronDown
              size={18}
              className={`shrink-0 transition-transform ${menu ? 'rotate-180' : ''}`}
            />
          </button>
          {menu && (
            <ul className="absolute left-0 top-full z-30 mt-2 max-h-72 w-full max-w-xl overflow-y-auto rounded-xl border bg-card p-1 shadow-xl">
              {withMessages.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.focus();
                      setTaskId(t.id);
                      setMessageId('');
                      setMenu(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-muted ${t.id === current.id ? 'bg-secondary' : ''}`}
                  >
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm">{t.title}</b>
                      <span className="text-xs text-muted-foreground">
                        {new Date(t.createdAt).toLocaleString()}
                      </span>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badgeColor('Status', t.status)}`}
                    >
                      {t.status}
                    </span>
                    <Check
                      size={16}
                      className={
                        t.id === current.id ? 'text-success' : 'invisible'
                      }
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {details.map(([label, value]) => (
          <span
            key={label}
            className={`rounded-full px-3 py-1 text-xs ${badgeColor(label, value)}`}
          >
            {label}: <b>{value}</b>
          </span>
        ))}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
        <nav className="flex shrink-0 gap-2 overflow-auto md:w-60 md:flex-col">
          {messages.map((m, i) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === selected.id}
              onClick={() => setMessageId(m.id)}
              className={`shrink-0 rounded-xl border p-3 text-left transition-colors ${m.id === selected.id ? 'border-success bg-secondary' : 'bg-card hover:bg-muted'}`}
            >
              <b className="block text-sm">
                {i + 1}. {m.agentName}
              </b>
              <span className="block text-xs text-muted-foreground">
                {kind(m.messageType)} • {time(m.createdAt)}
              </span>
              <span className="block text-xs text-muted-foreground">
                {messageText(m.content).split(/\s+/).length.toLocaleString()}{' '}
                words
              </span>
            </button>
          ))}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl border bg-card">
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b px-5 py-2">
            <b className="mr-auto text-success">{selected.agentName}</b>
            {headings.length > 0 && (
              <select
                aria-label="Jump to section"
                value=""
                onChange={(e) => jump(e.target.value)}
                className="h-9 max-w-56 rounded-lg border bg-card px-2 text-sm"
              >
                <option value="">Jump to section</option>
                {headings.map((h:any, i:any) => (
                  <option key={i} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                navigator.clipboard
                  .writeText(text)
                  .then(() => setCopied(selected.id))
              }
            >
              <Copy size={14} />
              {copied === selected.id ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <article
            ref={body}
            key={selected.id}
            className="min-h-0 flex-1 overflow-y-auto p-5"
          >
            <div className="mx-auto max-w-3xl">
              <Markdown text={text} />
            </div>
          </article>
        </div>
      </div>
      {createPortal(
        <div className="print-report">
          <style>{printCss}</style>
          {messages.map((m, i) => (
            <section key={m.id}>
              {i === 0 && (
                <>
                  <h1 className="text-2xl font-bold">{current.title}</h1>
                  <p className="mb-4 text-sm">
                    {details.map((d) => d.join(': ')).join(' • ')}
                  </p>
                </>
              )}
              <h2 className="mb-3 border-b text-lg font-bold">
                {i + 1}. {m.agentName} ({kind(m.messageType)})
              </h2>
              <Markdown text={messageText(m.content)} />
            </section>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
