let n = 0;

export function nextCodeId(prefix = "code") {
  n += 1;
  return `${prefix}-${n}`;
}
