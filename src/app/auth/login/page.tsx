"use client";
import { LoginSchema } from "@/lib/schema/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

export default function Login() {
  const router = useRouter();
  const toaster = useToast();

  const form = useForm<z.infer<typeof LoginSchema>>({
    resolver: zodResolver(LoginSchema),
  });

  const onSubmit = async (values: z.infer<typeof LoginSchema>) => {
    const result = await signIn("credentials", {
      ...values,
      redirect: false,
    });
    console.log(result)
    if (result?.ok) {
      router.push("/");
    } else {
      toaster.toast({
        title: "An error occurred",
        description: "Invalid Credentials",
        action: <ToastAction altText="Try again">Close</ToastAction>,

      });
    }
  };
  return (
    <div className="min-w-screen flex max-h-screen min-h-screen flex-col items-center justify-center overflow-y-auto ">
      <div className="flex flex-col items-center gap-y-9">
        <div className="flex items-center gap-x-2">
          <div
            className="border-primaryacs hover:border-primarydark flex w-full flex-col  gap-y-8 rounded-xl border border-solid p-8 md:w-[420px] md:min-w-[420px]"
            style={{
              background:
              "radial-gradient(255.13% 255.13% at 50% 0%, rgba(25, 44, 67, 0.565) 0%, rgba(84, 178, 255, 0.25) 100%)",
              minHeight: "469px",
            }}
          >
            <div className="flex items-center justify-center">
              <img
                width={"200px"}
                height={"200px"}
                src="https://i.ibb.co/RgcG6Cy/logo-2-removebg-preview.png"
                alt=""
              />
            </div>
            <div className="grid gap-2 text-center">
            <h1 className="text-3xl font-bold">Login</h1>
            <p className="text-balance text-muted-foreground">
              Enter your email below to login to your account
            </p>
          </div>
            <div>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="flex w-full flex-col gap-y-10"
                >
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input                          
 placeholder="admin@amararaja.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          <div className="flex items-center justify-between pb-1">
                            <span>Password</span>
                            <Link
                              className="font-normal"
                              href="/auth/forgot-password"
                            >
                              Forgot Password?
                            </Link>
                          </div>
                        </FormLabel>
                        <FormControl>
                          <Input
                        
                            placeholder="*******"
                            type={"password"}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    className="w-full"
                    variant={"ghost"}
                    size={"default"}
                    type="submit"
                  >
                    <span className="btn-auth-txt gap-x-1">
                      Log In
                      {/* <AuthBtnArrow /> */}
                    </span>
                  </Button>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
