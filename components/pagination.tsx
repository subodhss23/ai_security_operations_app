"use client";

import { useEffect, useState } from "react";

export const PAGE_SIZE = 15;

export function usePagination<T>(items: T[], resetKey: string | number = "", pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [resetKey, pageSize]);

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const start = (page - 1) * pageSize;
  return {
    page,
    pages,
    setPage,
    total: items.length,
    start,
    end: Math.min(start + pageSize, items.length),
    rows: items.slice(start, start + pageSize),
  };
}

function pageWindow(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set<number>([1, pages, page, page - 1, page + 1]);
  const sorted = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push("gap");
    out.push(sorted[i]);
  }
  return out;
}

export function Pagination({
  page,
  pages,
  total,
  start,
  end,
  onPage,
  noun = "rows",
}: {
  page: number;
  pages: number;
  total: number;
  start: number;
  end: number;
  onPage: (page: number) => void;
  noun?: string;
}) {
  if (total <= PAGE_SIZE) return null;

  return (
    <div className="pagination">
      <span className="page-range">
        {start + 1}–{end} of {total} {noun}
      </span>
      <div className="page-controls" role="navigation" aria-label="Pagination">
        <button className="page-btn" onClick={() => onPage(page - 1)} disabled={page === 1} aria-label="Previous page">
          &lt;
        </button>
        {pageWindow(page, pages).map((n, i) =>
          n === "gap" ? (
            <span className="page-gap" key={`gap-${i}`}>…</span>
          ) : (
            <button
              key={n}
              className={`page-btn ${n === page ? "active" : ""}`}
              onClick={() => onPage(n)}
              aria-current={n === page ? "page" : undefined}
            >
              {n}
            </button>
          ),
        )}
        <button className="page-btn" onClick={() => onPage(page + 1)} disabled={page === pages} aria-label="Next page">
          &gt;
        </button>
      </div>
    </div>
  );
}
