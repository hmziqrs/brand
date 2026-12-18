import { tv } from "tailwind-variants";

import { input } from "../input/variants";
import { labelBase } from "../label/variants";

export const field = tv({
  base: "data-[invalid]:not-data-[invalid=false]:text-destructive gap-3 group/field flex w-full",
  variants: {
    orientation: {
      vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
      horizontal:
        "flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
      responsive:
        "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px",
    },
  },
  defaultVariants: {
    orientation: "vertical",
  },
});

export const fieldContent = tv({
  base: "flex min-w-0 flex-col gap-2",
});

export const fieldControl = input;

export const fieldDescription = tv({
  base: "text-muted-foreground text-start text-sm [[data-variant=legend]+&]:-mt-2 font-normal group-has-data-horizontal/field:text-balance last:mt-0 nth-last-2:-mt-1 [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
});

export const fieldError = tv({
  base: "text-destructive text-sm font-normal",
});

export const fieldGroup = tv({
  base: "gap-8 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4 group/field-group @container/field-group flex w-full flex-col",
  variants: {
    variant: {
      default: "",
      outline: "rounded-control border p-4",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export const fieldItem = tv({
  base: "flex items-start gap-3",
});

export const fieldLabel = tv({
  base: [
    labelBase,
    "has-data-checked:bg-primary/5 has-data-checked:border-primary/30 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10 group-data-[disabled=true]/field:opacity-50 has-[>[data-slot=field]]:rounded-control has-[>[data-slot=field]]:border has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-muted/50 has-[>[data-slot=field]]:has-[:focus-visible]:border-ring has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50 has-[>[data-slot=field]]:has-[:focus-visible]:ring-3 *:data-[slot=field]:p-3 group/field-label peer/field-label flex w-fit has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
  ],
  variants: {
    size: {
      sm: "text-xs",
      default: "text-sm",
      lg: "text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export const fieldLegend = tv({
  base: "mb-3 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base",
});

export const fieldSeparator = tv({
  base: ["relative -my-2 h-5 text-sm", "group-data-[variant=outline]/field-group:-mb-2"],
});

export const fieldSeparatorContent = tv({
  base: ["bg-background text-muted-foreground", "relative mx-auto block w-fit px-2"],
});

export const fieldSet = tv({
  base: [
    "flex min-w-0 flex-col gap-6 border-0 p-0",
    "disabled:pointer-events-none disabled:opacity-70 data-disabled:pointer-events-none data-disabled:opacity-70",
  ],
});

export const fieldTitle = tv({
  base: "text-foreground font-medium leading-none",
});

export const fieldValidity = tv({
  base: "text-muted-foreground text-sm font-medium data-invalid:not-data-[invalid=false]:text-error data-valid:not-data-[valid=false]:text-success",
});
