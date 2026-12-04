import Link from "next/link";
import { DemoSwitch } from "@/components/demo-switch";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { nextStepIndex, tourSteps } from "@/lib/demo-tour";
import { buttonClass } from "@/lib/ui";
import { cx } from "@/utils/cx";
import { exporterProfile, tourFacts } from "./data";

// The demo story as a checklist for judges, shown only to the demo exporter.
export async function DemoTour() {
  const exporter = await exporterProfile();
  if (!exporter?.isDemo) return null;
  const steps = tourSteps(await tourFacts());
  const next = nextStepIndex(steps);
  const tracked = steps.filter((s) => s.done !== null);
  const done = tracked.filter((s) => s.done).length;

  return (
    <details open={next !== -1} className="group card p-0">
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-3xl p-4 outline-none focus-visible:ring-2 focus-visible:ring-accent-500 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-0.5">
          <span className="text-title-3-semibold">Tur demo, sekitar 3 menit</span>
          <span className="text-body-2-regular text-text-secondary">
            {next === -1
              ? "Semua langkah sudah dicoba. Reset demo mengembalikan data ke awal."
              : "Ikuti alur seorang eksportir dari kebun yang ditandai satelit sampai dossier untuk pembeli Eropa."}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span className="text-body-2-semibold tabular-nums text-text-secondary">
            {done} dari {tracked.length} langkah
          </span>
          <span aria-hidden="true" className="flex gap-1">
            {tracked.map((s, i) => (
              <span key={i} className={cx("h-1.5 w-5 rounded-full", s.done ? "bg-accent-500" : "bg-neutral-200")} />
            ))}
          </span>
          <span className="text-body-2-semibold text-accent-700 group-open:hidden">Buka</span>
          <span className="hidden text-body-2-semibold text-accent-700 group-open:inline">Tutup</span>
        </span>
      </summary>

      <ol className="grid gap-2 border-t border-separator-border p-4 sm:grid-cols-2 sm:px-5 xl:grid-cols-4">
        {steps.map((step, i) => {
          const current = i === next;
          const label = current ? "Mulai langkah ini" : "Buka";
          const action = cx(buttonClass(current ? "primary" : "secondary", "small"), "mt-auto w-fit");
          return (
            <li
              key={step.title}
              aria-current={current ? "step" : undefined}
              className={cx(
                "flex flex-col gap-2 rounded-2xl border p-3",
                current ? "border-accent-500 bg-accent-50" : "border-separator-border",
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cx(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-caption-1-semibold tabular-nums",
                    step.done ? "bg-accent-500 text-text-white" : current ? "bg-accent-700 text-text-white" : "bg-neutral-100 text-text-secondary",
                  )}
                >
                  {step.done ? <CheckIcon size={14} /> : i + 1}
                </span>
                <span className="text-body-semibold">{step.title}</span>
                {step.done && <span className="sr-only">(sudah)</span>}
              </span>
              <span className="text-body-2-regular text-text-secondary">{step.note}</span>
              {step.as === "farmer" ? (
                <DemoSwitch role="farmer" next={step.href} className={action}>
                  Masuk sebagai petani <ArrowRightIcon size={14} />
                </DemoSwitch>
              ) : (
                <Link href={step.href} className={action}>
                  {label} <ArrowRightIcon size={14} />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
