"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

type Toast = { id: number; kind: "success" | "error" | "info"; msg: string };
let push: ((t: Omit<Toast, "id">) => void) | null = null;

export const toast = {
  success: (msg: string) => push?.({ kind: "success", msg }),
  error: (msg: string) => push?.({ kind: "error", msg }),
  info: (msg: string) => push?.({ kind: "info", msg }),
};

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);

  useEffect(() => {
    push = (t) => {
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev, { ...t, id }]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 4000);
    };
    return () => {
      push = null;
    };
  }, []);

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-[100] flex flex-col gap-2 max-w-xs">
      {items.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg bg-zinc-900 ${
            t.kind === "error"
              ? "border-red-700 text-red-300"
              : t.kind === "success"
                ? "border-green-700 text-green-300"
                : "border-zinc-700 text-zinc-200"
          }`}
        >
          <span className="flex-1">{t.msg}</span>
          <button
            onClick={() => setItems((p) => p.filter((x) => x.id !== t.id))}
            className="shrink-0 opacity-60 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
