"use client"
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Button } from "@/components/ui/button";
import { type Barcode as barcode, type ProductCode as product_code } from "@/server/db/schema";
import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import React from "react";
import { DataTableColumnHeader } from "@/components/data-table/column-header";

export const batterySerialNoReportColumns = (): ColumnDef<barcode>[] => {
  return [
    {
       accessorKey: "battery_serial_no",
       header: ({ column }) => (
         <DataTableColumnHeader column={column} title=" Battery Serial No." />
       ),
      
 
   
     },
 
     {
       accessorKey: "lineno",
       header: () => <div className="text-xs text-primary ">Line No.</div>,
     },
     {
       accessorKey: "barcode",
       header: ({ column }) => {
         return (
           <DataTableColumnHeader column={column}  title="Formation Process No." />
 
         );
       },      cell: ({ cell }) => (
         <div className="r">{cell.getValue() as string}</div>
       ),
     },
     {
       accessorKey: "serial_no",
       header: ({ column }) => {
         return (
           <DataTableColumnHeader column={column} title="Serial No." />
 
         );
       },
       cell: ({ cell }) => (
         <div className="r">{cell.getValue() as string}</div>
       ),
     },
     {
       accessorKey: "productcode",
       header: ({ column }) => {
         return (
           <DataTableColumnHeader className="px-1" column={column} title="Product Code." />
 
         );
       },
       cell: ({ cell }) => (
         <div className="r">{cell.getValue() as string}</div>
       ),
     },
     {
       accessorKey: "shift",
       header: () => <div className="text-xs text-primary">Shift</div>,
       cell: ({ cell }) => (
         <div className="r">{cell.getValue() as string}</div>
       ),
     },
     {
       accessorKey: "week",
       header: () => <div className="text-xs text-primary">Week</div>,
 
       cell: ({ cell }) => (
         <div className="text">{cell.getValue() as string}</div>
       ),
     },
     {
       accessorKey: "year",
       header: ({ column }) => {
         return (
           <DataTableColumnHeader column={column} title="Year" />
 
         );
       },
       cell: ({ cell }) => (
         <div className="r">{cell.getValue() as string}</div>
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
       accessorKey: "status",
       header: ({ column }) => {
         return (
           <DataTableColumnHeader column={column} title="Status" />
 
         );
       },
       cell: ({ cell }) => (cell.getValue() === 1 ? "Actual" : "Error"),
     },
   ];
};
