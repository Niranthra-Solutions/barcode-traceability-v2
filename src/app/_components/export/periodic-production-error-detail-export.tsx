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
import { useToast } from "@/components/ui/use-toast";

type ExportFormat = "csv" | "excel" | "pdf";

export const ExportPeriodicialProductionErrorDetailReport = (_props: {
  data?: unknown;
}) => {
  const toaster = useToast();
  const searchParams = useSearchParams();

  const [isDownloading, setIsDownloading] = React.useState(false);

  const handleDownload = async (format: ExportFormat) => {
    const from = searchParams.get("from") || "";
    const to = searchParams.get("to") || "";

    if (!from || !to) {
      toaster.toast({
        title: "Error",
        description: "Please select a date range first",
      });
      return;
    }

    const url = new URL(
      `/api/export/periodic-production-detail-${format}`,
      window.location.origin,
    );
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    const lineno = searchParams.get("lineno");
    const shift = searchParams.get("shift");
    url.searchParams.set("status", "0");
    if (lineno) url.searchParams.set("lineno", lineno);
    if (shift) url.searchParams.set("shift", shift);

    setIsDownloading(true);
    try {
      const check = await fetch(url.toString(), { method: "HEAD" });
      if (!check.ok) {
        toaster.toast({
          title: "Error",
          description:
            check.status === 401
              ? "Your session has expired. Please log in again."
              : "Download failed",
        });
        return;
      }

      const link = document.createElement("a");
      link.href = url.toString();
      link.download = "";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toaster.toast({
        title: "Download started",
        description:
          "Your file is being saved by the browser. Large exports can take a few minutes — check your downloads.",
      });
    } catch {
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
          {isDownloading ? "Starting..." : "Download"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => void handleDownload("csv")}>
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void handleDownload("pdf")}>
          Export as PDF
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void handleDownload("excel")}>
          Export as Excel
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
