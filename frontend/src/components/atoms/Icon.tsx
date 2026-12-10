const iconPaths: Record<string, string[]> = {
  alert: ["M12 3l9 16H3z", "M12 10v4", "M12 17h.01"],
  ai: [
    "M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8z",
    "M18 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z",
  ],
  calendar: ["M8 3v3", "M16 3v3", "M4 8h16", "M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1z"],
  cart: [
    "M3 4h2l2.4 10.4a1 1 0 0 0 1 .6h7.7a1 1 0 0 0 1-.7L20 8H6",
    "M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
    "M17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  ],
  chart: ["M4 19V5", "M4 19h16", "M8 16v-5", "M12 16V8", "M16 16v-8", "M20 16V4"],
  check: ["M4 12.5l5 5L20 6.5"],
  chevronLeft: ["M15 5l-7 7 7 7"],
  chevronRight: ["M9 5l7 7-7 7"],
  clipboard: [
    "M9 4h6v3H9z",
    "M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2",
  ],
  close: ["M6 6l12 12", "M18 6L6 18"],
  cost: ["M5 3h14v18H5z", "M8 7h8", "M8 11h2", "M14 11h2", "M8 15h2", "M14 15h2"],
  dashboard: ["M4 4h7v7H4z", "M13 4h7v4h-7z", "M13 12h7v8h-7z", "M4 15h7v5H4z"],
  database: [
    "M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z",
    "M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7",
    "M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  ],
  download: ["M12 3v12", "M7 10l5 5 5-5", "M5 21h14"],
  filter: ["M4 5h16", "M7 12h10", "M10 19h4", "M8 5v7", "M16 12v7"],
  history: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5", "M12 8v4l3 2"],
  inventory: ["M12 3 21 8v8l-9 5-9-5V8z", "M12 12 21 8", "M12 12 3 8", "M12 12v9"],
  logout: ["M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4", "M15 8l4 4-4 4", "M19 12H9"],
  medication: ["M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7z", "M8 8l8 8"],
  package: ["M12 3l8 4.5v9L12 21l-8-4.5v-9z", "M4 7.5l8 4.5 8-4.5", "M12 12v9"],
  plus: ["M12 5v14", "M5 12h14"],
  print: ["M6 9V3h12v6", "M6 18H4v-8h16v8h-2", "M6 14h12v7H6z", "M17 12h.01"],
  profit: ["M4 16l6-6 4 4 6-8", "M14 6h6v6"],
  receipt: ["M6 3h12v18l-3-2-3 2-3-2-3 2z", "M9 8h6", "M9 12h6", "M9 16h3"],
  revenue: ["M12 2v20", "M17 5.5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H7"],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "M21 21l-4.3-4.3"],
  tag: ["M4 4h7l9 9-7 7-9-9z", "M8.5 8.5h.01"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 20c0-3.3 3.6-5 8-5s8 1.7 8 5"],
  warehouse: ["M3 10l9-6 9 6v10H3z", "M8 20v-7h8v7"],
};

export type IconName = keyof typeof iconPaths | (string & {});

export function Icon({
  name,
  className = "size-5 shrink-0",
}: {
  name: IconName;
  className?: string;
}) {
  const paths = iconPaths[name] ?? iconPaths.inventory;

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {paths.map((path) => (
        <path d={path} key={path} />
      ))}
    </svg>
  );
}

export default Icon;
