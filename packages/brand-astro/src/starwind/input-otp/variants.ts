import { tv } from "tailwind-variants";

export const inputOtp = tv({
  base: "cn-input-otp group/input-otp flex items-center has-disabled:opacity-50 disabled:cursor-not-allowed",
});

export const inputOtpGroup = tv({
  base: "has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40 has-aria-invalid:border-destructive rounded-control has-aria-invalid:ring-3 flex items-center",
});

export const inputOtpSeparator = tv({
  base: "[&_svg:not([class*='size-'])]:size-4 flex items-center",
});

export const inputOtpSlot = tv({
  base: "dark:bg-input/30 border-input data-[active=true]:border-ring data-[active=true]:ring-ring/50 data-[active=true]:aria-invalid:ring-destructive/20 dark:data-[active=true]:aria-invalid:ring-destructive/40 aria-invalid:border-destructive data-[active=true]:aria-invalid:border-destructive group-data-[size=sm]/input-otp:size-8 group-data-[size=sm]/input-otp:text-xs group-data-[size=default]/input-otp:size-9 group-data-[size=default]/input-otp:text-sm group-data-[size=lg]/input-otp:size-11 group-data-[size=lg]/input-otp:text-base border-y border-e shadow-raised transition-all outline-none first:rounded-s-control first:border-s last:rounded-e-control data-[active=true]:ring-3 relative flex items-center justify-center data-[active=true]:z-10",
});
