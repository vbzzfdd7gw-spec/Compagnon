import { el, clear } from './dom';

export type TipLine = string | { text: string; tone?: 'title' | 'good' | 'bad' | 'dim' | 'gold' };

let tip: HTMLElement | null = null;

function node(): HTMLElement {
  if (!tip) {
    tip = el('div', { class: 'tooltip hidden' });
    document.body.appendChild(tip);
  }
  return tip;
}

/**
 * Affiche une infobulle près du point (x, y) de l'écran. Au doigt (`above`),
 * elle se place au-dessus pour ne pas être cachée.
 */
export function showTip(lines: TipLine[], x: number, y: number, above = false): void {
  const t = node();
  clear(t);
  for (const l of lines) {
    const line = typeof l === 'string' ? { text: l } : l;
    t.appendChild(el('div', { class: `tip-${line.tone ?? 'text'}` }, line.text));
  }
  t.classList.remove('hidden');
  const r = t.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = above ? x - r.width / 2 : x + 16;
  let top = above ? y - r.height - 14 : y + 18;
  if (left + r.width > vw - 6) left = vw - r.width - 6;
  if (left < 6) left = 6;
  if (top + r.height > vh - 6) top = Math.max(6, y - r.height - 12);
  if (top < 6) top = Math.min(vh - r.height - 6, y + 24);
  t.style.left = `${left}px`;
  t.style.top = `${top}px`;
}

export function hideTip(): void {
  tip?.classList.add('hidden');
}

/** Attache une infobulle à un élément (survol à la souris, appui long au doigt). */
export function attachTip(target: HTMLElement, lines: () => TipLine[]): void {
  target.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = target.getBoundingClientRect();
    showTip(lines(), r.left + r.width / 2, r.top, true);
  });
  target.addEventListener('pointerleave', hideTip);
  let timer: number | undefined;
  target.addEventListener('touchstart', () => {
    timer = window.setTimeout(() => {
      const r = target.getBoundingClientRect();
      showTip(lines(), r.left + r.width / 2, r.top, true);
    }, 380);
  }, { passive: true });
  const cancel = () => {
    window.clearTimeout(timer);
    window.setTimeout(hideTip, 1800);
  };
  target.addEventListener('touchend', cancel);
  target.addEventListener('touchcancel', cancel);
}
