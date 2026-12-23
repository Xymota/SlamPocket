// Header and footer menus: one open at a time.
let open;

function close() {
  if (!open) return;
  document.getElementById(open.dataset.pop).hidden = true;
  open.setAttribute('aria-expanded', 'false');
  open = undefined;
}

export function startMenus() {
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-pop]');
    if (button) {
      const same = open === button;
      close();
      if (same) return;
      document.getElementById(button.dataset.pop).hidden = false;
      button.setAttribute('aria-expanded', 'true');
      open = button;
    } else if (open && !event.target.closest('.pop')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !open) return;
    const button = open;
    close();
    button.focus();
  });
}
