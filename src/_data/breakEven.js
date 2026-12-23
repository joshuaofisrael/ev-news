import { calculateBreakEven, money } from "../../lib/break-even.js";

const defaults = {
  evId: "2026-tesla-model-3-standard-rwd",
  gasId: "2026-honda-civic-4dr-2-0-auto",
  milesYear: 15000,
  homeSharePct: 80,
  homeRate: 0.1864,
  publicRate: 0.437,
  gasPrice: 3.324,
};

const evTrims = [
  {
    id: "2026-tesla-model-3-standard-rwd",
    label: "2026 Tesla Model 3 Standard RWD",
    kwhPer100: 24,
    mpge: 139,
    sourceUrl: "https://www.fueleconomy.gov/feg/PowerSearch.do?action=noform&baseModel=Model+3&make=Tesla&path=1&srchtyp=ymm&year1=2026&year2=2026",
  },
  {
    id: "2026-tesla-model-3-premium-awd",
    label: "2026 Tesla Model 3 Premium AWD",
    kwhPer100: 26,
    mpge: 128,
    sourceUrl: "https://www.fueleconomy.gov/feg/noframes/50037.shtml",
  },
  {
    id: "2026-tesla-model-y-standard-rwd-18in",
    label: "2026 Tesla Model Y Standard RWD (18-inch wheels)",
    kwhPer100: 24,
    mpge: 138,
    sourceUrl: "https://www.fueleconomy.gov/Feg/bymodel/2026_Tesla_Model_Y.shtml",
  },
  {
    id: "2026-tesla-model-y-long-range-awd",
    label: "2026 Tesla Model Y Long Range AWD",
    kwhPer100: 27,
    mpge: 123,
    sourceUrl: "https://www.fueleconomy.gov/feg/noframes/49744.shtml",
  },
  {
    id: "2026-hyundai-ioniq-5-rwd",
    label: "2026 Hyundai Ioniq 5 RWD",
    kwhPer100: 30,
    mpge: 114,
    sourceUrl: "https://www.fueleconomy.gov/feg/pdfs/guides/FEG2026.pdf",
  },
  {
    id: "2026-ford-mustang-mach-e-rwd",
    label: "2026 Ford Mustang Mach-E RWD",
    kwhPer100: 31,
    mpge: 107,
    sourceUrl: "https://www.fueleconomy.gov/feg/pdfs/guides/FEG2026.pdf",
  },
];

const gasTrims = [
  {
    id: "2026-honda-civic-4dr-2-0-auto",
    label: "2026 Honda Civic 4Dr automatic",
    mpg: 36,
    sourceUrl: "https://www.fueleconomy.gov/feg/Find.do?action=sbs&id=49287",
  },
  {
    id: "2026-toyota-corolla-1-mode",
    label: "2026 Toyota Corolla 2.0L",
    mpg: 35,
    sourceUrl: "https://www.fueleconomy.gov/feg/pdfs/guides/FEG2026.pdf",
  },
  {
    id: "2026-honda-accord-se",
    label: "2026 Honda Accord SE, 1.5 L",
    mpg: 31,
    sourceUrl: "https://www.fueleconomy.gov/feg/pdfs/guides/FEG2026.pdf",
  },
  {
    id: "2026-honda-cr-v-fwd",
    label: "2026 Honda CR-V FWD 1.5L",
    mpg: 30,
    sourceUrl: "https://www.fueleconomy.gov/feg/pdfs/guides/FEG2026.pdf",
  },
];

const defaultEv = evTrims.find((trim) => trim.id === defaults.evId);
const defaultGas = gasTrims.find((trim) => trim.id === defaults.gasId);

const example = calculateBreakEven({
  kwhPer100: defaultEv.kwhPer100,
  mpg: defaultGas.mpg,
  milesYear: defaults.milesYear,
  homeSharePct: defaults.homeSharePct,
  homeRate: defaults.homeRate,
  publicRate: defaults.publicRate,
  gasPrice: defaults.gasPrice,
});

const breakEven = {
  updated: "2026-12-23",
  defaults: {
    ...defaults,
    kwhPer100: defaultEv.kwhPer100,
    mpg: defaultGas.mpg,
  },
  evTrims,
  gasTrims,
  sources: {
    epaGuide: {
      title: "Fuel Economy Guide: Model Year 2026",
      url: "https://www.fueleconomy.gov/feg/pdfs/guides/FEG2026.pdf",
      publisher: "FuelEconomy.gov",
      date: "2026-12-08",
      note: "The PDF is marked updated 8 December 2026.",
    },
    epaFaq: {
      title: "Frequently Asked Questions",
      url: "https://www.fueleconomy.gov/feg/info.shtml",
      publisher: "FuelEconomy.gov",
      date: "2026-10-29",
      note: "This desk recorded the FAQ on 29 October 2026. The page does not show a publication day.",
    },
    eiaElectricity: {
      title: "Electricity Monthly Update, End Use: October 2026",
      url: "https://www.eia.gov/electricity/monthly/update/end-use.php",
      publisher: "U.S. Energy Information Administration",
      date: "2026-12-22",
      note: "October 2026 residential average revenue, 18.64 cents per kWh. Electric Power Monthly lists the same October figure with a 22 December 2026 release date.",
    },
    eiaGasoline: {
      title: "Gasoline and Diesel Fuel Update",
      url: "https://www.eia.gov/petroleum/gasdiesel/",
      publisher: "U.S. Energy Information Administration",
      date: "2026-12-22",
      note: "U.S. regular gasoline, week of 21 December 2026, $3.324 a gallon, taxes included.",
    },
    aaaCharging: {
      title: "EV Charging Prices",
      url: "https://gasprices.aaa.com/ev-charging-prices/",
      publisher: "AAA Fuel Prices",
      date: "2026-12-23",
      note: "AAA’s U.S. average for commercial and public charging, $0.437 per kWh, as shown on 23 December 2026.",
    },
  },
  example: {
    ...example,
    evLabel: defaultEv.label,
    gasLabel: defaultGas.label,
    evPerMileDisplay: money(example.evPerMile, 3),
    gasPerMileDisplay: money(example.gasPerMile, 3),
    evMonthlyDisplay: money(example.evMonthly, 2),
    gasMonthlyDisplay: money(example.gasMonthly, 2),
    monthlyGapDisplay: money(Math.abs(example.monthlyGap), 2),
    blendedRateDisplay: money(example.blendedRate, 3),
    breakEvenPublicDisplay: money(example.breakEvenPublicRate, 3),
    breakEvenHomeDisplay: `${example.breakEvenHomeSharePct.toFixed(1)} percent`,
  },
};

export default breakEven;
