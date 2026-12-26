import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 active:scale-[0.98]",
  {
    variants: {
      variant: {
        // Ink pill (paper pill in dark mode): main buttons
        default: "bg-primary text-primary-foreground shadow-lift hover:-translate-y-0.5 hover:bg-primary/90",
        // Coral: the hero action, voice
        coral: "bg-coral text-white shadow-lift hover:-translate-y-0.5 hover:bg-coral/90",
        // Deep sky: secondary accent
        sky: "bg-sky-deep text-white shadow-lift hover:-translate-y-0.5 hover:bg-sky-deep/90",
        // Soft sky surface
        soft: "bg-sky-soft text-sky-ink hover:bg-sky",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        outline: "border border-border bg-card text-foreground hover:bg-accent",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "text-foreground hover:bg-accent",
        link: "text-sky-ink underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 text-sm has-[>svg]:px-4",
        sm: "h-9 gap-1.5 px-4 text-[13px] has-[>svg]:px-3",
        lg: "h-13 px-7 text-[15px] has-[>svg]:px-6",
        icon: "size-10",
        "icon-sm": "size-8",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
