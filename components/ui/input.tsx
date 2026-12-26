import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "placeholder:text-subtle selection:bg-butter selection:text-ink h-12 w-full min-w-0 rounded-2xl border border-input bg-card px-4 text-[15px] transition-[color,box-shadow,border-color] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-sky-deep focus-visible:ring-[3px] focus-visible:ring-sky",
        "dark:focus-visible:ring-sky-deep/40",
        "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
