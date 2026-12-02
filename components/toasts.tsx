"use client";

import { useEffect } from "react";
import { Icon } from "./icons";
import { useVantage } from "@/lib/store";
import { fmtTime } from "@/lib/format";

function ToastItem({ id, title, detail, tone, at }: {
  id: string; title: string; detail: string; tone: string; at: number;
}) {
  const { dispatch } = useVantage();
  useEffect(() => {
    const timer = window.setTimeout(() => dispatch({ type: "DISMISS_TOAST", id }), 4800);
    return () => window.clearTimeout(timer);
  }, [dispatch, id]);
  return (
    <div className={`toast ${tone}`}>
      <div className="spread">
        <span className="toast-title">{title}</span>
        <button className="icon-btn" style={{ width: 18, height: 18 }} onClick={() => dispatch({ type: "DISMISS_TOAST", id })} aria-label="Dismiss">
          <Icon name="close" size={11} />
        </button>
      </div>
      <div className="toast-detail">{detail}</div>
      <div className="toast-detail" style={{ marginTop: 3 }}>{fmtTime(at)}Z · recorded in audit</div>
    </div>
  );
}

export function Toasts() {
  const { state } = useVantage();
  if (!state.toasts.length) return null;
  return (
    <div className="toast-stack">
      {state.toasts.map((t) => <ToastItem key={t.id} {...t} />)}
    </div>
  );
}
