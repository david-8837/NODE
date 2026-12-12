import { flushSync } from 'react-dom';

const SVG_NS = 'http://www.w3.org/2000/svg';
const INK_DURATION_MS = 1150;

function ensureInkBleedSvg(width: number, height: number) {
  let svg = document.getElementById('node-ink-bleed-svg') as SVGSVGElement | null;
  if (!svg) {
    svg = document.createElementNS(SVG_NS, 'svg');
    svg.id = 'node-ink-bleed-svg';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'fixed';
    svg.style.width = '0';
    svg.style.height = '0';
    svg.style.pointerEvents = 'none';
    svg.style.opacity = '0';

    const defs = document.createElementNS(SVG_NS, 'defs');

    const filter = document.createElementNS(SVG_NS, 'filter');
    filter.id = 'node-ink-bleed-filter';
    filter.setAttribute('x', '-40%');
    filter.setAttribute('y', '-40%');
    filter.setAttribute('width', '180%');
    filter.setAttribute('height', '180%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const turb = document.createElementNS(SVG_NS, 'feTurbulence');
    turb.id = 'node-ink-bleed-turb';
    turb.setAttribute('type', 'fractalNoise');
    turb.setAttribute('baseFrequency', '0.013');
    turb.setAttribute('numOctaves', '4');
    turb.setAttribute('seed', '7');
    turb.setAttribute('result', 'noise');

    const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
    disp.id = 'node-ink-bleed-disp';
    disp.setAttribute('in', 'SourceGraphic');
    disp.setAttribute('in2', 'noise');
    disp.setAttribute('scale', '135');
    disp.setAttribute('xChannelSelector', 'R');
    disp.setAttribute('yChannelSelector', 'G');
    disp.setAttribute('result', 'displaced');

    const blur = document.createElementNS(SVG_NS, 'feGaussianBlur');
    blur.setAttribute('in', 'displaced');
    blur.setAttribute('stdDeviation', '2.2');

    filter.appendChild(turb);
    filter.appendChild(disp);
    filter.appendChild(blur);

    const mask = document.createElementNS(SVG_NS, 'mask');
    mask.id = 'node-ink-bleed-mask';
    mask.setAttribute('maskUnits', 'userSpaceOnUse');

    const bgRect = document.createElementNS(SVG_NS, 'rect');
    bgRect.id = 'node-ink-bleed-bg';
    bgRect.setAttribute('x', '0');
    bgRect.setAttribute('y', '0');
    bgRect.setAttribute('fill', 'black');

    const group = document.createElementNS(SVG_NS, 'g');
    group.setAttribute('filter', 'url(#node-ink-bleed-filter)');

    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.id = 'node-ink-bleed-circle';
    circle.setAttribute('fill', 'white');
    circle.setAttribute('r', '0');

    group.appendChild(circle);
    mask.appendChild(bgRect);
    mask.appendChild(group);
    defs.appendChild(filter);
    defs.appendChild(mask);
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }

  const mask = document.getElementById('node-ink-bleed-mask');
  const bgRect = document.getElementById('node-ink-bleed-bg');
  mask?.setAttribute('x', '0');
  mask?.setAttribute('y', '0');
  mask?.setAttribute('width', String(width));
  mask?.setAttribute('height', String(height));
  bgRect?.setAttribute('width', String(width));
  bgRect?.setAttribute('height', String(height));

  return {
    turb: document.getElementById('node-ink-bleed-turb'),
    disp: document.getElementById('node-ink-bleed-disp'),
    circle: document.getElementById('node-ink-bleed-circle'),
  };
}

export function runInkBleedThemeTransition(
  originX: number,
  originY: number,
  applyTheme: () => void
): void {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };

  if (!doc.startViewTransition || prefersReducedMotion) {
    applyTheme();
    return;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxRadius = Math.hypot(Math.max(originX, vw - originX), Math.max(originY, vh - originY));
  const { turb, disp, circle } = ensureInkBleedSvg(vw, vh);

  turb?.setAttribute('seed', String(Math.floor(Math.random() * 999) + 1));
  disp?.setAttribute('scale', '135');
  circle?.setAttribute('cx', String(originX));
  circle?.setAttribute('cy', String(originY));
  circle?.setAttribute('r', '0');

  document.documentElement.classList.add('ink-bleeding');

  const transition = doc.startViewTransition(() => {
    flushSync(applyTheme);
  });

  let rafId = 0;
  void transition.ready.then(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const linear = Math.min(1, (now - start) / INK_DURATION_MS);
      // power3.out spread with organic tendril cleanup in the second half
      const eased = 1 - Math.pow(1 - linear, 3);
      const cleanup = linear > 0.45 ? Math.pow((linear - 0.45) / 0.55, 2) : 0;
      const radius = eased * maxRadius * 1.15 + cleanup * maxRadius * 0.2;
      const dispScale = Math.max(0, 135 * (1 - cleanup));

      circle?.setAttribute('r', radius.toFixed(1));
      disp?.setAttribute('scale', dispScale.toFixed(1));

      if (linear < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
  });

  void transition.finished.finally(() => {
    if (rafId) cancelAnimationFrame(rafId);
    document.documentElement.classList.remove('ink-bleeding');
  });
}
