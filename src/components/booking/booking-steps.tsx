"use client";

import { cn } from "@/lib/utils";

export interface StepDefinition {
  id: number;
  title: string;
  hint: string;
}

interface BookingStepsProps {
  steps: StepDefinition[];
  current: number;
  /** ไปขั้นตอนที่กดได้เฉพาะขั้นที่ผ่านมาแล้ว */
  onSelect: (step: number) => void;
  maxReached: number;
}

/** แถบบอกขั้นตอนการจองแบบจุด 1 - 2 - 3 */
export function BookingSteps({ steps, current, onSelect, maxReached }: BookingStepsProps) {
  return (
    <nav aria-label="ขั้นตอนการจองคิว" className="nb-card-flat p-4 sm:p-5">
      <ol className="flex items-start gap-2 sm:gap-4">
        {steps.map((step, index) => {
          const done = step.id < current;
          const active = step.id === current;
          const reachable = step.id <= maxReached;

          return (
            <li key={step.id} className="flex min-w-0 flex-1 items-start gap-2 sm:gap-3">
              <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                <button
                  type="button"
                  disabled={!reachable}
                  aria-current={active ? "step" : undefined}
                  onClick={() => onSelect(step.id)}
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold transition-colors",
                    active && "border-nb-line bg-nb-red text-white",
                    done && "border-nb-line bg-nb-blue text-white",
                    !active && !done && "border-nb-border bg-white text-nb-muted",
                    reachable && !active ? "cursor-pointer hover:border-nb-line" : "",
                  )}
                >
                  {done ? <span aria-hidden="true">✓</span> : step.id}
                  <span className="sr-only">
                    ขั้นตอนที่ {step.id}: {step.title}
                  </span>
                </button>

                <p
                  className={cn(
                    "mt-2 text-sm leading-tight",
                    active ? "font-semibold text-nb-ink" : "text-nb-muted",
                  )}
                >
                  {step.title}
                </p>
                <p className="hidden text-xs text-nb-muted sm:block">{step.hint}</p>
              </div>

              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-5 h-0.5 w-full flex-1 self-start",
                    step.id < current ? "bg-nb-blue" : "bg-nb-border",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
