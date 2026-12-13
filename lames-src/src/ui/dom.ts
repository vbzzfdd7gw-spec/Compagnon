/** Petits outils pour construire l'interface HTML. */

type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; style?: string };

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null = null, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      else if (k === 'class') node.className = String(v);
      else if (k === 'style') node.setAttribute('style', String(v));
      else if (k === 'html') node.innerHTML = String(v);
      else if (k in node && typeof v !== 'string') (node as unknown as Record<string, unknown>)[k] = v;
      else node.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(node, children);
  return node;
}

export function append(node: Node, children: (Child | Child[])[]): void {
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
}

export function clear(node: Element): void {
  while (node.firstChild) node.removeChild(node.firstChild);
}

/** Barre de PV. */
export function hpBar(hp: number, max: number, temp = 0, cls = ''): HTMLElement {
  const ratio = Math.max(0, Math.min(1, hp / max));
  const tone = ratio > 0.5 ? 'ok' : ratio > 0.25 ? 'mid' : 'low';
  return el('div', { class: `hp ${cls}` },
    el('div', { class: `hp-fill ${tone}`, style: `width:${ratio * 100}%` }),
    temp > 0 ? el('div', { class: 'hp-temp', style: `width:${Math.min(1, temp / max) * 100}%` }) : null,
    el('span', { class: 'hp-text' }, `${Math.max(0, hp)} / ${max}${temp > 0 ? ` (+${temp})` : ''}`),
  );
}

export const fmtMod = (n: number): string => (n < 0 ? `−${Math.abs(n)}` : `+${n}`);

export const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
