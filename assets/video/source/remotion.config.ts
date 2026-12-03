import { Config } from "@remotion/cli/config"

import { webpackOverride } from "./scripts/webpack.ts"

// Bundle rules (scripts/webpack.ts): theme.css as text, fonts as URLs.
Config.overrideWebpackConfig(webpackOverride)
