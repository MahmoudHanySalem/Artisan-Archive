import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "group/badge inline-flex h-6 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.5px] whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground [a]:hover:brightness-110",
        brand:
          "bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white",
        soft:
          "bg-[#fbf2ee] text-ink-muted border-border/60",
        secondary:
          "bg-[#fbf2ee] text-ink-muted border-border/60",
        teal:
          "bg-accent-teal text-white",
        success:
          "bg-success/12 text-success border-success/20",
        warning:
          "bg-warning/15 text-warning border-warning/20",
        info:
          "bg-info/12 text-info border-info/20",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20",
        outline:
          "border-border text-ink [a]:hover:bg-muted",
        ghost:
          "text-ink-muted hover:bg-muted",
        link:
          "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
