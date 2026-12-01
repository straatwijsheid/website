// A small combobox for a text input (the ARIA 1.2 "list autocomplete" pattern): the input keeps whatever is typed, a listbox under it
// offers suggestions, and nothing here stops the form being sent. Which suggestions to offer is up to the caller.

export type Choice = { value: string; note?: string };

export function combobox(opts: {
  input: HTMLInputElement;
  list: HTMLElement;                          // an empty <ul> next to the input; its id is used to name the options
  choices: (typed: string) => Choice[];       // nothing to offer: an empty array
  onPick: (value: string) => void;            // called after the input's value was set to the picked choice
  onFocus?: () => void;
}) {
  const { input, list } = opts;
  let shown: Choice[] = [];
  let active = -1;

  const optionId = (i: number) => `${list.id}-${i}`;
  const isOpen = () => !list.hidden;

  function close() {
    list.hidden = true;
    list.textContent = '';
    shown = [];
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function mark(next: number) {
    active = next;
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    if (active >= 0) {
      input.setAttribute('aria-activedescendant', optionId(active));
      list.children[active].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  /** Shows the choices for what is typed now (or closes the list if there are none). */
  function refresh() {
    shown = opts.choices(input.value);
    if (!shown.length || document.activeElement !== input) return close();
    list.textContent = '';
    shown.forEach((c, i) => {
      const li = document.createElement('li');
      li.id = optionId(i);
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.dataset.index = String(i);
      li.append(c.value);                                          // text, never markup: the names come from a file we do not control
      if (c.note) {
        const small = document.createElement('small');
        small.textContent = ` ${c.note}`;
        li.append(small);
      }
      list.append(li);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    active = -1;
    input.removeAttribute('aria-activedescendant');
  }

  function pick(i: number) {
    const c = shown[i];
    if (!c) return;
    input.value = c.value;
    close();
    opts.onPick(c.value);
  }

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  list.setAttribute('role', 'listbox');
  list.hidden = true;

  input.addEventListener('focus', () => { opts.onFocus?.(); refresh(); });
  input.addEventListener('input', refresh);
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!isOpen()) refresh();
      if (!shown.length) return;
      e.preventDefault();
      const last = shown.length - 1;
      mark(e.key === 'ArrowDown' ? (active >= last ? 0 : active + 1) : (active <= 0 ? last : active - 1));
    } else if (e.key === 'Enter' && isOpen() && active >= 0) {
      e.preventDefault();                                          // choosing a suggestion must not also send the form
      pick(active);
    } else if (e.key === 'Escape' && isOpen()) {
      e.preventDefault();
      close();
    }
  });
  // pointerdown rather than click, and without taking focus from the input, so the list is still there when the choice is made (touch too)
  list.addEventListener('pointerdown', (e) => {
    const li = (e.target as HTMLElement).closest('li');
    if (!li) return;
    e.preventDefault();
    pick(Number((li as HTMLElement).dataset.index));
  });

  return { refresh, close };
}
