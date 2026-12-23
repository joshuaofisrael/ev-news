(function () {
  var calc = window.BreakEvenCalc;
  var form = document.getElementById("break-even-form");
  if (!calc || !form) return;

  var evSelect = document.getElementById("ev-trim");
  var gasSelect = document.getElementById("gas-trim");
  var kwhInput = document.getElementById("kwh-per-100");
  var mpgInput = document.getElementById("gas-mpg");
  var milesInput = document.getElementById("miles-year");
  var homeShareInput = document.getElementById("home-share");
  var homeRateInput = document.getElementById("home-rate");
  var publicRateInput = document.getElementById("public-rate");
  var gasPriceInput = document.getElementById("gas-price");
  var errorBox = document.getElementById("calc-errors");
  var live = document.getElementById("calc-live");
  var permalink = document.getElementById("scenario-url");
  var copyButton = document.getElementById("copy-scenario");
  var copyStatus = document.getElementById("copy-status");
  var resetButton = document.getElementById("reset-defaults");
  var results = document.getElementById("calc-results");
  var dirty = false;

  function selectedOption(select) {
    return select.options[select.selectedIndex];
  }

  function applyTrim(select, field) {
    var option = selectedOption(select);
    if (!option || option.value === "custom") return;
    var amount = option.getAttribute("data-amount");
    if (amount) field.value = amount;
  }

  function readForm() {
    return {
      ev: evSelect.value,
      gas: gasSelect.value,
      kwhPer100: kwhInput.value,
      mpg: mpgInput.value,
      milesYear: milesInput.value,
      homeSharePct: homeShareInput.value,
      homeRate: homeRateInput.value,
      publicRate: publicRateInput.value,
      gasPrice: gasPriceInput.value,
    };
  }

  function setText(id, value) {
    var node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function publicSentence(result) {
    if (result.publicNote === "home-only") {
      return "This scenario charges only at home, so a public charging price does not change the energy cost. Lower the home-charging share to see a break-even public price.";
    }
    if (result.publicNote === "already-above-even-if-public-free") {
      return "At the entered home rate and home-charging share, the electric trim’s energy cost stays above the gasoline car even if public charging were free.";
    }
    var price = calc.money(result.breakEvenPublicRate, 3);
    if (result.publicNote === "entered-public-below-break-even") {
      return "The two energy costs match if public charging costs " + price + " per kWh. The entered public price is below that figure.";
    }
    if (result.publicNote === "entered-public-above-break-even") {
      return "The two energy costs match if public charging costs " + price + " per kWh. The entered public price is above that figure.";
    }
    return "The two energy costs match if public charging costs " + price + " per kWh.";
  }

  function homeSentence(result) {
    if (result.homeNote === "matches-at-any-share") {
      return "Home and public charging cost the same in this scenario, and that rate already matches gasoline. The split does not change the result.";
    }
    if (result.homeNote === "ev-cheaper-at-any-share") {
      return "Home and public charging cost the same in this scenario, and that rate keeps the electric trim’s energy cost below gasoline at any split.";
    }
    if (result.homeNote === "gas-cheaper-at-any-share") {
      return "Home and public charging cost the same in this scenario, and that rate keeps the electric trim’s energy cost above gasoline at any split.";
    }
    var share = result.breakEvenHomeSharePct.toFixed(1) + " percent";
    if (result.homeNote === "needs-more-than-all-home") {
      return "Even charging only at home would not bring the electric trim’s energy cost down to the gasoline car at these rates.";
    }
    if (result.homeNote === "ev-cheaper-even-with-no-home") {
      return "The electric trim’s energy cost stays below gasoline even if none of the charging is at home.";
    }
    if (result.homeNote === "minimum-home-share") {
      return "The two energy costs match when " + share + " of charging is at home. A higher home share lowers the electric trim’s energy cost.";
    }
    return "The two energy costs match when " + share + " of charging is at home.";
  }

  function scenarioUrl(values) {
    var url = new URL(window.location.href);
    url.search = calc.scenarioQuery(values);
    url.hash = "";
    return url.toString();
  }

  function optionExists(select, value) {
    return Array.prototype.some.call(select.options, function (option) {
      return option.value === value;
    });
  }

  function render() {
    var values = readForm();
    var result = calc.calculateBreakEven(values);
    if (!result.ok) {
      errorBox.hidden = false;
      errorBox.textContent = result.errors.join(" ");
      results.hidden = true;
      permalink.value = window.location.origin + window.location.pathname;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname);
      }
      live.textContent = "The calculator needs a complete set of figures before it can compare energy cost.";
      return;
    }

    errorBox.hidden = true;
    errorBox.textContent = "";
    results.hidden = false;

    setText("out-ev-mile", calc.money(result.evPerMile, 3));
    setText("out-gas-mile", calc.money(result.gasPerMile, 3));
    setText("out-ev-month", calc.money(result.evMonthly, 2));
    setText("out-gas-month", calc.money(result.gasMonthly, 2));
    setText("out-blend", calc.money(result.blendedRate, 3) + " per kWh");
    setText(
      "out-gap",
      result.monthlyGap >= 0
        ? "The electric trim’s monthly energy cost is " + calc.money(result.monthlyGap, 2) + " lower."
        : "The electric trim’s monthly energy cost is " + calc.money(Math.abs(result.monthlyGap), 2) + " higher.",
    );
    setText(
      "out-public",
      result.breakEvenPublicRate == null ? "Not used in a home-only scenario" : calc.money(result.breakEvenPublicRate, 3) + " per kWh",
    );
    setText("out-public-note", publicSentence(result));
    setText(
      "out-home",
      result.breakEvenHomeSharePct == null
        ? "The split does not change this scenario"
        : result.breakEvenHomeSharePct.toFixed(1) + " percent home charging",
    );
    setText("out-home-note", homeSentence(result));

    var shareUrl = scenarioUrl(values);
    permalink.value = shareUrl;
    if (dirty && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", shareUrl);
    }
    live.textContent =
      "Electric energy cost " +
      calc.money(result.evPerMile, 3) +
      " a mile and " +
      calc.money(result.evMonthly, 2) +
      " a month. Gasoline energy cost " +
      calc.money(result.gasPerMile, 3) +
      " a mile and " +
      calc.money(result.gasMonthly, 2) +
      " a month.";
  }

  function fillFromQuery() {
    var params = new URLSearchParams(window.location.search);
    if (![...params.keys()].length) return;
    if (params.get("ev") && optionExists(evSelect, params.get("ev"))) evSelect.value = params.get("ev");
    else if (params.get("kwh")) evSelect.value = "custom";
    if (params.get("gas") && optionExists(gasSelect, params.get("gas"))) gasSelect.value = params.get("gas");
    else if (params.get("mpg")) gasSelect.value = "custom";
    if (params.get("kwh")) kwhInput.value = params.get("kwh");
    else applyTrim(evSelect, kwhInput);
    if (params.get("mpg")) mpgInput.value = params.get("mpg");
    else applyTrim(gasSelect, mpgInput);
    if (params.get("miles")) milesInput.value = params.get("miles");
    if (params.get("home")) homeShareInput.value = params.get("home");
    if (params.get("homeRate")) homeRateInput.value = params.get("homeRate");
    if (params.get("publicRate")) publicRateInput.value = params.get("publicRate");
    if (params.get("gasPrice")) gasPriceInput.value = params.get("gasPrice");
    dirty = true;
  }

  evSelect.addEventListener("change", function () {
    dirty = true;
    applyTrim(evSelect, kwhInput);
    render();
  });
  gasSelect.addEventListener("change", function () {
    dirty = true;
    applyTrim(gasSelect, mpgInput);
    render();
  });
  form.addEventListener("input", function () {
    dirty = true;
    render();
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    dirty = true;
    render();
  });

  resetButton.addEventListener("click", function () {
    dirty = false;
    form.reset();
    applyTrim(evSelect, kwhInput);
    applyTrim(gasSelect, mpgInput);
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, "", window.location.pathname);
    }
    render();
  });

  copyButton.addEventListener("click", function () {
    var text = permalink.value;
    function done(ok) {
      copyStatus.textContent = ok ? "Scenario link copied." : "Copy the link from the box.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(false); });
      return;
    }
    permalink.focus();
    permalink.select();
    done(false);
  });

  fillFromQuery();
  render();
})();
