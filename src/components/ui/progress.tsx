import * as React from "react";
import { cn } from "@/lib/utils";

export interface ProgressProps
  extends React.HTMLAttributes<HTMLDivElement> {
  /** 0-100. Omit (or pass undefined) for an indeterminate/animated bar. */
  value?: number;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, ...props }, ref) => {
    const determinate = typeof value === "number" && Number.isFinite(value);
    const clamped = determinate
      ? Math.min(100, Math.max(0, value as number))
      : 0;

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuenow={determinate ? clamped : undefined}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
          className,
        )}
        {...props}
      >
        <div
          className={cn(
            "h-full rounded-full bg-primary transition-all",
            !determinate && "w-1/3 animate-pulse",
          )}
          style={determinate ? { width: `${clamped}%` } : undefined}
        />
      </div>
    );
  },
);
Progress.displayName = "Progress";

export { Progress };
