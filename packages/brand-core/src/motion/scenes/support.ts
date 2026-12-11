let answer: boolean | undefined;

export function canRunScenes() {
  if (typeof window === "undefined") return false;
  answer ??= check();
  return answer;
}

function check() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;
  if ((navigator.hardwareConcurrency || 8) < 4) return false;
  try {
    const test = document.createElement("canvas");
    return Boolean(test.getContext("webgl2") ?? test.getContext("webgl"));
  } catch {
    return false;
  }
}
