/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-return */
"use client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DownloadIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { api } from "@/trpc/react";
import { useToast } from "@/components/ui/use-toast";
import { ToastAction } from "@/components/ui/toast";
export const ExportBatterySerialNoReport = () => {
  const toaster = useToast();

  const exportExcel = api.export.exportBatterySerialNoReportExcel.useMutation();

  const exportPdf = api.export.exportBatterySerialNoReportPdf.useMutation();

  const searchParams = useSearchParams();
  const newSearchParams = new URLSearchParams(searchParams);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Button variant="outline" size="sm">
            <DownloadIcon className="mr-2 size-4 shrink-0" aria-hidden="true" />
            Download
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            {" "}
            <div
              onClick={async () => {
                toaster.toast({
                  title: "Processing...",
                  description: "Please wait It may take while..",

                  action: <ToastAction altText="Try again">Close</ToastAction>,
                });
                await exportPdf.mutateAsync({
                  battery_serial_no:
                    newSearchParams.get("battery_serial_no") ?? undefined,
                  serial_no: newSearchParams.get("serial_no") ?? undefined,
                  barcode: newSearchParams.get("barcode") ?? undefined,
                  productcode: newSearchParams.get("product_code") ?? undefined,
                  sort: newSearchParams.get("sort") ?? undefined,
                });

                toaster.toast({
                  title: exportPdf.isPending ? "Processing..." : "Completed",
                  description: exportPdf.isPending
                    ? "Please wait It may take while.."
                    : "Download Completed",
                  action: <ToastAction altText="Try again">Close</ToastAction>,
                });

                if (!exportPdf.isPending && exportPdf.data) {
                  console.log(exportPdf.data);
                  //  saveAs(exportExcel.data.blob, `battery_serial_no_${params.battery_serial_no as string}_report.xlsx`);
                  const base64String = exportPdf.data.blob;

                  // Convert base64 string to Blob
                  const byteCharacters = atob(base64String!);
                  const byteNumbers = new Array(byteCharacters.length);
                  for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                  }
                  const byteArray = new Uint8Array(byteNumbers);
                  const blob = new Blob([byteArray], {
                    type: "application/pdf",
                  });

                  // Create a link element
                  const link = document.createElement("a");
                  link.href = window.URL.createObjectURL(blob);
                  link.download = `battery_serial_no_report.pdf`; // Replace 'file.xlsx' with your desired file name

                  // Append the link to the body
                  document.body.appendChild(link);

                  // Programmatically click the link to trigger the download
                  link.click();

                  // Remove the link from the document
                  document.body.removeChild(link);
                  toaster.toast({
                    title: "Completed",
                    description: "Download Completed",
                    action: (
                      <ToastAction altText="Try again">Close</ToastAction>
                    ),
                  });
                }
              }}
            >
              PDF
            </div>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <div
              onClick={async () => {
                toaster.toast({
                  title: "Processing...",
                  description: "Please wait It may take while..",

                  action: <ToastAction altText="Try again">Close</ToastAction>,
                });
                await exportExcel.mutateAsync({
                  battery_serial_no:
                    newSearchParams.get("battery_serial_no") ?? undefined,
                  serial_no: newSearchParams.get("serial_no") ?? undefined,
                  barcode: newSearchParams.get("barcode") ?? undefined,
                  productcode: newSearchParams.get("product_code") ?? undefined,
                  sort: newSearchParams.get("sort") ?? undefined,
                });

             
                if (!exportExcel.isPending && exportExcel.data) {
                  console.log(exportExcel.data);
                  //  saveAs(exportExcel.data.blob, `battery_serial_no_${params.battery_serial_no as string}_report.xlsx`);
                  const base64String = exportExcel.data.blob;

                  // Convert base64 string to Blob
                  const byteCharacters = atob(base64String!);
                  const byteNumbers = new Array(byteCharacters.length);
                  for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                  }
                  const byteArray = new Uint8Array(byteNumbers);
                  const blob = new Blob([byteArray], {
                    type: "application/octet-stream",
                  });

                  // Create a link element
                  const link = document.createElement("a");
                  link.href = window.URL.createObjectURL(blob);
                  link.download = `battery_serial_no_report.xlsx`; // Replace 'file.xlsx' with your desired file name

                  // Append the link to the body
                  document.body.appendChild(link);

                  // Programmatically click the link to trigger the download
                  link.click();

                  // Remove the link from the document
                  document.body.removeChild(link);
                  toaster.toast({
                    title: "Completed",
                    description: "Download Completed",
                    action: (
                      <ToastAction altText="Try again">Close</ToastAction>
                    ),
                  });
                }
              }}
            >
              Excel
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
