"use client";
import * as React from "react";
import type { DataTableFilterField, SearchParams } from "@/types";

import { useDataTable } from "@/hooks/use-data-table";
import { DataTableAdvancedToolbar } from "@/components/data-table/toolbar";
import { DataTable } from "@/components/data-table/data-table";

import { DataTableSkeleton } from "@/components/data-table/skeleton";

import { Shell } from "@/components/ui/shell";
import { poductCodeColumns } from "../columns/product-code-columns";
import { CreateProductCode } from "../dialogs/create-product-code";
import { Button } from "@/components/ui/button";

interface ProductCode {
  id: number;
  product_code: string;
  fg_code: string;
  description: string;
  status: number;
  product_type: string | null;
  created_at: Date;
  updated_at: Date;
}

interface ProductCodeTabelProps {
  data: Array<ProductCode>;
  pageCount: number;
}
export const ProductCodeTabel = ({
  data,
  pageCount,
}: ProductCodeTabelProps) => {
  // Memoize the columns so they don't re-render on every render
  const columns = React.useMemo(() => poductCodeColumns(), []);

  const filterFields: DataTableFilterField<ProductCode>[] = [
    {
      label: "FG Code",
      value: "fg_code",
    },
    {
      value: "product_code",
      label: "Product Code",
    },
    {
      label: "Product Type",
      value: "product_type",
      options: [
        { label: "HONDA", value: "HONDA" },
        { value: "AMARON", label: "AMARON" },
        { value: "HERO", label: "HERO" },
      ],
    },
  ];

  const { table } = useDataTable({
    data,
    columns,
    pageCount,
    filterFields,
    enableAdvancedFilter: true,
    defaultPerPage: 50,
    defaultSort: "created_at.desc",
  });
  const [showCreateProductCode, setShowCreateProductCode] =
    React.useState(false);
  return (
    <Shell className="gap-2">
      <div className="container mx-auto py-1"></div>
      <DataTable table={table}>
        <DataTableAdvancedToolbar table={table} filterFields={filterFields}>
          <CreateProductCode
            open={showCreateProductCode}
            onOpenChange={setShowCreateProductCode}
          />
         
        </DataTableAdvancedToolbar>
      </DataTable>
    </Shell>
  );
};
