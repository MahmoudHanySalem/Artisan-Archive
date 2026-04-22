import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[6px] border border-transparent bg-clip-padding text-sm font-semibold tracking-[0.35px] whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 font-[family-name:var(--font-display),var(--font-sans),sans-serif]",
  {
    variants: {
      variant: {
        default:
          "text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] hover:brightness-105 active:brightness-95",
        brand:
          "text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] hover:brightness-105 active:brightness-95",
        outline:
          "border-border bg-background text-ink hover:bg-muted aria-expanded:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[#f3e5dd] aria-expanded:bg-[#f3e5dd]",
        ghost:
          "text-ink hover:bg-muted aria-expanded:bg-muted",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        teal:
          "text-white bg-accent-teal hover:brightness-110 active:brightness-95 shadow-[0_1px_2px_rgba(0,0,0,0.05)]",
        link:
          "text-primary underline-offset-4 hover:underline shadow-none",
      },
      size: {
        default:
          "h-11 gap-2 px-4 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "h-7 gap-1 px-2 text-xs rounded-[4px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 px-3 text-[13px] rounded-[5px]",
        lg: "h-12 gap-2 px-6 text-base",
        xl: "h-14 gap-2 px-8 text-base",
        icon: "size-11",
        "icon-xs": "size-7 rounded-[4px] [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 rounded-[5px]",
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
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
