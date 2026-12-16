"use client";
import * as React from "react";

import { useDataTable } from "@/hooks/use-data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/toolbar";
import { DataTable } from "@/components/data-table/data-table";


import { Shell } from "@/components/ui/shell";
import { batterySerialNoReportColumns } from "../columns/battery-serial-no-report-column";
import { periodicProductionSummaryReportColumns } from "../columns/periodic-production-summary-report-columns";
import {ExportPeriodicialProductionSummaryReport} from '../export/periodic-production-summary-export'


interface ProductionReportTabelProps {
  data: Array<any>;
  pageCount: number;
}

// Get the current year


export const PeriodicProductionSummaryReportTabel = ({
  data,
  pageCount,
}: ProductionReportTabelProps) => {
  // Memoize the columns so they don't re-render on every render
  const columns = React.useMemo(() => periodicProductionSummaryReportColumns(), []);

 

  const { table } = useDataTable({
    data,
    columns,
    pageCount,
    enableAdvancedFilter: true,
    defaultPerPage: 50,
    defaultSort: "created_at.desc",
  });
  return (
    <Shell className="gap-2">
      <div className="container mx-auto py-1"></div>
      <DataTable table={table}>
        <DataTableAdvancedToolbar
          table={table}
          filterFields={[]}
        >
          <ExportPeriodicialProductionSummaryReport data={data}/>
        </DataTableAdvancedToolbar>
      </DataTable>
    </Shell>
  );
};
