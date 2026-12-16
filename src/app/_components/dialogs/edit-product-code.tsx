"use client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Form,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  updateProductCodeSchema,
  type UpdateProductCodeSchema,
} from "@/lib/schema/product-code";
import { zodResolver } from "@hookform/resolvers/zod";
import { type ProductCode as product_code } from "@/server/db/schema";
import React from "react";
import { useForm } from "react-hook-form";
import { api } from "@/trpc/react";
import { toast, useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import { ToastAction } from "@/components/ui/toast";
import { ReloadIcon } from "@radix-ui/react-icons";

interface ViewProductCodeProps
  extends React.ComponentPropsWithoutRef<typeof Dialog> {
  productCode: product_code;
}

export function EditProductCode({
  productCode,
  ...props
}: ViewProductCodeProps) {
  const [open, setOpen] = React.useState(props.open);
  const [isUpdatePending, startUpdateTransition] = React.useTransition();

  const form = useForm<UpdateProductCodeSchema>({
    resolver: zodResolver(updateProductCodeSchema),
    defaultValues: {
      description: productCode.description,
      fg_code: productCode.fg_code,
      product_code: productCode.product_code,
      product_type: productCode.product_type as any,
      status: productCode.status === 1 ? 'Active' : "Inactive",
    },
  });

  const { toast } = useToast();
  const router =useRouter()

  const createProductCode = api.productCode.updateProductCode.useMutation({
    onSuccess: () => {
      setOpen(false);
      router.refresh();
      toast({
        title: "Product Code Added Successfully",
        action: <ToastAction altText="Close">Close</ToastAction>,
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Something Went Wrong",
        action: <ToastAction altText="Close">Close</ToastAction>,
      });
    },
  });

  function onSubmit(input: UpdateProductCodeSchema) {
    startUpdateTransition(async () => {
      await createProductCode.mutateAsync({
        id : productCode.id,
        description: input.description,
        fg_code: input.fg_code,
        product_type: input.product_type,
        product_code: input.product_code,
        status: input.status === "Active" ? 1 : 0,
      });
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className=" text-xs " variant="ghost" size={"xs"}>
          <div className=" text-start text-xs"> Edit </div>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[405px]">
        <DialogHeader>
          <DialogTitle>Edit Product Code </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="product_code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Code</FormLabel>
                  <FormControl>
                    <Input className="resize-none" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="fg_code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>FG Code</FormLabel>

                  <FormControl>
                    <Input className="resize-none" {...field} />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="product_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Type</FormLabel>

                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="capitalize">
                        <SelectValue  />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectGroup>
                        {['HONDA',"AMARON",'HERO'].map((item) => (
                          <SelectItem
                            key={item}
                            value={item}
                            className="capitalize"
                          >
                            {item}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Status</FormLabel>

                
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="capitalize">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectGroup>
                        {['Active',"Inactive"].map((item) => (
                          <SelectItem
                            key={item}
                            value={item}
                            className="capitalize"
                          >
                            {item}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>

                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>

                  <FormControl>
                    <Textarea className="resize-none" {...field} />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2 pt-2 sm:space-x-0">
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button  disabled={isUpdatePending}>
             
                 {isUpdatePending && (
                   <ReloadIcon
                     className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                  />
             )} 
                Modify
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
