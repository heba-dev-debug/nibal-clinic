"use client";

import { useState, type ReactNode } from "react";

// Settings sections as tabs, so the phone screen stays short.
export default function SettingsTabs({ tabs }: { tabs: { key: string; label: string; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  return (
    <div>
      <div role="tablist" className="mb-6 flex gap-1 overflow-x-auto border-b border-border text-sm">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={active === t.key}
            onClick={() => setActive(t.key)}
            className="-mb-px shrink-0 border-b-2 border-transparent px-4 py-3 text-muted-foreground aria-selected:border-primary aria-selected:font-medium aria-selected:text-primary"
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" hidden={active !== t.key}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
