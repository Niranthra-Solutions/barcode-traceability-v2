import { z } from "zod";

export const batterySerialNoSchema = z.object({
  battery_serial_no: z.string({
    required_error: "Battery Serial No. Required",
  }),
});

export type BatterySerialNoSchema = z.infer<typeof batterySerialNoSchema>;

export const batteryFormationNoSchema = z.object({
  barcode: z.string({ required_error: "Battery Fromation No. is Required" }),
  serial_no: z.string().optional(),
  productcode: z.string().optional(),
  created_at: z.date().optional(),
  shift: z.string().optional(),
});

export type BatteryFormationNoSchema = z.infer<typeof batteryFormationNoSchema>;

export const periodicProductionSchema = z.object({
  from: z.date({ required_error: "From Date  is Required" }),
  to: z.date({ required_error: "To Date  is Required" }),
  lineno: z.string(),
  shift: z.string(),
  type: z.string(),
});

export type PeriodicProductionSchema = z.infer<typeof periodicProductionSchema>