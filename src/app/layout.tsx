import "@/styles/globals.css";

import { Inter } from "next/font/google";
import { TRPCReactProvider } from "@/trpc/react";

import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ui/theme-provider";

import { cn } from "@/lib/utils";
import { TailwindIndicator } from "@/components/tailwind-indicator";

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata = {
  title: "Amararaja Barcode Traceablity",
  description: "Amararaja Barcode Traceablity",
  icons: [{ rel: "icon", url: "/favicon.ico" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={cn(
          " max-w-[100%] overflow-x-hidden font-sans",
          fontSans.variable,
        )}
      >
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <TRPCReactProvider>{children}</TRPCReactProvider>
          <Toaster position='top-center'/>
        </ThemeProvider>
        <TailwindIndicator/>
      </body>
    </html>
  );
}
