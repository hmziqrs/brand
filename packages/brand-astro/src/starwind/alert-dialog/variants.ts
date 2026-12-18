import { tv } from "tailwind-variants";

export const alertDialogBackdrop = tv({
  base: [
    "fixed inset-0 z-50 hidden bg-scrim duration-200",
    "data-starting-style:!animate-none data-starting-style:opacity-0",
    "data-[state=open]:animate-in fade-in",
    "data-[state=closed]:animate-out data-[state=closed]:fill-mode-forwards fade-out",
  ],
});

export const alertDialogContent = tv({
  base: [
    "bg-background space-y-4 rounded-overlay border p-6 shadow-overlay sm:max-w-lg",
    "fixed top-[50%] left-[50%] z-50 w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%]",
    "data-starting-style:!animate-none data-starting-style:opacity-0",
    "data-[state=open]:animate-in fade-in will-change-transform duration-200",
    "data-[state=closed]:animate-out data-[state=closed]:fill-mode-forwards fade-out",
  ],
});

export const alertDialogDescription = tv({
  base: "text-muted-foreground",
});

export const alertDialogFooter = tv({
  base: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
});

export const alertDialogHeader = tv({
  base: "flex flex-col gap-2 text-center sm:text-start",
});

export const alertDialogTitle = tv({
  base: "font-heading text-xl font-semibold",
});

export const alertDialogAction = tv({
  base: "",
});

export const alertDialogCancel = tv({
  base: "",
});
