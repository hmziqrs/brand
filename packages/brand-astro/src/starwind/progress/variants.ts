import { tv } from "tailwind-variants";
export const progress = tv({
  base: "flex flex-wrap gap-3",
});
export const progressTrack = tv({
  base: "relative flex h-2 w-full items-center overflow-x-hidden rounded-full bg-muted",
});
export const progressIndicator = tv({
  base: "h-full transition-all",
  variants: {
    variant: {
      default: "bg-primary",
      primary: "bg-primary",
      secondary: "bg-secondary",
      info: "bg-info",
      success: "bg-success",
      warning: "bg-warning",
      error: "bg-destructive",
    },
    indeterminate: {
      true: "absolute inset-y-0 start-0 w-3/4",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});
