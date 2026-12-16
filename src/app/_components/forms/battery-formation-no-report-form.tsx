"use client";

import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
  Form,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { batteryFormationNoSchema } from "@/lib/schema/barcode";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { SearchIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon } from "@radix-ui/react-icons";
import { type BatteryFormationNoSchema } from "../../../lib/schema/barcode";

export const BatteryFormationNoForm = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const form = useForm<BatteryFormationNoSchema>({
    resolver: zodResolver(batteryFormationNoSchema),
  });

  function onSubmit(input: BatteryFormationNoSchema) {
    const newSearchParams = new URLSearchParams(searchParams);

    newSearchParams.set("barcode", input.barcode);

    if (input.serial_no) {
      newSearchParams.set("serial_no", input.serial_no);
    } else {
      newSearchParams.delete("serial_no");
    }

    if (input.productcode) {
      newSearchParams.set("productcode", input.productcode);
    } else {
      newSearchParams.delete("productcode");
    }

    if (input.created_at) {
      newSearchParams.set("created_at", input.created_at.toDateString());
    } else {
      newSearchParams.delete("created_at");
    }

    if (input.shift) {
      newSearchParams.set("shift", String(input.shift));
    } else {
      newSearchParams.delete("shift");
    }

    router.push(`${pathname}?${newSearchParams.toString()}`, {
      scroll: false,
    });
  }
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="gird-cols-1 grid gap-4 gap-y-8 px-8 md:grid-cols-2 lg:grid-cols-3"
      >
        <FormField
          control={form.control}
          name="barcode"
          render={({ field }) => (
            <FormItem className=" ">
              <Label>
                {" "}
                Battery Formation No <span className={"text-red-600"}>*</span>
              </Label>
              <FormControl>
                <Input className="w-72 resize-none" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="serial_no"
          render={({ field }) => (
            <FormItem className=" ">
              <Label>Serial No.</Label>

              <FormControl>
                <Input className="w-72 resize-none" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="productcode"
          render={({ field }) => (
            <FormItem className=" ">
              <Label> Product Code</Label>

              <FormControl>
                <Input className="w-72 resize-none" placeholder="" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="created_at"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <Label>Entry Date</Label>

              <FormControl>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"default"}
                        className={cn(
                          "w-72 bg-white/10 pl-3 text-left font-normal text-black hover:border hover:border-primary hover:bg-white/10 dark:text-white",
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        {field.value ? format(field.value, "PPP") : null}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={
                        field.value ? new Date(field.value ?? "") : new Date()
                      }
                      onSelect={field.onChange}
                      disabled={(date) =>
                        date > new Date() || date < new Date("1900-01-01")
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="shift"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              {" "}
              <Label>Shift</Label>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-72 capitalize ">
                    <SelectValue className=" placeholder:text-muted-foreground " />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectGroup>
                    {["A", "B", "C"].map((item) => (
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
        <Button size="sm" className=" mt-8 w-[200px] hover:animate-in">
          <SearchIcon className="mr-2 size-4 animate-pulse" />
          Search
        </Button>
      </form>
    </Form>
  );
};
