/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Button } from "@/components/ui/button";
import { type Barcode as barcode, type ProductCode as product_code } from "@/server/db/schema";
import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DataTableColumnHeader } from "@/components/data-table/column-header";

export const periodicProductionDetailReportColumns = (): ColumnDef<barcode>[] => {
  return [
    {
      accessorKey: "battery_serial_no",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Battery Serial No." />

      ),
    },

    {
      accessorKey: "lineno",
      header: () => <div className="text-xs text-primary">Line No.</div>,

    },
    {
      accessorKey: "barcode",
      header: ({ column }) => {
        return (
          <DataTableColumnHeader column={column} title="Formation Process No." />

        );
      },
      cell: ({ cell }) => <div className="">{cell.getValue() as string}</div>,

    },
    {
      accessorKey: "serial_no",
      header: ({ column }) => {
        return (
          <DataTableColumnHeader column={column} title="Serial No." />

        );
      },
    },
    {
      accessorKey: "productcode",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Plant & Product Code" />

      ),
      cell: ({ cell }) => <div className="">{cell.getValue() as string}</div>,

    },
    {
      accessorKey: "shift",
      header: () => <div className="text-xs text-primary">Shift</div>,
      cell: ({ cell }) => <div className="">{cell.getValue() as string}</div>,

    },
    {
      accessorKey: "week",
      header: () => <div className="text-xs text-primary">Week</div>,

      cell: ({ cell }) => <div className="">{cell.getValue() as string}</div>,

    },
    {
      accessorKey: "year",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Year" />

      ),

    },
    {
        accessorKey: "entrytime",
        header: ({ column }) => {
          return (
            <DataTableColumnHeader column={column} title="Entry Time" />
  
          );
        },
        cell: ({ cell }) => new Date(cell.getValue() as any).toUTCString(),
        
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => {
         
            return (
              <DataTableColumnHeader column={column} title="Date" />
    
            );
          
        },
        cell: ({ cell }) => new Date(cell.getValue() as any).toLocaleDateString(),
        
      },
  ];
};
