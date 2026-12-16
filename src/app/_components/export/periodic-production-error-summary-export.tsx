"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DownloadIcon, Loader2Icon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { api } from "@/trpc/react";
import { useToast } from "@/components/ui/use-toast";

function base64ToBlob(base64: string, type: string): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array<number>(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type });
}

function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

// Note: this ignores the `data` prop from the parent table on purpose — that
// prop only ever held the current on-screen page of grouped rows. Fetching
// the export fresh from the backend (which aggregates over the whole date
// range with a real SQL GROUP BY) is what makes the download match "every
// matching row", not just what happened to be visible.
export const ExportPeriodicialProductionErrorSummaryReport = (_props: {
  data?: unknown;
}) => {
  const toaster = useToast();
  const searchParams = useSearchParams();

  const [isDownloading, setIsDownloading] = React.useState(false);

  const exportPdf = api.export.exportPeriodicProductionErrorReportPdf.useMutation();
  const exportExcel =
    api.export.exportPeriodicProductionErrorReportExcel.useMutation();

  const getParams = () => {
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";
    if (!from || !to) return null;
    return {
      from,
      to,
      lineno: searchParams.get("lineno") || undefined,
      shift: searchParams.get("shift") || undefined,
      sort: "created_at.desc",
    };
  };

  const handleDownloadPdf = async () => {
    const params = getParams();
    if (!params) {
      toaster.toast({ title: "Error", description: "Please select a date range first" });
      return;
    }
    setIsDownloading(true);
    try {
      const res = await exportPdf.mutateAsync(params);
      if (!res?.blob) {
        toaster.toast({ title: "Error", description: "No data found" });
        return;
      }
      downloadBlob(
        base64ToBlob(res.blob, "application/pdf"),
        "periodic_production_error_summary_report.pdf",
      );
      toaster.toast({ title: "Success", description: "PDF downloaded" });
    } catch (e) {
      toaster.toast({ title: "Error", description: "Download failed" });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadExcel = async () => {
    const params = getParams();
    if (!params) {
      toaster.toast({ title: "Error", description: "Please select a date range first" });
      return;
    }
    setIsDownloading(true);
    try {
      const res = await exportExcel.mutateAsync(params);
      if (!res?.blob) {
        toaster.toast({ title: "Error", description: "No data found" });
        return;
      }
      downloadBlob(
        base64ToBlob(res.blob, "application/octet-stream"),
        "periodic_production_error_summary_report.xlsx",
      );
      toaster.toast({ title: "Success", description: "Excel downloaded" });
    } catch (e) {
      toaster.toast({ title: "Error", description: "Download failed" });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger disabled={isDownloading}>
        <Button variant="outline" size="sm" disabled={isDownloading}>
          {isDownloading ? (
            <Loader2Icon className="mr-2 size-4 shrink-0 animate-spin" />
          ) : (
            <DownloadIcon className="mr-2 size-4 shrink-0" aria-hidden="true" />
          )}
          {isDownloading ? "Processing..." : "Download"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={handleDownloadExcel}>
          Export as Excel
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleDownloadPdf}>
          Export as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
