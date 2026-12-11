import { Config } from "@remotion/cli/config";

import { rspackOverride } from "./scripts/rspack.ts";

Config.setRspack(true);
Config.overrideRspackConfig(rspackOverride);
