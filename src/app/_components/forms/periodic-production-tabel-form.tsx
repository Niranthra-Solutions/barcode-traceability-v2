/* eslint-disable @typescript-eslint/no-unsafe-argument */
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
import { Label } from "@/components/ui/label";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type PeriodicProductionSchema,
  periodicProductionSchema,
} from "@/lib/schema/barcode";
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

export const PeriodicProductionTableForm = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const form = useForm<PeriodicProductionSchema>({
    resolver: zodResolver(periodicProductionSchema),
  });

  console.log(
    pathname.split("/").length > 2
      ? pathname.split("/")[2] === "Detail"
        ? "Detail Report"
        : "Summary Report"
      : null,
  );
  function onSubmit(input: PeriodicProductionSchema) {
    const newSearchParams = new URLSearchParams(searchParams);

    newSearchParams.set("from", input.from.toDateString());

    newSearchParams.set("to", input.to.toDateString());

    if (input.lineno) {
      newSearchParams.set("lineno", input.lineno);
    } else {
      newSearchParams.delete("lineno");
    }

    if (input.shift) {
      newSearchParams.set("shift", String(input.shift));
    } else {
      newSearchParams.delete("shift");
    }

    if (input.type) {
      input.type === "Summary Report"
        ? router.push(
            `${pathname.split("/")[0]}/${pathname.split("/")[1]}/summary?${newSearchParams.toString()}`,
            {
              scroll: false,
            },
          )
        : router.push(
            `${pathname.split("/")[0]}/${pathname.split("/")[1]}/detail?${newSearchParams.toString()}`,
            {
              scroll: false,
            },
          );
    } else {
      router.push(
        `${pathname.split("/")[0]}/${pathname.split("/")[1]}/summary?${newSearchParams.toString()}`,
        {
          scroll: false,
        },
      );
    }
  }
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="gird-cols-1 grid gap-4 gap-y-8 px-8 md:grid-cols-2 lg:grid-cols-3"
      >
        <FormField
          control={form.control}
          name="from"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <Label>
                {" "}
                From Date <span className={"text-red-600"}>*</span>
              </Label>

              <FormControl>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"default"}
                        className={cn(
                          "w-72 bg-white/10 pl-3 text-left font-normal text-black hover:border  hover:border-primary hover:bg-white/10 dark:text-white",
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
          name="to"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <Label>
                {" "}
                To Date <span className={"text-red-600"}>*</span>
              </Label>

              <FormControl>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"default"}
                        className={cn(
                          "w-72 bg-white/10 pl-3 text-left font-normal text-black  hover:border  hover:border-primary hover:bg-white/10 dark:text-white",
                          !field.value && "text-muted-foreground",
                        )}
                      >
                        {field.value ? format(field.value, "PPP") : null}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50 " />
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
          name="lineno"
          render={({ field }) => (
            <FormItem className=" ">
              <Label> Line No</Label>

              <FormControl>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-72 capitalize ">
                    <SelectValue className=" placeholder:text-muted-foreground " />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectGroup>
                    {["1", "2", "3" ,"4" ,"5"].map((item) => (
                      <SelectItem
                        key={item}
                        value={String(item)}
                        className="capitalize"
                      >
                        {item}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="shift"
          render={({ field }) => (
            <FormItem>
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
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <Label>
                Report Type<span className={"text-red-600"}>*</span>
              </Label>

              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger className="w-72 capitalize ">
                    <SelectValue className=" placeholder:text-muted-foreground " />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectGroup>
                    {["Summary Report", "Detail Report"].map((item) => (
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
        <Button size="sm" className="mt-8 w-[200px] hover:animate-in">
          <SearchIcon className="mr-2 size-4 animate-pulse" />
          Search
        </Button>
      </form>
    </Form>
  );
};
