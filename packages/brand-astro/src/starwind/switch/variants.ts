import { tv } from "tailwind-variants";

export const switchWrapper = tv({
  base: "flex items-center",
});

export const switchButton = tv({
  base: "data-checked:bg-primary data-unchecked:bg-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 dark:data-unchecked:bg-input/80 shrink-0 rounded-full border border-transparent shadow-raised focus-visible:ring-3 aria-invalid:ring-3 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:border-transparent data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] peer group/switch relative inline-flex items-center transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50",
  variants: {
    variant: {
      primary: "aria-checked:border-primary focus-visible:border-primary/70 focus:ring-primary/50",
      secondary: "aria-checked:border-secondary focus-visible:border-secondary/70 focus:ring-secondary/50",
      default: "",
      info: "aria-checked:border-info focus-visible:border-info/70 focus:ring-info/50",
      success: "aria-checked:border-success focus-visible:border-success/70 focus:ring-success/50",
      warning: "aria-checked:border-warning focus-visible:border-warning/70 focus:ring-warning/50",
      error: "aria-checked:border-error focus-visible:border-error/70 focus:ring-error/50",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export const switchToggle = tv({
  base: "bg-background dark:data-unchecked:bg-foreground dark:data-checked:bg-primary-foreground rounded-full group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%_-_2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%_-_2px)] group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 pointer-events-none block ring-0 transition-transform rtl:group-data-[size=default]/switch:data-checked:-translate-x-[calc(100%_-_2px)] rtl:group-data-[size=sm]/switch:data-checked:-translate-x-[calc(100%_-_2px)]",
});

export const switchLabel = tv({
  base: "text-foreground ms-2 font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
  variants: {
    size: {
      sm: "text-sm",
      default: "text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
});
