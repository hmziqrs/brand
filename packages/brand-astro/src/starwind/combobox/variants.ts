import { tv } from "tailwind-variants";

export const combobox = tv({
  base: "relative",
});

export const comboboxClear = tv({
  base: [
    "text-muted-foreground hover:text-foreground inline-flex shrink-0 items-center justify-center rounded-control transition-colors outline-none",
    "focus-visible:ring-outline/50 focus-visible:ring-2",
    "disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
    "[&>svg]:size-4 [&>svg]:shrink-0",
  ],
});

export const comboboxContent = tv({
  base: [
    "bg-popover text-popover-foreground z-50 min-w-[8rem] overflow-hidden rounded-overlay border shadow-overlay",
    "data-[state=open]:animate-in fade-in outline-none",
    "data-[state=closed]:animate-out data-[state=closed]:fill-mode-forwards fade-out",
    "origin-(--transform-origin) pointer-events-auto fixed isolate w-(--anchor-width) will-change-transform",
  ],
  variants: {
    size: {
      sm: "text-sm [&_[data-slot=combobox-group-label]]:text-xs",
      default: "text-base [&_[data-slot=combobox-group-label]]:text-sm",
      lg: "text-lg [&_[data-slot=combobox-group-label]]:text-base",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export const comboboxEmpty = tv({
  base: "text-muted-foreground px-3 py-6 text-center text-sm",
});

export const comboboxGroup = tv({
  base: "",
});

export const comboboxGroupLabel = tv({
  base: "text-muted-foreground px-2 py-2 font-medium",
});

export const comboboxInput = tv({
  base: [
    "placeholder:text-muted-foreground text-foreground flex h-full min-w-0 flex-1 appearance-none rounded-none border-0 bg-transparent py-1 pe-1 ps-3 shadow-none outline-none ring-0",
    "focus-visible:ring-0 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
    "aria-invalid:text-error aria-invalid:ring-0",
  ],
});

export const comboboxInputGroup = tv({
  base: [
    "w-auto transition-[color,box-shadow] focus-within:border-outline focus-within:ring-outline/50 focus-within:transition-none focus-within:ring-3",
    "has-[[data-slot=combobox-input][aria-invalid=true]]:border-error has-[[data-slot=combobox-input][aria-invalid=true]]:ring-error/40",
    "[&>[data-align=inline-end]:has(>div>button)]:-me-1",
  ],
  variants: {
    size: {
      sm: "h-8 text-sm [&_[data-slot=combobox-input]]:text-sm",
      default: "h-9 text-base [&_[data-slot=combobox-input]]:text-base",
      lg: "h-10 text-lg [&_[data-slot=combobox-input]]:text-lg",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export const comboboxItem = tv({
  base: [
    "data-highlighted:bg-accent data-highlighted:text-accent-foreground focus:bg-accent focus:text-accent-foreground relative flex w-full cursor-default items-center gap-2 rounded-overlay-inner py-2 pe-8 ps-2 outline-none select-none",
    "data-disabled:pointer-events-none data-disabled:opacity-50",
    "group/combobox-item [&>svg]:size-4 [&>svg]:shrink-0",
  ],
  variants: {
    inset: {
      true: "ps-8",
    },
    disabled: {
      true: "pointer-events-none opacity-50",
    },
  },
  defaultVariants: {
    inset: false,
    disabled: false,
  },
});

export const comboboxItemIndicator = tv({
  base: [
    "pointer-events-none absolute end-2 flex size-4 items-center justify-center opacity-0 transition-opacity",
    "data-[state=checked]:opacity-100 data-visible:opacity-100 data-hidden:opacity-0",
    "[&>svg]:size-4 [&>svg]:shrink-0",
  ],
});

export const comboboxItemText = tv({
  base: "flex flex-1 shrink-0 gap-2 whitespace-nowrap",
});

export const comboboxLabel = tv({
  base: "text-foreground text-sm font-medium",
});

export const comboboxList = tv({
  base: "max-h-96 overflow-x-hidden overflow-y-auto p-1",
});

export const comboboxSeparator = tv({
  base: "bg-border -mx-1 my-1 h-px",
});

export const comboboxTrigger = tv({
  base: "",
});

export const comboboxValue = tv({
  base: "truncate",
});
