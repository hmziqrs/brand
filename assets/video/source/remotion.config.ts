import { Config } from "@remotion/cli/config"

import { webpackOverride } from "./scripts/webpack.ts"

// Bundle rules (scripts/webpack.ts): theme.css as text, fonts as URLs. Pinned Remotion, no other changes.
Config.overrideWebpackConfig(webpackOverride)
