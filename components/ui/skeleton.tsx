import { cn } from "cn";
import { Loader2Icon } from "lucide-react";
import * as React from "react";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

function Spinner({ className }: { className?: string }) {
  return <Loader2Icon className={cn("size-4 animate-spin", className)} aria-hidden />;
}

export { Skeleton, Spinner };
