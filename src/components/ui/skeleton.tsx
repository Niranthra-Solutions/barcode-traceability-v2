import { cn } from "@/lib/utils"

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md dark:bg-gray-400/20 bg-gray-700/20", className)}
      {...props}
    />
  )
}

export { Skeleton }
