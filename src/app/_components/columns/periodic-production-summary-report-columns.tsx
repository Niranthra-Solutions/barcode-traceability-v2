/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { ColumnDef } from "@tanstack/react-table";
import React from "react";
import { DataTableColumnHeader } from "@/components/data-table/column-header";

export const periodicProductionSummaryReportColumns = (): ColumnDef<any>[] => {
  return [
    {
      accessorKey: "total",
      header: () => (
        <div className="text-xs text-primary text-center">Total No. of Production</div>
      ),
      cell: ({ cell }) => (
        <div className="text-center">{cell.getValue() as string}</div>
      ),
    },

    {
      accessorKey: "shift",
      header: () => <div className="text-xs text-primary text-center">Shift.</div>,
      cell: ({ cell }) => (
        <div className="text-center">{cell.getValue() as string}</div>
      ),
    },
    {
      accessorKey: "lineno",
      header: () => <div className="text-xs text-primary text-center">Line No.</div>,
      cell: ({ cell }) => (
        <div className="text-center">{cell.getValue() as string}</div>
      ),
    },
    {
      accessorKey: "created_at",
      header: ({ column }) => {
        return (
          <DataTableColumnHeader column={column} title="Date" />

        );
      },
      cell: ({ cell }) => (
        <div className="">{cell.getValue() as string}</div>
      ),
    },
  ];
};
