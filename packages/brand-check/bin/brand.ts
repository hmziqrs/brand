import type { Command } from "../src/cli/command.ts";

type CommandEntry = {
  name: string;
  summary: string;
  load: () => Promise<Command>;
};

const commands: readonly CommandEntry[] = [
  {
    name: "check",
    summary: "check source files and built pages against the brand rules",
    load: async () => (await import("../src/cli/check.ts")).check,
  },
  {
    name: "contrast",
    summary: "measure the contrast pairs in a palette, light and dark",
    load: async () => (await import("../src/cli/contrast.ts")).contrast,
  },
  {
    name: "doctor",
    summary: "check project config, packages, tools, icons, sitemap and built theme",
    load: async () => (await import("../src/cli/doctor.ts")).doctor,
  },
  {
    name: "families",
    summary: "list the component families and their drivers",
    load: async () => (await import("../src/cli/families.ts")).families,
  },
  {
    name: "find",
    summary: "find the primitive and driver for a UI need",
    load: async () => (await import("../src/cli/find.ts")).find,
  },
  {
    name: "hook",
    summary: "check the file an edit tool just wrote against the rules of the scope that owns it",
    load: async () => (await import("../src/cli/hook.ts")).hook,
  },
  {
    name: "lint",
    summary: "run oxlint with the shared preset",
    load: async () => (await import("../src/cli/lint.ts")).lint,
  },
  {
    name: "fmt",
    summary: "run oxfmt with the shared config",
    load: async () => (await import("../src/cli/fmt.ts")).fmt,
  },
  {
    name: "init",
    summary: "scaffold brand, oxlint and oxfmt configs",
    load: async () => (await import("../src/cli/init.ts")).init,
  },
  {
    name: "i18n",
    summary: "check the project's messages against the brand message packs",
    load: async () => (await import("../src/cli/i18n.ts")).i18n,
  },
  {
    name: "review",
    summary: "screenshot the built site next to reference sites",
    load: async () => (await import("../src/cli/review.ts")).review,
  },
  {
    name: "show",
    summary: "print a component's docs page as markdown",
    load: async () => (await import("../src/cli/show.ts")).show,
  },
  {
    name: "upgrade",
    summary: "move the brand packages to the latest version and list what it rejects",
    load: async () => (await import("../src/cli/upgrade.ts")).upgrade,
  },
];

const usage = `Usage: hmziq-brand <command> [paths...] [options]

Checks the hmziq brand rules.

Commands:
${commands.map((command) => `  ${command.name.padEnd(8)}  ${command.summary}`).join("\n")}

Run hmziq-brand <command> --help for a command's options.
Exit 1 when any finding is an error, 2 for usage and config errors.`;

async function main(argv: string[]): Promise<number> {
  const name = argv[0];
  if (name === "-h" || name === "--help") {
    console.log(usage);
    return 0;
  }
  const entry = commands.find((candidate) => candidate.name === name);
  if (entry === undefined) {
    console.error(`Unknown command ${name ?? "(none)"}\n\n${usage}`);
    return 2;
  }
  const command = await entry.load();
  return command.run(argv.slice(1), process.cwd());
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(2);
  },
);
