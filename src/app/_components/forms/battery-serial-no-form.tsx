"use client";

import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
  Form,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  batterySerialNoSchema,
  BatterySerialNoSchema,
} from "@/lib/schema/barcode";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";

export const BatterySerialNoForm = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const form = useForm<BatterySerialNoSchema>({
    resolver: zodResolver(batterySerialNoSchema),
  });

  function onSubmit(input: BatterySerialNoSchema) {
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set("battery_serial_no", input.battery_serial_no);
    newSearchParams.set("page", "1");

    router.push(`${pathname}?${newSearchParams.toString()}`, {
      scroll: false,
    });
  }
  return (
    <Form {...form} >
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex gap-4 px-8 ">
        <FormField
          control={form.control}
          name="battery_serial_no"
          render={({ field }) => (
            <FormItem className=" ">
                            <Label> Battery Serial No. <span className={"text-red-600"}>*</span></Label>

              <FormControl>
                <Input
                  className="w-72 resize-none"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button size="sm" className="mt-8 w-36 hover:animate-in">
          <SearchIcon className="mr-2 size-4 animate-pulse" />
          Search
        </Button>
      </form>
    </Form>
  );
};
