import { parseArgs } from "node:util";
import { usageError, type Command } from "./command.ts";
import { docsUrl, registryIndex } from "./registry.ts";

export const familiesUsage = `Usage: hmziq-brand families [options]

Lists the component families: one line each, with the primitive, its drivers
and the docs URL.

Options:
  --compact    omit docs origin and empty drivers
  --json       print the families as compact JSON
  -h, --help   show this`;

export const families: Command = {
  name: "families",
  summary: "list the component families and their drivers",
  usage: familiesUsage,
  run(argv) {
    return Promise.resolve(execute(argv));
  },
};

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      help: { type: "boolean", short: "h", default: false },
      compact: { type: "boolean", default: false },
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
  const rows = registryIndex().families.map((family) => ({
    family: family.family,
    primitive: family.primitive,
    drivers: Object.keys(family.drivers),
    docs: family.docs === null ? null : docsUrl(family.docs),
  }));
  if (values.json) {
    console.log(JSON.stringify(rows));
    return 0;
  }
  for (const row of rows) {
    if (values.compact) {
      const drivers = row.drivers.length > 0 ? ` [${row.drivers.join("|")}]` : "";
      const path = row.docs ? `  ${row.docs.replace(/^https:\/\/brand\.hmziq\.rs/, "")}` : "";
      console.log(`${row.family}  ${row.primitive}${drivers}${path}`);
      continue;
    }
    const drivers = row.drivers.length > 0 ? row.drivers.join("|") : "none";
    console.log(`${row.family}  ${row.primitive}  drivers: ${drivers}  ${row.docs ?? ""}`.trimEnd());
  }
  return 0;
}
