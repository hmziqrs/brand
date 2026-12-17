import { error } from "@sveltejs/kit";
import type { PageLoad } from "./$types";
import roster from "../../../../../../../packages/brand-roster/pieces.json";
import fixtures from "../../../../../../../packages/brand-roster/markup-fixtures.json";

type Fixture = {
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
  functions?: Record<string, string>;
  skip?: string;
  wrap?: string;
};
const table: Record<string, Fixture> = fixtures.fixtures;

export const load: PageLoad = ({ params }) => {
  const piece = roster.pieces.find((entry) => entry.name === params.name.replace(/#.*$/, ""));
  const fixture = table[params.name];
  if (!piece?.svelteFile || !fixture || fixture.skip) error(404, "Not a visual fixture");
  return {
    file: piece.svelteFile,
    props: fixture.props ?? {},
    slots: fixture.slots ?? {},
    functions: fixture.functions ?? {},
    wrap: fixture.wrap,
  };
};
