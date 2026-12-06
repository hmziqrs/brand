import { Config } from "@remotion/cli/config"

import { webpackOverride } from "./scripts/webpack.ts"

Config.overrideWebpackConfig(webpackOverride)
