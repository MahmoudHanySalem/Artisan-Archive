import * as React from "react";

import { cn } from "@/lib/utils";

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "default" | "wide" | "narrow";
  as?: "div" | "section" | "main" | "article";
}

const widthMap = {
  narrow: "max-w-[880px]",
  // default: "max-w-[1280px]",
  wide: "max-w-[1440px]",
} as const;

export default function Container({
  children,
  className,
  size = "default",
  as: Tag = "div",
  ...props
}: ContainerProps) {
  return (
    <Tag
      className={cn(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        // widthMap[size],
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
