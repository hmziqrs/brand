import { tv } from "tailwind-variants";

export const inputGroup = tv({
  base: "group/input-group border-input dark:bg-input/30 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[[data-slot][aria-invalid=true]]:border-destructive dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 h-9 rounded-control border shadow-raised transition-[color,box-shadow] in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-3 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-2 has-[>[data-align=inline-start]]:[&>input]:ps-2 relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto",
});

export const inputGroupAddon = tv({
  base: "text-muted-foreground h-auto gap-2 py-2 text-sm font-medium group-data-[disabled=true]/input-group:opacity-80 [&>kbd]:rounded-control-inner [&>svg:not([class*='size-'])]:size-4 flex cursor-text items-center justify-center select-none",
  variants: {
    align: {
      "inline-start": "ps-2 has-[>button]:-ms-1 has-[>kbd]:-ms-1 order-first",
      "inline-end": "pe-2 has-[>button]:-me-1 has-[>kbd]:-me-1 order-last",
      "block-start": "px-3 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2 order-first w-full justify-start",
      "block-end": "px-3 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2 order-last w-full justify-start",
    },
  },
  defaultVariants: {
    align: "inline-start",
  },
});

export const inputGroupButton = tv({
  base: "gap-2 rounded-control-inner text-sm flex items-center shadow-none",
  variants: {
    size: {
      xs: "h-6 gap-1 px-2 [&>svg:not([class*='size-'])]:size-4",
      sm: "",
      "icon-xs": "size-6 p-0 has-[>svg]:p-0",
      "icon-sm": "size-8 p-0 has-[>svg]:p-0",
    },
  },
  defaultVariants: {
    size: "xs",
  },
});
export const inputGroupInput = tv({
  base: "rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent flex-1",
});

export const inputGroupText = tv({
  base: [
    "text-muted-foreground gap-2 text-sm [&_svg:not([class*='size-'])]:size-4 flex items-center [&_svg]:pointer-events-none",
  ],
});

export const inputGroupTextarea = tv({
  base: "h-full flex-1 resize-none rounded-none border-0 shadow-none ring-0 outline-none focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent",
});
