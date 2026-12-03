import * as React from "react"
import { Slot } from "@/modules/components/ui/slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/modules/lib/utils"

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-[transform,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:translate-y-0 motion-reduce:scale-100",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground border-2 border-foreground shadow-none hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#111111]",
        destructive:
          "bg-destructive text-destructive-foreground border-2 border-foreground shadow-[2px_2px_0px_0px_rgba(17,17,17,0.7)] hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_0px_rgba(17,17,17,0.7)]",
        outline:
          "border-2 border-foreground bg-transparent text-foreground hover:bg-primary/20 hover:text-foreground hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#111111]",
        secondary:
          "bg-foreground text-background border-2 border-foreground shadow-[2px_2px_0px_0px_#111111] hover:-translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#111111]",
        ghost: "text-foreground hover:bg-primary/20",
        link: "text-foreground underline-offset-4 hover:text-primary hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 px-3 gap-1.5 has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        icon: "size-9",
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
  variant,
  size,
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
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
