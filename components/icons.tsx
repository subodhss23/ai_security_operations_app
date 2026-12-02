import React from "react";

export type IconName =
  | "grid" | "alert" | "folder" | "activity" | "terminal" | "cube" | "wrench"
  | "database" | "network" | "box" | "key" | "radar" | "play" | "book"
  | "list" | "chart" | "settings" | "search" | "shield" | "pause" | "forward"
  | "bell" | "menu" | "close" | "arrow" | "check" | "copy" | "filter" | "clock";

const PATHS: Record<IconName, React.ReactNode> = {
  grid: <><rect x="1.5" y="1.5" width="5" height="5" rx="1" /><rect x="9.5" y="1.5" width="5" height="5" rx="1" /><rect x="1.5" y="9.5" width="5" height="5" rx="1" /><rect x="9.5" y="9.5" width="5" height="5" rx="1" /></>,
  alert: <><path d="M8 1.5 15 14H1L8 1.5Z" /><path d="M8 6v4" /><circle cx="8" cy="12" r="0.6" fill="currentColor" stroke="none" /></>,
  folder: <><path d="M1.5 4.5h4l1.5-2h3l1.5 2h3v8a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-8Z" /></>,
  activity: <><path d="M1 8h3l2-5 3 10 2-5h4" /></>,
  terminal: <><rect x="1.5" y="2" width="13" height="12" rx="1.5" /><path d="m4.5 6 2 2-2 2M8.5 10.5h3" /></>,
  cube: <><path d="M8 1.5 14 4.7v6.6L8 14.5 2 11.3V4.7L8 1.5Z" /><path d="M2 4.7 8 7.9l6-3.2M8 7.9v6.6" /></>,
  wrench: <><path d="M13.5 3.2a3.4 3.4 0 0 1-4.5 4.4L3.4 13.2a1.3 1.3 0 0 1-1.8-1.8l5.6-5.6a3.4 3.4 0 0 1 4.4-4.5l-2 2 .7 2.3 2.3.7 1.3-2.1Z" /></>,
  database: <><ellipse cx="8" cy="3.5" rx="5.5" ry="2" /><path d="M2.5 3.5v9c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2v-9M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2" /></>,
  network: <><circle cx="8" cy="3" r="1.8" /><circle cx="3" cy="12.5" r="1.8" /><circle cx="13" cy="12.5" r="1.8" /><path d="M8 4.8v3.2M6.7 10.9 4.2 11.6M9.3 10.9l2.5.7" /></>,
  box: <><path d="M1.5 5 8 1.5 14.5 5v6L8 14.5 1.5 11V5Z" /><path d="M1.5 5 8 8.5 14.5 5M8 8.5v6" /></>,
  key: <><circle cx="5.5" cy="5.5" r="3" /><path d="m7.6 7.6 5.4 5.4M11 11l1.5-1.5M13 13l1.5-1.5" /></>,
  radar: <><circle cx="8" cy="8" r="6.2" /><circle cx="8" cy="8" r="3.2" /><path d="M8 8 13 4" /><circle cx="8" cy="8" r="0.6" fill="currentColor" stroke="none" /></>,
  play: <><path d="M4.5 2.8 13 8l-8.5 5.2V2.8Z" /></>,
  book: <><path d="M2 2.5h5.2c.5 0 .8.3.8.8v10c0-.4-.3-.8-.8-.8H2v-10ZM14 2.5H8.8c-.5 0-.8.3-.8.8v10c0-.4.3-.8.8-.8H14v-10Z" /></>,
  list: <><path d="M5.5 4h9M5.5 8h9M5.5 12h9" /><circle cx="2.5" cy="4" r="0.6" fill="currentColor" stroke="none" /><circle cx="2.5" cy="8" r="0.6" fill="currentColor" stroke="none" /><circle cx="2.5" cy="12" r="0.6" fill="currentColor" stroke="none" /></>,
  chart: <><path d="M2 14V9M6 14V5M10 14v-7M14 14V2" /></>,
  settings: <><circle cx="8" cy="8" r="2.2" /><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4" /></>,
  search: <><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3.5 3.5" /></>,
  shield: <><path d="M8 1.5 13.5 3.5v4.2c0 3.2-2.1 5.6-5.5 6.8-3.4-1.2-5.5-3.6-5.5-6.8V3.5L8 1.5Z" /><path d="m5.5 8 1.7 1.8 3.4-3.6" /></>,
  pause: <><path d="M5 3v10M11 3v10" /></>,
  forward: <><path d="m2 3 6 5-6 5V3ZM9 3l6 5-6 5V3Z" /></>,
  bell: <><path d="M4 11h8l-1-2.4V6.5a3 3 0 0 0-6 0v2.1L4 11ZM6.6 13a1.6 1.6 0 0 0 2.8 0" /></>,
  menu: <><path d="M2 4h12M2 8h12M2 12h12" /></>,
  close: <><path d="m3.5 3.5 9 9M12.5 3.5l-9 9" /></>,
  arrow: <><path d="M2.5 8h11M10 4.5 13.5 8 10 11.5" /></>,
  check: <><path d="m3 8.5 3.2 3.2L13 4.8" /></>,
  copy: <><rect x="5.5" y="5.5" width="9" height="9" rx="1" /><path d="M10.5 5.5v-3a1 1 0 0 0-1-1h-7a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h3" /></>,
  filter: <><path d="M1.5 3h13L10 8v5l-4 2V8L1.5 3Z" /></>,
  clock: <><circle cx="8" cy="8" r="6.2" /><path d="M8 4.5V8l2.5 1.5" /></>,
};

export function Icon({ name, size = 14, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor"
      strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

export function ShieldIcon({ size = 14 }: { size?: number }) {
  return <Icon name="shield" size={size} />;
}
