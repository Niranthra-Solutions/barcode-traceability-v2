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
}

// Get the current year
const currentYear = new Date().getFullYear();

// Generate an array of the last five years in the desired format
const lastFiveYears: Option[] = Array.from({ length: 5 }, (_, index) => {
  const year = String(currentYear - index);
  return { value: year, label: year };
});

export const ProductionReportTabel = ({
  data,
  pageCount,
}: ProductionReportTabelProps) => {
  // Memoize the columns so they don't re-render on every render
  const columns = React.useMemo(() => productionReportColumns(), []);

  const filterFields: DataTableFilterField<ProductionReport>[] = [
    {
      label: "Battery Serial No.",
      value: "battery_serial_no",
    },
    {
      value: "lineno",
      label: "Line No.",
      options: [
        {
          value: "1",
          label: "1",
        },
        {
          value: "2",
          label: "2",
        },
        {
          value: "3",
          label: "3",
        },
        {
          value: "4",
          label: "4",
        },
        {
          value: "5",
          label: "5",
        },
      ],
    },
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

    {
      label: "Shift",
      value: "shift",
      options: [
        {
          value: "A",
          label: "Shift-A",
        },
        {
          value: "B",
          label: "Shift-B",
        },
        {
          value: "C",
          label: "Shift-C",
        },
      ],
    },
    {
      label: "Status",
      value: "status",
      placeholder : "Product Statuas",
      options: [
        {
          value: "1",
          label: "Actual",
        },
        {
          value: "0",
          label: "Error",
        },
      
      ],
    },
    {
      label: "Year",
      value: "year",
      options: lastFiveYears,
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
        <DataTableAdvancedToolbar
          table={table}
          filterFields={filterFields}
        ></DataTableAdvancedToolbar>
      </DataTable>
    </Shell>
  );
};
