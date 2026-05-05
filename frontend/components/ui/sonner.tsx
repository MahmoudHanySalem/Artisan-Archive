"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckIcon, InfoIcon, TriangleAlertIcon, XIcon, Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

const IconBadge = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => (
  <span
    className={cn(
      "grid size-7 place-items-center rounded-full text-white shrink-0",
      className
    )}
  >
    {children}
  </span>
)

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <IconBadge className="bg-primary">
            <CheckIcon className="size-4" strokeWidth={3} />
          </IconBadge>
        ),
        info: (
          <IconBadge className="bg-accent-teal">
            <InfoIcon className="size-4" strokeWidth={2.5} />
          </IconBadge>
        ),
        warning: (
          <IconBadge className="bg-warning">
            <TriangleAlertIcon className="size-4" strokeWidth={2.5} />
          </IconBadge>
        ),
        error: (
          <IconBadge className="bg-destructive">
            <XIcon className="size-4" strokeWidth={3} />
          </IconBadge>
        ),
        loading: (
          <IconBadge className="bg-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" />
          </IconBadge>
        ),
      }}
      toastOptions={{
        classNames: {
          toast: "cn-toast",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
