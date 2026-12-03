import { buttonStyles } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";

type ButtonVariant = keyof typeof buttonStyles.variant;
type ButtonSize = keyof typeof buttonStyles.size;

/** BoardUI's button classes for elements that cannot be a <Button>: Next links, file labels. */
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "medium", extra?: string): string {
  return cx(buttonStyles.base, buttonStyles.size[size], "gap-1.5 px-3", buttonStyles.variant[variant], extra);
}

/** BoardUI's input shell (components/base/input) for native controls in server-action forms,
 * which must work without client JavaScript. Hover and focus use the same ring tokens. */
export const fieldClass = cx(
  "min-h-9 w-full rounded-2lg bg-background-tertiary-default px-3 py-2 text-body-regular text-text-primary",
  "ring-2 ring-transparent ring-inset outline-none transition-[background-color,box-shadow] duration-150",
  "placeholder:text-text-tertiary hover:ring-border-button-hover focus:ring-border-button-active",
  "disabled:cursor-not-allowed disabled:opacity-60",
);

/** Navigation rows and quiet text actions, after BoardUI's sidebar rows: no fill at rest,
 * a tray on hover, one step darker on press. */
export const navRowClass = cx(
  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-body-medium text-text-secondary outline-none",
  "transition-colors duration-150 hover:bg-background-secondary-hover hover:text-text-primary",
  "active:bg-background-tertiary-default focus-visible:ring-2 focus-visible:ring-border-focus-ring",
);

/** The selected navigation row: BoardUI's raised selected state. */
export const navRowActiveClass = "bg-background-primary-default text-text-primary shadow-nav-selected hover:bg-background-primary-default";
