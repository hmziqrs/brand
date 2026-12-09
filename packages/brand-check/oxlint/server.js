const allowConsole = {
  "no-console": "off",
};

export function serverOverride(files) {
  return { files: [...files], rules: { ...allowConsole } };
}

export default {
  overrides: [serverOverride(["**/src/**"])],
};
