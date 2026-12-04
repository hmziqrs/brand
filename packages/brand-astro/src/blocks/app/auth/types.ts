export type { FormResult, PasswordRule } from "@hmziq/brand-core/data";
import type { AuthProvider } from "@hmziq/brand-core/data";

export type Provider = AuthProvider & {
  /** A simple-icons path. */
  icon: { path: string };
};
