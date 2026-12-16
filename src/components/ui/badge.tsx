import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full  dark:border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          " dark:bg-primary/40 bg-primary dark:border-primary/80 text-primary-foreground  shadow hover:bg-primary",
         
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          " dark:border-destructive/80 dark:bg-destructive/40 bg-destructive text-destructive-foreground shadow hover:bg-destructive",
        outline: "text-foreground",
        ghost: "hover:bg-primary/40 border border-primary/70 bg-primary/20 hover:text-accent-foreground",
        success:
          "dark:border-green-600/80 dark:bg-green-600/40 bg-green-600 text-primary-foreground shadow hover:bg-green-600",

      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
