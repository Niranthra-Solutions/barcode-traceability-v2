"use client";
import * as React from "react";
import type { DataTableFilterField, Option } from "@/types";

import { useDataTable } from "@/hooks/use-data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/toolbar";
import { DataTable } from "@/components/data-table/data-table";


import { Shell } from "@/components/ui/shell";
import { Badge } from "@/components/ui/badge";
import { periodicProductionDetailReportColumns } from "../columns/periodic-production-detail-report-columns";
import { usePathname } from "next/navigation";
import { ExportPeriodicialProductionErrorDetailReport } from "../export/periodic-production-error-detail-export";
import { ExportPeriodicialProductionDetailReport } from "../export/periodic-production-detail-export";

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
  total : number;
  totalCapped?: boolean;
}


export const PeriodicProductionDetailReportTable = ({
  data,
  pageCount,
  total,
  totalCapped = false,
}: ProductionReportTabelProps) => {
  // Memoize the columns so they don't re-render on every render
  const columns = React.useMemo(() => periodicProductionDetailReportColumns(), []);

  const filterFields: DataTableFilterField<ProductionReport>[] = [
    {
      label: "Battery Serial No.",
      value: "battery_serial_no",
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
  
  ];

  const path = usePathname()

  const { table } = useDataTable({
    data,
    columns,
    pageCount,
    filterFields,
    enableAdvancedFilter: true,
    defaultPerPage: 5000,
    defaultSort: "entrytime.desc",
  });
  return (
    <Shell className="gap-2">
      <div className="container mx-auto py-1"></div>
      <DataTable table={table}>
        <DataTableAdvancedToolbar
          table={table}
          filterFields={filterFields}
        >
          <Badge>
            Total Records : {total.toLocaleString()}
            {totalCapped ? "+" : ""}
          </Badge>
          {path === 'double-time-scanned-report' ? <ExportPeriodicialProductionErrorDetailReport data={data}/> : <ExportPeriodicialProductionDetailReport />}

        </DataTableAdvancedToolbar>
      </DataTable>
    </Shell>
  );
};
