/* eslint-disable @typescript-eslint/no-floating-promises */
"use client";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  BatteryChargingIcon,
  BatteryMedium,
  Bell,
  Box,
  CircleUser,
  Clock,
  Home,
  LineChart,
  LogOutIcon,
  Menu,
  Package,
  Package2,
  Search,
  Settings,
  ShoppingCart,
  TimerIcon,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/them-toggle";
import { signOut, useSession } from "next-auth/react";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";

interface LayoutProps {
  children: any;
  user?: any;
}

const sidebarData = [
  {
    name: "Production Report",
    href: "/",
    icon: Settings,
  },
  {
    name: "Periodic Production Report",
    href: "/periodic-production-report",
    icon: TimerIcon,
  },
  {
    name: " Battery Serial No. Report",
    href: "/battery-serial-no-report",
    icon: Package,
  },
  {
    name: " Battery Formation No. Report",
    href: "/battery-formation-no-report",
    icon: BatteryMedium,
  },
  {
    name: "Double Time Scanned Report",
    href: "/double-time-scanned-report",
    icon: Clock,
  },
  {
    name: "Product Code",
    href: "/product-code",
    icon: Box,
  },
];

export const Layout = ({ children ,user}: LayoutProps) => {
  const [active, setActive] = useState("/");
  const router = useRouter();
  const path = usePathname();
  const toaster  = useToast()

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[300px_1fr]">
      <div className="hidden border-r bg-muted/40 md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[80px] lg:px-6">
            <Link href="/" className="flex  items-center gap-2 font-semibold">
              <img
                width={"60px"}
                height={"60px"}
                src="https://i.ibb.co/BfkpffB/Amara-Raja-Batteries-Limited-invest-in-Ino-Bat-Auto-removebg-preview-1.png"
                alt=""
              />
              <div className="grid py-1">
                <p className="text-center uppercase">Amararaja </p>
                <span className=" text-[10px] text-gray-300">
                  Gotta be a better way{" "}
                </span>
              </div>
            </Link>
          </div>
          <div className="flex-1 pt-10">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
              {sidebarData.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setActive(item.href)}
                  className={cn(
                    path === item.href
                      ? " dark:bg-muted dark:text-primary bg-primary text-white"
                      : "text-muted-foreground",
                    "flex items-center gap-3 rounded-lg px-3  py-4  transition-all hover:text-primary ",
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[80px] lg:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <nav className="grid gap-2 text-lg font-medium">
                {/* */}
                <Link
                  href="#"
                  className="flex items-center gap-2 text-lg font-semibold"
                >
                  <img
                    width={"20px"}
                    height={"20px"}
                    src="https://i.ibb.co/BfkpffB/Amara-Raja-Batteries-Limited-invest-in-Ino-Bat-Auto-removebg-preview-1.png"
                    className="-mt-1"
                  />
                  <span className="sr-only">Acme Inc</span>
                </Link>
                {sidebarData.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setActive(item.href)}
                    className={cn(
                      path === item.href
                        ? " bg-muted text-primary"
                        : "text-muted-foreground",
                      "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-sm hover:text-primary",
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1"></div>
          {user ? <Badge>Plant Code : {user.user.plantCode}</Badge> : null}

          <ThemeToggle/>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <CircleUser className="h-5 w-5" />
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Link href="/auth/forgot-password" className="flex space-x-4">
                  <div>
                    <ChangePasswordIcon />
                  </div>{" "}
                  <div>Reset Password</div>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />
              <DropdownMenuItem className="flex space-x-4" onClick={() => {signOut()

                router.push('/auth/login')
                toaster.toast({
                  title: "Successfull",
                  description: "Logout Sucessfully",
                  action: (
                    <ToastAction altText="Try again">Close</ToastAction>
                  ),
                });
              }}>
                <div>
                  <LogOutIcon className={`h-[18px] w-[18px]`} />
                </div>
                <div>Logout</div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export const ChangePasswordIcon = () => {
  const { theme } = useTheme();

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill={theme === 'light' ? 'black' : 'none'}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M6 7.5V6C6 3.92925 6.92925 2.25 9 2.25C11.0707 2.25 12 3.92925 12 6V7.5M9 11.8125V11.4375M12 11.8125V11.4375M6 11.8125V11.4375M2.625 13.35V9.9C2.625 9.06 2.625 8.64 2.7885 8.31975C2.93218 8.03724 3.16166 7.8075 3.444 7.6635C3.765 7.50075 4.185 7.50075 5.025 7.50075H12.975C13.815 7.50075 14.235 7.50075 14.556 7.6635C14.8382 7.80731 15.0677 8.03677 15.2115 8.319C15.375 8.64 15.375 9.06 15.375 9.9V13.35C15.375 14.19 15.375 14.61 15.2115 14.931C15.0677 15.2132 14.8382 15.4427 14.556 15.5865C14.235 15.75 13.815 15.75 12.975 15.75H5.025C4.185 15.75 3.765 15.75 3.444 15.5865C3.16177 15.4427 2.93231 15.2132 2.7885 14.931C2.625 14.6108 2.625 14.1907 2.625 13.35Z"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
