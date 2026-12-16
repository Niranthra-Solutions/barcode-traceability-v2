/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import { Layout } from "../_components/layout";

import * as React from "react";
import type { SearchParams } from "@/types";

import { api } from "@/trpc/server";
import { DataTableSkeleton } from "@/components/data-table/skeleton";
import { ProductCodeTabel } from "../_components/tables/product-code-table";
import { redirect } from "next/navigation";
import { getServerSession } from 'next-auth';
import { authOptions } from "@/server/auth";

export interface IndexPageProps {
  searchParams: SearchParams;
}



export default async function ProductCode({ searchParams }: IndexPageProps) {
  const { page, sort, per_page, fg_code, product_code, product_type } =
    searchParams;
  const productCodeData = await api.productCode.getProductCode({
    page: page ? Number(page) : 1,
    sort: sort ? String(sort) : "created_at.desc",
    per_page: per_page ? Number(per_page) : 50,
    fg_code: fg_code as string,
    product_code: product_code as string,
    product_type: product_type as string,
  });

  return (
    <Layout >
      <div className="px-10 pb-5 pt-3 text-center font-bold uppercase text-black dark:text-white">
        Product Code
      </div>
      <React.Suspense
        fallback={
          <DataTableSkeleton
            columnCount={5}
            searchableColumnCount={1}
            filterableColumnCount={2}
            cellWidths={["10rem", "20rem", "12rem", "12rem", "8rem"]}
            shrinkZero
          />
        }
      >
        {/**
         * Passing promises and consuming them using React.use for triggering the suspense fallback.
         * @see https://react.dev/reference/react/use
         */}
        <ProductCodeTabel
          data={productCodeData.data}
          pageCount={productCodeData.pageCount}
        />
      </React.Suspense>
    </Layout>
  );
}
