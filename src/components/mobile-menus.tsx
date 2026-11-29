"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type Link = { href: string; label: string; exact?: boolean };

const isCurrent = (path: string, l: Link) => path === l.href || (!l.exact && path.startsWith(`${l.href}/`));

/** Closes an open <details> menu on Escape and when you tap outside it. */
function useDismiss() {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return ref;
}

/**
 * Phone only (hidden on wider screens by CSS): the company's sections as one tidy drop-down
 * that names the page you're on, instead of a row of tabs that scrolls off the screen.
 */
export function CompanyMenu({ links, title }: { links: Link[]; title: string }) {
  const path = usePathname() ?? "";
  const ref = useDismiss();
  const current = links.find((l) => isCurrent(path, l));
  return (
    <details className="company-menu" ref={ref}>
      <summary aria-label={`${title} sections. Now on ${current?.label ?? "this page"}`}>
        <span className="company-menu-label">{current?.label ?? "Menu"}</span>
        <span className="chevron" aria-hidden="true" />
      </summary>
      <div className="menu-panel">
        {links.map((l) => (
          <a key={l.href} href={l.href} aria-current={isCurrent(path, l) ? "page" : undefined}>
            {l.label}
          </a>
        ))}
      </div>
    </details>
  );
}

/** Phone only: the site's main links behind a Menu button in the header. */
export function SiteMenu({ children }: { children: React.ReactNode }) {
  const ref = useDismiss();
  return (
    <details className="site-menu" ref={ref}>
      <summary>
        Menu <span className="chevron" aria-hidden="true" />
      </summary>
      <nav className="menu-panel" aria-label="Main">{children}</nav>
    </details>
  );
}

/**
 * On phones, tables of three or more columns show each row as a card ("label: value" lines). This copies
 * each column's header text onto its cells (data-label) so CSS can show it, and marks the first
 * cell with text as the card's title. Runs after every page change and when tables are added.
 */
export function StackTables() {
  const path = usePathname();
  useEffect(() => {
    const label = () => {
      document.querySelectorAll<HTMLTableElement>("main table").forEach((t) => {
        if (t.classList.contains("keep-table")) return;
        // Tables of three or more columns stack; two-column "label | amount" lists already fit.
        // A table with no header row stacks too, just without labels.
        const head = t.tHead?.rows[0];
        const width = head?.cells.length ?? t.rows[0]?.cells.length ?? 0;
        if (width < 3) return;
        const names: string[] = [];
        for (const c of Array.from(head?.cells ?? [])) {
          // Visible header text only: a screen-reader-only header ("Bar") shouldn't label a card line.
          const visible = c.cloneNode(true) as HTMLElement;
          visible.querySelectorAll(".sr-only").forEach((s) => s.remove());
          const text = (visible.textContent ?? "").trim();
          for (let i = 0; i < c.colSpan; i++) names.push(text);
        }
        t.classList.add("stack");
        const rows = [...Array.from(t.tBodies).flatMap((b) => Array.from(b.rows)), ...Array.from(t.tFoot?.rows ?? [])];
        for (const r of rows) {
          let col = 0;
          let titled = false;
          for (const c of Array.from(r.cells)) {
            const name = names[col] ?? "";
            if (name && !c.dataset.label) c.dataset.label = name;
            const text = (c.textContent ?? "").trim();
            const hasControl = !!c.querySelector("input, select, textarea, button");
            c.classList.toggle("cell-empty", !text && !hasControl && !c.querySelector("img, svg"));
            if (!titled && text && !hasControl && c.colSpan === 1) {
              c.classList.add("cell-title");
              titled = true;
            }
            col += c.colSpan;
          }
        }
      });
    };
    label();
    const mo = new MutationObserver(() => label());
    const main = document.querySelector("main");
    if (main) mo.observe(main, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [path]);
  return null;
}
