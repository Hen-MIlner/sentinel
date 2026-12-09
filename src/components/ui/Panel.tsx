import type { ReactNode } from "react";

export function Panel({
  title,
  aside,
  children,
  className = "",
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-panel border border-line bg-panel ${className}`}>
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="text-[15px] font-medium text-fg">{title}</h2>
        {aside ? <div className="text-sm text-muted">{aside}</div> : null}
      </header>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="py-2">
      <p className="text-[15px] text-fg">{title}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{detail}</p>
    </div>
  );
}

export function StatusDot({ tone }: { tone: "ok" | "warn" | "bad" | "idle" }) {
  const colour = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", idle: "bg-faint" }[tone];
  return <span aria-hidden className={`inline-block h-2 w-2 rounded-full ${colour}`} />;
}
