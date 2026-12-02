"use client";

import { useEffect } from "react";
import { Icon } from "./icons";

export function Drawer({ open, onClose, id, title, meta, children, footer }: {
  open: boolean; onClose: () => void; id?: string; title: string;
  meta?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", fn); };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div className="backdrop" onMouseDown={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="drawer-head">
          <div className="drawer-top">
            <span className="drawer-id">{id ?? "INSPECTOR"}</span>
            <button className="icon-btn" onClick={onClose} aria-label="Close inspector"><Icon name="close" size={14} /></button>
          </div>
          <h2 className="drawer-title">{title}</h2>
          {meta && <div className="drawer-meta">{meta}</div>}
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-foot">{footer}</div>}
      </aside>
    </>
  );
}
