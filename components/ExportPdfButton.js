"use client";

import { useState } from "react";
import { exportScenarioPdf } from "@/lib/pdfReport";
import Spinner from "./Spinner";

export default function ExportPdfButton({ scenarioName, workload, result }) {
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      await exportScenarioPdf({ scenarioName, workload, result });
    } finally {
      setExporting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={exporting}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {exporting && <Spinner className="h-3.5 w-3.5" />}
      {exporting ? "Generating PDF..." : "Export PDF Report"}
    </button>
  );
}
