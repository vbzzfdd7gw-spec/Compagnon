import './ui/style.css';
import { App } from './app';

/** On attend les polices (Cinzel, EB Garamond) avant de dessiner, sans bloquer plus d'1,5 s. */
async function loadFonts(): Promise<void> {
  const fonts = ['30px Cinzel', 'bold 18px Cinzel', '16px "EB Garamond"', 'italic 16px "EB Garamond"', 'bold 16px "EB Garamond"'];
  await Promise.race([
    Promise.all(fonts.map((f) => document.fonts.load(f))),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
}

void loadFonts().then(() => new App(document.getElementById('app')!).start());
