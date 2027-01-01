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
