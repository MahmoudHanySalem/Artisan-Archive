import * as React from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export interface Step {
  label: string;
  description?: string;
}

interface StepperProps {
  steps: Step[];
  current: number;
  className?: string;
}

export default function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol
      className={cn(
        "flex w-full items-start justify-between gap-2 sm:gap-4",
        className
      )}
    >
      {steps.map((step, i) => {
        const state =
          i < current ? "complete" : i === current ? "active" : "upcoming";
        return (
          <React.Fragment key={step.label}>
            <li className="flex min-w-0 flex-col items-center gap-2">
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition-colors",
                  state === "complete" &&
                    "border-transparent bg-primary text-white",
                  state === "active" &&
                    "border-transparent bg-primary text-white shadow-button",
                  state === "upcoming" &&
                    "border-[rgba(221,192,185,0.5)] bg-white text-ink-muted"
                )}
              >
                {state === "complete" ? (
                  <Check className="size-4" strokeWidth={2.5} />
                ) : (
                  i + 1
                )}
              </div>
              <span
                className={cn(
                  "truncate text-[10px] font-bold uppercase tracking-[0.14em]",
                  state === "active"
                    ? "text-primary"
                    : state === "complete"
                      ? "text-ink"
                      : "text-ink-muted"
                )}
              >
                {step.label}
              </span>
            </li>
            {i < steps.length - 1 ? (
              <div
                className={cn(
                  "mt-5 h-px min-w-4 flex-1 transition-colors",
                  i < current
                    ? "bg-primary"
                    : "bg-[rgba(221,192,185,0.5)]"
                )}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </ol>
  );
}
