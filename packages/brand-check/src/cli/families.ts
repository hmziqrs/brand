import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { docsUrl, registry } from "./registry.ts";

export const familiesUsage = `Usage: hmziq-brand families [options]

Lists the component families: one line each, with the primitive, its drivers
and the docs URL.

Options:
  --json       print the families as a JSON array
  -h, --help   show this`;

export const families: Command = {
  name: "families",
  summary: "list the component families and their drivers",
  usage: familiesUsage,
  run(argv) {
    return new Promise<number>((resolve) => resolve(execute(argv)));
  },
};

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      help: { type: "boolean", short: "h", default: false },
      json: { type: "boolean", default: false },
    },
  });
}

function execute(argv: string[]): number {
  let parsed: ReturnType<typeof parse>;
  try {
    parsed = parse(argv);
  } catch (error) {
    return usageError(error, familiesUsage);
  }
  const { values } = parsed;
  if (values.help) {
    console.log(familiesUsage);
    return 0;
  }
  const rows = registry.families.map((family) => ({
    family: family.family,
    primitive: family.primitive,
    drivers: Object.keys(family.drivers),
    docs: family.docs === null ? null : docsUrl(family.docs),
  }));
  if (values.json) {
    console.log(JSON.stringify(rows, null, 2));
    return 0;
  }
  for (const row of rows) {
    const drivers = row.drivers.length > 0 ? row.drivers.join("|") : "none";
    console.log(`${row.family}  ${row.primitive}  drivers: ${drivers}  ${row.docs ?? ""}`.trimEnd());
  }
  return 0;
}
