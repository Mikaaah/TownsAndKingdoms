const numberFormat = new Intl.NumberFormat('en-US');

for (const chart of document.querySelectorAll('[data-rarity-chart]')) {
  for (const picker of chart.querySelectorAll('[data-odds-picker]')) {
    const column = picker.dataset.oddsPicker;
    function updateOdds() {
      const odds = JSON.parse(picker.selectedOptions[0].dataset.odds);
      chart.querySelector(`[data-odds-title="${column}"]`).textContent =
        column === 'ordinary' ? `Level ${odds['Character level']}` : odds.Source;
      for (const row of chart.querySelectorAll('[data-grade]')) {
        const cell = row.querySelector(`[data-odds-cell="${column}"]`);
        cell.textContent = odds[row.dataset.grade];
        cell.style.setProperty('--odds', cell.textContent);
      }
    }
    picker.disabled = false;
    picker.addEventListener('change', updateOdds);
    updateOdds();
  }
}

for (const calculator of document.querySelectorAll('[data-loot-calculator]')) {
  const costs = JSON.parse(calculator.dataset.lootCosts);
  const tier = calculator.querySelector('#loot-tier');
  const rarity = calculator.querySelector('#loot-rarity');
  const route = calculator.querySelector('#loot-route');
  const price = calculator.querySelector('[data-loot-price]');
  const unit = calculator.querySelector('[data-loot-unit]');

  function updatePrice() {
    const xp = costs[tier.value][rarity.value];
    const ratio = Number(route.selectedOptions[0].dataset.ratio);
    price.textContent = numberFormat.format(ratio ? Math.ceil(xp * ratio) : xp);
    unit.textContent = ratio ? 'mB of XP fluid' : `vanilla XP ${xp === 1 ? 'point' : 'points'}`;
  }

  for (const field of [tier, rarity, route]) {
    field.disabled = false;
    field.addEventListener('change', updatePrice);
  }
  updatePrice();
}
