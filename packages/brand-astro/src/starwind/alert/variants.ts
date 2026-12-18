import { tv } from "tailwind-variants";

export const alert = tv({
  base: "grid gap-1 rounded-card border px-4 py-3 text-start text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pe-16 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-3 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4 group/alert relative w-full",
  variants: {
    variant: {
      default: "bg-card text-card-foreground",
      destructive: "text-destructive bg-card *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
      primary: "border-primary bg-primary/7 *:[svg]:text-primary",
      secondary: "border-secondary bg-secondary/7 *:[svg]:text-secondary",
      info: "border-info bg-info/7 *:[svg]:text-info",
      success: "border-success bg-success/7 *:[svg]:text-success",
      warning: "border-warning bg-warning/7 *:[svg]:text-warning",
      error: "border-destructive bg-destructive/7 *:[svg]:text-destructive",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export const alertDescription = tv({
  base: "",
});

export const alertTitle = tv({
  base: "font-heading mb-2 flex items-center gap-2 text-lg font-medium",
});
