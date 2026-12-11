import { createCssVariablesTheme } from "shiki/core";

export const brandCode = createCssVariablesTheme({ name: "brand", variablePrefix: "--code-" });

export * from "./presets/legacy-code.ts";
