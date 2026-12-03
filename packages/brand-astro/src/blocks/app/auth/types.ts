/** Returned by any async action; nothing or undefined means it worked. */
export type FormResult = { message: string; field?: string } | undefined;

export type Provider = {
  id: string;
  label: string;
  /** A simple-icons path. */
  icon: { path: string };
  href: string;
};

/** A password rule, as a server can send it: the pattern is a regex string. */
export type PasswordRule = { label: string; pattern: string };
