import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type ProductCode as product_code } from "@/server/db/schema";
import React from "react";

interface ViewProductCodeProps
  extends React.ComponentPropsWithoutRef<typeof Dialog> {
  productCode: product_code;
}

export function ViewProductCode({
  productCode,
  ...props
}: ViewProductCodeProps) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog {...props} >
      <DialogTrigger asChild>
        <Button className=" text-xs " variant="leaf" size={"xs"}>
          <div className=" text-start text-xs"> View </div>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[405px]">
        <DialogHeader>
          <DialogTitle>Product Code Info</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 items-center gap-4">
            <Card title={"FG Code"} data={productCode.fg_code} />
            <Card title={"Product Code"} data={productCode.product_code} />
          </div>
          <div className="grid grid-cols-2 items-center gap-4">
            <Card title={"Product Type"} data={productCode.product_type ?? "---"} />
            <Card title={"Product Status"} data={productCode.status === 1 ? 'Active' : 'Inactive'} />
          </div>
          <div className="grid grid-cols-1 items-center gap-4">
            <Card title={"Product Description"} data={productCode.description ?? "---"} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const Card = ({ title, data }: { title: string; data: string }) => {
  return (
    <div className="rounded border-2 border-primary/40 bg-primary/20 p-4 text-xs font-semibold">
      <div>{title}</div>
      <div className="py-1 font-bold text-xs">{data}</div>
    </div>
  );
};
