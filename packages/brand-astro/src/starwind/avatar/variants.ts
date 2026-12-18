import { tv } from "tailwind-variants";

export const avatar = tv({
  base: "size-8 rounded-full after:rounded-full data-[size=lg]:size-10 data-[size=sm]:size-6 group/avatar relative flex shrink-0 select-none after:absolute after:inset-0 after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten",
  variants: {
    variant: {
      default: "",
      primary: "after:border-primary",
      secondary: "after:border-secondary",
      info: "after:border-info",
      success: "after:border-success",
      warning: "after:border-warning",
      error: "after:border-error",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export const avatarFallback = tv({
  base: "bg-muted text-muted-foreground rounded-full flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs",
});

export const avatarImage = tv({
  base: "rounded-full aspect-square size-full object-cover",
});
