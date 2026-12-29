// Makes the grid glow around the mouse. Touch screens are left alone.
const area = document.querySelector('main');

area.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  const box = area.getBoundingClientRect();
  area.style.setProperty('--x', `${event.clientX - box.left}px`);
  area.style.setProperty('--y', `${event.clientY - box.top}px`);
  area.classList.add('glow');
});

area.addEventListener('pointerleave', () => area.classList.remove('glow'));
