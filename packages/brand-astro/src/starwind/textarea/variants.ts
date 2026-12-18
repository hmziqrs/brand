import { tv } from "tailwind-variants";

export const textarea = tv({
  base: "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-control border bg-transparent shadow-raised transition-[color,box-shadow] focus-visible:ring-3 aria-invalid:ring-3 flex field-sizing-content w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
  variants: {
    size: {
      sm: "min-h-12 px-2 py-1 text-sm",
      default: "min-h-16 px-3 py-2 text-base md:text-sm",
      lg: "min-h-20 px-4 py-3 text-lg md:text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
});
