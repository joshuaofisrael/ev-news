// Energy-cost arithmetic for /ev-charging-break-even/.
// EPA combined kWh/100 miles already includes charging losses, so this file
// does not add a second loss factor.

export function roundTo(value, digits) {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function money(value, digits = 2) {
  if (!Number.isFinite(value)) return "";
  const sign = value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toFixed(digits)}`;
}

export function cents(value) {
  if (!Number.isFinite(value)) return "";
  return `${(value * 100).toFixed(2)} cents`;
}

function finiteNumber(value) {
  const number = typeof value === "number" ? value : Number(String(value ?? "").trim());
  return Number.isFinite(number) ? number : NaN;
}

export function validateInputs(raw) {
  const errors = [];
  const kwhPer100 = finiteNumber(raw.kwhPer100);
  const mpg = finiteNumber(raw.mpg);
  const milesYear = finiteNumber(raw.milesYear);
  const homeSharePct = finiteNumber(raw.homeSharePct);
  const homeRate = finiteNumber(raw.homeRate);
  const publicRate = finiteNumber(raw.publicRate);
  const gasPrice = finiteNumber(raw.gasPrice);

  if (!(kwhPer100 > 0) || kwhPer100 > 200) {
    errors.push("Enter EPA combined electricity use greater than 0 and at most 200 kWh/100 miles.");
  }
  if (!(mpg > 0) || mpg > 200) {
    errors.push("Enter EPA combined gasoline mileage greater than 0 and at most 200 mpg.");
  }
  if (!(milesYear > 0) || milesYear > 100000) {
    errors.push("Enter annual mileage greater than 0 and at most 100,000 miles.");
  }
  if (!(homeSharePct >= 0) || homeSharePct > 100) {
    errors.push("Enter a home-charging share from 0 to 100 percent.");
  }
  if (!(homeRate >= 0) || homeRate > 5) {
    errors.push("Enter a home electricity rate from $0 to $5 per kWh.");
  }
  if (!(publicRate >= 0) || publicRate > 5) {
    errors.push("Enter a public charging price from $0 to $5 per kWh.");
  }
  if (!(gasPrice > 0) || gasPrice > 20) {
    errors.push("Enter a gasoline price greater than $0 and at most $20 per gallon.");
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    values: { kwhPer100, mpg, milesYear, homeSharePct, homeRate, publicRate, gasPrice },
  };
}

export function calculateBreakEven(raw) {
  const checked = validateInputs(raw);
  if (!checked.ok) return checked;

  const { kwhPer100, mpg, milesYear, homeSharePct, homeRate, publicRate, gasPrice } = checked.values;
  const homeShare = homeSharePct / 100;
  const publicShare = 1 - homeShare;
  const kwhPerMile = kwhPer100 / 100;
  const blendedRate = homeShare * homeRate + publicShare * publicRate;
  const evPerMile = kwhPerMile * blendedRate;
  const gasPerMile = gasPrice / mpg;
  const milesMonth = milesYear / 12;
  const evMonthly = evPerMile * milesMonth;
  const gasMonthly = gasPerMile * milesMonth;
  const monthlyGap = gasMonthly - evMonthly;
  const targetRate = gasPerMile / kwhPerMile;

  let breakEvenPublicRate = null;
  let publicNote = "";
  if (publicShare === 0) {
    publicNote = "home-only";
  } else {
    breakEvenPublicRate = (targetRate - homeShare * homeRate) / publicShare;
    if (breakEvenPublicRate < 0) publicNote = "already-above-even-if-public-free";
    else if (Math.abs(breakEvenPublicRate - publicRate) < 1e-9) publicNote = "matches-entered-public-price";
    else if (publicRate < breakEvenPublicRate) publicNote = "entered-public-below-break-even";
    else publicNote = "entered-public-above-break-even";
  }

  let breakEvenHomeSharePct = null;
  let homeNote = "";
  if (Math.abs(homeRate - publicRate) < 1e-12) {
    if (Math.abs(homeRate - targetRate) < 1e-9) homeNote = "matches-at-any-share";
    else if (homeRate < targetRate) homeNote = "ev-cheaper-at-any-share";
    else homeNote = "gas-cheaper-at-any-share";
  } else {
    breakEvenHomeSharePct = ((targetRate - publicRate) / (homeRate - publicRate)) * 100;
    if (breakEvenHomeSharePct > 100) homeNote = "needs-more-than-all-home";
    else if (breakEvenHomeSharePct < 0) homeNote = "ev-cheaper-even-with-no-home";
    else if (homeRate < publicRate) homeNote = "minimum-home-share";
    else homeNote = "maximum-home-share";
  }

  return {
    ok: true,
    values: checked.values,
    kwhPerMile,
    blendedRate,
    evPerMile,
    gasPerMile,
    milesMonth,
    evMonthly,
    gasMonthly,
    monthlyGap,
    targetRate,
    breakEvenPublicRate,
    publicNote,
    breakEvenHomeSharePct,
    homeNote,
  };
}

export function scenarioQuery(values) {
  const params = new URLSearchParams();
  if (values.ev) params.set("ev", values.ev);
  if (values.gas) params.set("gas", values.gas);
  params.set("kwh", String(values.kwhPer100));
  params.set("mpg", String(values.mpg));
  params.set("miles", String(values.milesYear));
  params.set("home", String(values.homeSharePct));
  params.set("homeRate", String(values.homeRate));
  params.set("publicRate", String(values.publicRate));
  params.set("gasPrice", String(values.gasPrice));
  return params.toString();
}
