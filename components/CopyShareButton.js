"use client";

import { useState } from "react";

export default function CopyShareButton({ scenarioId }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const shareUrl = `${window.location.origin}/scenario/${scenarioId}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {copied ? "Copied Share URL!" : "Copy Share URL"}
    </button>
  );
}
