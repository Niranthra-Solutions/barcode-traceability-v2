"use client";
import { Button } from "@/components/ui/button";
import { type ProductCode as product_code } from "@/server/db/schema";
import { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import React from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ViewProductCode } from "../dialogs/view-product-code";
import { EditProductCode } from "../dialogs/edit-product-code";
import { DataTableColumnHeader } from "@/components/data-table/column-header";

export const poductCodeColumns = (): ColumnDef<product_code>[] => {
  return [
    {
      accessorKey: "fg_code",
      header: ({ column }) => {
        return (
          <DataTableColumnHeader column={column} title="FG No." />

        );
      },
    },

    {
      accessorKey: "description",
      header: () => <div className="text-xs text-primary">Description</div>,
    },
    {
      accessorKey: "product_code",
      header: ({ column }) => {
        return (
          <DataTableColumnHeader column={column} title="Product Code" />

        );
      },
    },
    {
      accessorKey: "product_type",
      header: ({ column }) => {
        return (
          <DataTableColumnHeader column={column} title="Type" />

        );
      },
    },

    {
      id: "actions",
      cell: function Cell({ row }) {
        const [isUpdatePending, startUpdateTransition] = React.useTransition();
        const [showViewProductCode, setShowViewProductCode] =
          React.useState(false);
        const [showUpdateDialog, setShowUpdateDialog] = React.useState(false);
        return (
          <>
            <div className="flex justify-end space-x-2 pl-2">
              <EditProductCode
                productCode={row.original}
                open={showUpdateDialog}
                onOpenChange={setShowUpdateDialog}
              />
              <ViewProductCode
                productCode={row.original}
                open={showViewProductCode}
                onOpenChange={setShowViewProductCode}
              />
            </div>
          </>
        );
      },
    },
  ];
};
