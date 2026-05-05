"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  XIcon,
  Loader2Icon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const IconBadge = ({
  children,
  className,
  ringClassName,
}: {
  children: React.ReactNode
  className?: string
  ringClassName?: string
}) => (
  <span
    className={cn(
      "relative grid size-7 shrink-0 place-items-center rounded-full",
      ringClassName
    )}
  >
    <span
      className={cn(
        "grid size-5 place-items-center rounded-full text-white",
        className
      )}
    >
      {children}
    </span>
  </span>
)

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-center"
      icons={{
        success: (
          <IconBadge className="bg-[#B85C38]" ringClassName="bg-[#B85C38]/20">
            <CheckIcon className="size-3" strokeWidth={3} />
          </IconBadge>
        ),
        info: (
          <IconBadge className="bg-[#4A90A4]" ringClassName="bg-[#4A90A4]/20">
            <InfoIcon className="size-3" strokeWidth={2.5} />
          </IconBadge>
        ),
        warning: (
          <IconBadge className="bg-[#D4882A]" ringClassName="bg-[#D4882A]/20">
            <TriangleAlertIcon className="size-3" strokeWidth={2.5} />
          </IconBadge>
        ),
        error: (
          <IconBadge className="bg-[#C0392B]" ringClassName="bg-[#C0392B]/20">
            <XIcon className="size-3" strokeWidth={3} />
          </IconBadge>
        ),
        loading: (
          <IconBadge className="bg-[#8E8882]" ringClassName="bg-[#8E8882]/20">
            <Loader2Icon className="size-3 animate-spin" />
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
