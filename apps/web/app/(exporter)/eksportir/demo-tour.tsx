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

// The demo story as a timeline for judges, shown only to the demo exporter. Done steps go grey so the
// next one stands out.
export async function DemoTour() {
  const exporter = await exporterProfile();
  if (!exporter?.isDemo) return null;
  const steps = tourSteps(await tourFacts());
  const next = nextStepIndex(steps);
  const current = next === -1 ? null : steps[next];

  return (
    <section aria-labelledby="tur-demo" className="card grid gap-8 p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        <h2 id="tur-demo" className="text-title-3-semibold">
          Tur demo
        </h2>
        {current ? (
          <>
            <p className="text-body-2-semibold tabular-nums text-accent-700">
              Langkah {next + 1} dari {steps.length}
            </p>
            <p className="text-title-2-semibold">{current.title}</p>
            <p className="text-body-regular text-text-secondary">{current.note}</p>
            <StepAction step={current} className={cx(buttonClass("primary"), "mt-1 w-fit")}>
              {current.as === "farmer" ? "Masuk sebagai petani" : "Mulai langkah ini"} <ArrowRightIcon size={16} />
            </StepAction>
          </>
        ) : (
          <>
            <p className="text-title-2-semibold">Semua langkah sudah dicoba</p>
            <p className="text-body-regular text-text-secondary">Reset demo mengembalikan data ke awal, lalu tur dimulai lagi.</p>
          </>
        )}
      </div>

      <ol className="flex flex-col">
        {steps.map((step, i) => {
          const active = i === next;
          const last = i === steps.length - 1;
          return (
            <li key={step.title} aria-current={active ? "step" : undefined} className="relative flex gap-3">
              {/* The line joining the steps. */}
              {!last && <span aria-hidden="true" className={cx("absolute top-8 bottom-0 left-[15px] w-0.5", step.done ? "bg-accent-500/40" : "bg-neutral-200")} />}
              <span
                aria-hidden="true"
                className={cx(
                  "relative z-10 mt-1 flex size-8 shrink-0 items-center justify-center rounded-full text-body-2-semibold tabular-nums",
                  step.done ? "bg-neutral-200 text-text-tertiary" : active ? "bg-accent-700 text-text-white ring-4 ring-accent-100" : "border-2 border-neutral-300 bg-background-primary-default text-text-secondary",
                )}
              >
                {step.done ? <CheckIcon size={16} /> : i + 1}
              </span>
              <StepAction
                step={step}
                className={cx(
                  "mb-2 flex min-h-10 flex-1 items-center rounded-lg px-2 py-1.5 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-500",
                  step.done && "text-body-2-regular text-text-tertiary line-through decoration-neutral-300 hover:bg-neutral-100",
                  active && "text-body-semibold text-text-primary",
                  !step.done && !active && "text-body-2-regular text-text-secondary hover:bg-neutral-100",
                )}
              >
                {step.title}
                {step.done && <span className="sr-only"> (sudah)</span>}
              </StepAction>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
