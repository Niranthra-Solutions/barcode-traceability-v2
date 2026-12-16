"use client";
import * as React from "react";
import type { DataTableFilterField, Option, SearchParams } from "@/types";

import { useDataTable } from "@/hooks/use-data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/toolbar";
import { DataTable } from "@/components/data-table/data-table";

import { DataTableSkeleton } from "@/components/data-table/skeleton";

import { Shell } from "@/components/ui/shell";
import { poductCodeColumns } from "../columns/product-code-columns";
import { productionReportColumns } from "../columns/production-report-columns";
import { batterySerialNoReportColumns } from "../columns/battery-serial-no-report-column";
import { Badge } from "@/components/ui/badge";
import { ExportBatterySerialNoReport } from "../export/battery-serial-no";

interface ProductionReport {
  id: bigint;
  lineno: number;
  barcode: string;
  battery_serial_no: string;
  serial_no: string;
  entrytime: Date;
  shift: string;
  week: string;
  year: number;
  status: number;
  created_at: Date;
  updated_at: Date;
  productcode: string;
}

interface ProductionReportTabelProps {
  data: Array<ProductionReport>;
  pageCount: number;
  total: number;
  actual: number;
  error: number;
  params: any;
}

// Get the current year
const currentYear = new Date().getFullYear();

// Generate an array of the last five years in the desired format
const lastFiveYears: Option[] = Array.from({ length: 5 }, (_, index) => {
  const year = String(currentYear - index);
  return { value: year, label: year };
});

export const BatterySerialNoReportTable = ({
  data,
  pageCount,
  total,
  actual,
  error,
  params,
}: ProductionReportTabelProps) => {
  // Memoize the columns so they don't re-render on every render
  const columns = React.useMemo(() => batterySerialNoReportColumns(), []);

  console.log("params",params)

  const filterFields: DataTableFilterField<ProductionReport>[] = [
    {
      label: "Formation Process No.",
      value: "barcode",
    },
    {
      label: "Serial No.",
      value: "serial_no",
    },
    {
      label: "Product Code.",
      value: "productcode",
    },
  ];

  const { table } = useDataTable({
    data,
    columns,
    pageCount,
    filterFields,
    enableAdvancedFilter: true,
    defaultPerPage: 50,
    defaultSort: "entrytime.desc",
  });
  return (
    <Shell className="gap-2">
      <div className="container mx-auto py-1"></div>
      <DataTable table={table}>
        <DataTableAdvancedToolbar table={table} filterFields={filterFields}>
          <Badge>Total Count : {total}</Badge>
          <Badge variant={"success"}>Actual Count : {actual}</Badge>

          <Badge variant="destructive">Error Count : {error}</Badge>
          <ExportBatterySerialNoReport   />
        </DataTableAdvancedToolbar>
      </DataTable>
    </Shell>
  );
};
