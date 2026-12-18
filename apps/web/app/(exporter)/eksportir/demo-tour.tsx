import Link from "next/link";
import { DemoSwitch } from "@/components/demo-switch";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { nextStepIndex, tourSteps, type TourStep } from "@/lib/demo-tour";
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
    <section
      aria-labelledby="tur-demo"
      className="relative grid gap-6 overflow-hidden rounded-3xl border border-white/10 bg-accent-950 p-6 text-text-white lg:grid-cols-[minmax(0,11fr)_minmax(0,13fr)] lg:items-center"
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-3 text-body-2-regular text-white/65">
          <h2 id="tur-demo" className="font-semibold text-text-white">
            Tur demo
          </h2>
          {current && (
            <span className="tabular-nums">
              Langkah {next + 1} dari {steps.length}
            </span>
          )}
        </div>
        {current ? (
          <>
            <p className="text-title-2-semibold text-balance text-text-white">{current.title}</p>
            <p className="max-w-[46ch] text-body-2-regular text-white/75">{current.note}</p>
            <StepAction
              step={current}
              className="mt-1 inline-flex min-h-10 w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-body-2-semibold text-accent-950 transition-colors duration-150 hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-accent-gold outline-none"
            >
              {current.as === "farmer" ? "Masuk sebagai petani" : "Mulai langkah ini"} <ArrowRightIcon size={15} />
            </StepAction>
          </>
        ) : (
          <>
            <p className="text-title-2-semibold text-text-white">Semua langkah sudah dicoba</p>
            <p className="text-body-2-regular text-white/75">Reset demo mengembalikan data ke awal, lalu tur dimulai lagi.</p>
          </>
        )}
      </div>

      <ol className="grid gap-1.5 border-t border-white/10 pt-4 sm:grid-cols-2 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
        {steps.map((step, i) => {
          const active = i === next;
          return (
            <li key={step.title} aria-current={active ? "step" : undefined}>
              <StepAction
                step={step}
                className={cx(
                  "flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-body-2-regular outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent-gold",
                  active && "bg-white/12 font-semibold text-text-white",
                  step.done && "text-white/45 line-through decoration-white/25 hover:bg-white/6 hover:text-white/75",
                  !step.done && !active && "text-white/70 hover:bg-white/8 hover:text-text-white",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "flex size-5 shrink-0 items-center justify-center rounded-full text-caption-1-semibold tabular-nums",
                    step.done && "bg-white/12 text-white/70",
                    active && "bg-white text-accent-950",
                    !step.done && !active && "border border-white/25 text-white/65",
                  )}
                >
                  {step.done ? <CheckIcon size={12} /> : `0${i + 1}`}
                </span>
                <span className="truncate">{step.title}</span>
                {step.done && <span className="sr-only"> (sudah)</span>}
              </StepAction>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
