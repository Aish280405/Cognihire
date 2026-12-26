import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "placeholder:text-subtle flex min-h-28 w-full rounded-2xl border border-input bg-card px-4 py-3 text-[15px] leading-relaxed transition-[color,box-shadow,border-color] outline-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-sky-deep focus-visible:ring-[3px] focus-visible:ring-sky dark:focus-visible:ring-sky-deep/40",
        "aria-invalid:ring-destructive/20 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
