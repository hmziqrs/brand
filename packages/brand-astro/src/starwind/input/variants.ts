import { tv } from "tailwind-variants";

export const input = tv({
  base: "dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-control border bg-transparent shadow-raised transition-[color,box-shadow] focus-visible:ring-3 aria-invalid:ring-3 w-full min-w-0 outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
  variants: {
    size: {
      sm: "h-8 px-2 py-1 text-sm",
      default: "h-9 px-3 py-1 text-base md:text-sm",
      lg: "h-10 px-4 py-1 text-lg md:text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export const inputFile =
  "file:h-7 file:text-sm file:font-medium file:inline-flex file:border-0 file:bg-transparent file:text-foreground";
