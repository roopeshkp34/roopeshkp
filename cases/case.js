const stages = [...document.querySelectorAll('.path button')];
const panels = document.querySelectorAll('.explanation article');
const advance = document.querySelector('.advance');
let current = 0;
function select(index) {
  current = index;
  stages.forEach((stage, i) => {
    stage.setAttribute('aria-pressed', i === current);
    panels[i].hidden = i !== current;
  });
  advance.textContent = index === stages.length - 1 ? 'Start again ↻' : 'Next step →';
}
stages.forEach((stage, index) => stage.addEventListener('click', () => select(index)));
advance.addEventListener('click', () => select((current + 1) % stages.length));

// Equal shares are a special case of the app’s largest-remainder allocation.
const diners = document.querySelector('#diners');
const ledger = document.querySelector('.ledger output');
function showShares() {
  const count = Number(diners.value);
  const total = 2300;
  const base = Math.floor(total / count);
  const extra = total % count;
  const money = cents => '$' + (cents / 100).toFixed(2);
  const rounded = Math.round(total / count);
  ledger.innerHTML = `
    <span>Rounding each share</span>
    ${count} × ${money(rounded)} = ${money(count * rounded)}
    <span>After distributing ${extra} extra ${extra === 1 ? 'cent' : 'cents'}</span>
    ${extra ? extra + ' × ' + money(base+1) + ' + ' : ''}${count-extra} × ${money(base)}
    <strong>Total ${money(total)}</strong>`;
}
diners.addEventListener('change',showShares);
showShares();
