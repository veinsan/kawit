import Link from "next/link";
import { DemoSwitch } from "@/components/demo-switch";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { nextStepIndex, tourSteps, type TourStep } from "@/lib/demo-tour";
import { buttonClass } from "@/lib/ui";
import { cx } from "@/utils/cx";
import { exporterProfile, tourFacts } from "./data";

// Opens a step: a link, or for the farmer step a switch to the demo farmer.
function StepAction({ step, className, children }: { step: TourStep; className: string; children: React.ReactNode }) {
  return step.as === "farmer" ? (
    <DemoSwitch role="farmer" next={step.href} className={className}>
      {children}
    </DemoSwitch>
  ) : (
    <Link href={step.href} className={className}>
      {children}
    </Link>
  );
}

// The demo story as a checklist for judges, shown only to the demo exporter.
export async function DemoTour() {
  const exporter = await exporterProfile();
  if (!exporter?.isDemo) return null;
  const steps = tourSteps(await tourFacts());
  const next = nextStepIndex(steps);
  const current = next === -1 ? null : steps[next];

  return (
    <section aria-labelledby="tur-demo" className="card grid gap-6 p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="flex flex-col gap-2">
        <h2 id="tur-demo" className="text-body-2-regular text-text-secondary">
          Tur demo, sekitar 3 menit
          {current && <span className="tabular-nums"> (langkah {next + 1} dari {steps.length})</span>}
        </h2>
        {current ? (
          <>
            <p className="text-title-3-semibold">{current.title}</p>
            <p className="text-body-2-regular text-text-secondary">{current.note}</p>
            <StepAction step={current} className={cx(buttonClass("primary"), "mt-2 w-fit")}>
              {current.as === "farmer" ? "Masuk sebagai petani" : "Mulai langkah ini"} <ArrowRightIcon size={16} />
            </StepAction>
          </>
        ) : (
          <>
            <p className="text-title-3-semibold">Semua langkah sudah dicoba</p>
            <p className="text-body-2-regular text-text-secondary">Reset demo mengembalikan data ke awal, lalu tur dimulai lagi.</p>
          </>
        )}
      </div>

      <ol className="grid content-start gap-x-4 gap-y-1 sm:grid-cols-2">
        {steps.map((step, i) => {
          const active = i === next;
          return (
            <li key={step.title} aria-current={active ? "step" : undefined}>
              <StepAction
                step={step}
                className={cx(
                  "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-body-2-regular outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-500",
                  active ? "bg-accent-50 text-text-primary" : "hover:bg-neutral-100",
                  step.done ? "text-text-secondary" : "text-text-primary",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-caption-1-semibold tabular-nums",
                    step.done ? "bg-accent-500 text-text-white" : active ? "bg-accent-700 text-text-white" : "border border-separator-border text-text-secondary",
                  )}
                >
                  {step.done ? <CheckIcon size={14} /> : i + 1}
                </span>
                <span className={cx("min-w-0 flex-1", active && "font-semibold")}>{step.title}</span>
                {step.done && <span className="sr-only">(sudah)</span>}
              </StepAction>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
