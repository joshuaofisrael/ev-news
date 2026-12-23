(function (root) {
  function finiteNumber(value) {
    var number = typeof value === "number" ? value : Number(String(value == null ? "" : value).trim());
    return Number.isFinite(number) ? number : NaN;
  }

  function validateInputs(raw) {
    var errors = [];
    var kwhPer100 = finiteNumber(raw.kwhPer100);
    var mpg = finiteNumber(raw.mpg);
    var milesYear = finiteNumber(raw.milesYear);
    var homeSharePct = finiteNumber(raw.homeSharePct);
    var homeRate = finiteNumber(raw.homeRate);
    var publicRate = finiteNumber(raw.publicRate);
    var gasPrice = finiteNumber(raw.gasPrice);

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

    if (errors.length) return { ok: false, errors: errors };
    return {
      ok: true,
      values: {
        kwhPer100: kwhPer100,
        mpg: mpg,
        milesYear: milesYear,
        homeSharePct: homeSharePct,
        homeRate: homeRate,
        publicRate: publicRate,
        gasPrice: gasPrice,
      },
    };
  }

  function calculateBreakEven(raw) {
    var checked = validateInputs(raw);
    if (!checked.ok) return checked;

    var values = checked.values;
    var homeShare = values.homeSharePct / 100;
    var publicShare = 1 - homeShare;
    var kwhPerMile = values.kwhPer100 / 100;
    var blendedRate = homeShare * values.homeRate + publicShare * values.publicRate;
    var evPerMile = kwhPerMile * blendedRate;
    var gasPerMile = values.gasPrice / values.mpg;
    var milesMonth = values.milesYear / 12;
    var evMonthly = evPerMile * milesMonth;
    var gasMonthly = gasPerMile * milesMonth;
    var monthlyGap = gasMonthly - evMonthly;
    var targetRate = gasPerMile / kwhPerMile;

    var breakEvenPublicRate = null;
    var publicNote = "";
    if (publicShare === 0) {
      publicNote = "home-only";
    } else {
      breakEvenPublicRate = (targetRate - homeShare * values.homeRate) / publicShare;
      if (breakEvenPublicRate < 0) publicNote = "already-above-even-if-public-free";
      else if (Math.abs(breakEvenPublicRate - values.publicRate) < 1e-9) publicNote = "matches-entered-public-price";
      else if (values.publicRate < breakEvenPublicRate) publicNote = "entered-public-below-break-even";
      else publicNote = "entered-public-above-break-even";
    }

    var breakEvenHomeSharePct = null;
    var homeNote = "";
    if (Math.abs(values.homeRate - values.publicRate) < 1e-12) {
      if (Math.abs(values.homeRate - targetRate) < 1e-9) homeNote = "matches-at-any-share";
      else if (values.homeRate < targetRate) homeNote = "ev-cheaper-at-any-share";
      else homeNote = "gas-cheaper-at-any-share";
    } else {
      breakEvenHomeSharePct = ((targetRate - values.publicRate) / (values.homeRate - values.publicRate)) * 100;
      if (breakEvenHomeSharePct > 100) homeNote = "needs-more-than-all-home";
      else if (breakEvenHomeSharePct < 0) homeNote = "ev-cheaper-even-with-no-home";
      else if (values.homeRate < values.publicRate) homeNote = "minimum-home-share";
      else homeNote = "maximum-home-share";
    }

    return {
      ok: true,
      values: values,
      kwhPerMile: kwhPerMile,
      blendedRate: blendedRate,
      evPerMile: evPerMile,
      gasPerMile: gasPerMile,
      milesMonth: milesMonth,
      evMonthly: evMonthly,
      gasMonthly: gasMonthly,
      monthlyGap: monthlyGap,
      targetRate: targetRate,
      breakEvenPublicRate: breakEvenPublicRate,
      publicNote: publicNote,
      breakEvenHomeSharePct: breakEvenHomeSharePct,
      homeNote: homeNote,
    };
  }

  function money(value, digits) {
    if (!Number.isFinite(value)) return "";
    var places = digits == null ? 2 : digits;
    var sign = value < 0 ? "-" : "";
    return sign + "$" + Math.abs(value).toFixed(places);
  }

  function scenarioQuery(values) {
    var params = new URLSearchParams();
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

  root.BreakEvenCalc = {
    validateInputs: validateInputs,
    calculateBreakEven: calculateBreakEven,
    money: money,
    scenarioQuery: scenarioQuery,
  };
})(typeof window !== "undefined" ? window : globalThis);
