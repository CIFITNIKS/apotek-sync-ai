export function parseMoneyToMinorUnits(value: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) {
    throw new Error("Database returned an invalid medicine price");
  }

  const wholeUnits = BigInt(match[1]);
  const fraction = BigInt((match[2] ?? "").padEnd(2, "0"));
  return wholeUnits * 100n + fraction;
}

export function minorUnitsToNumber(minorUnits: bigint): number {
  const safeInteger = Number(minorUnits);
  if (!Number.isSafeInteger(safeInteger)) {
    throw new Error("Sale amount exceeds safe numeric precision");
  }
  return safeInteger / 100;
}

export function minorUnitsToDecimalString(minorUnits: bigint): string {
  const wholeUnits = minorUnits / 100n;
  const fraction = (minorUnits % 100n).toString().padStart(2, "0");
  return `${wholeUnits}.${fraction}`;
}
