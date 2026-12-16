import { env } from "@/env";

export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: "Amararaja Barcode Traceability",
  description: "Amararaja Barcode Traceability",
  url: env.NODE_ENV === "development" ? "http://localhost:3000" : "",
};
