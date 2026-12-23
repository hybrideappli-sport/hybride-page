import type { CSSProperties, ReactNode } from "react";

import styles from "./Deco.module.css";

/**
 * Éléments déco de la charte 2027 (page 2 : « Éléments déco »), redessinés en
 * SVG fins pour rester nets à toutes les tailles. Tous décoratifs : aria-hidden,
 * sans interaction. Couleur par `color` (une couleur de la charte, via ses
 * variables --c-*), trait de 1px qui ne grossit pas au redimensionnement.
 */

type Tone = "violet" | "framboise" | "nuit" | "cacao" | "dore" | "blanc";
const tone = (t: Tone) => `var(--c-${t})`;

/** Rose des vents : cercle, étoile à huit branches, petit carré central. */
export function CompassRose({ color = "nuit", size = 120, className }: { color?: Tone; size?: number; className?: string }) {
  const c = 50;
  const star = (r1: number, r2: number, rot: number) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + rot;
      const r = i % 2 === 0 ? r1 : r2;
      return `${c + r * Math.sin(a)},${c - r * Math.cos(a)}`;
    }).join(" ");
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ color: tone(color) }}>
      <g fill="none" stroke="currentColor" strokeWidth="0.6" vectorEffect="non-scaling-stroke">
        <circle cx={c} cy={c} r="46" />
        {[0, 90, 180, 270].map((d) => (
          <line key={d} x1={c} y1="4" x2={c} y2="9" transform={`rotate(${d} ${c} ${c})`} />
        ))}
        <polygon points={star(40, 7, 0)} />
        <polygon points={star(24, 5, Math.PI / 8)} />
        <line x1={c} y1="10" x2={c} y2="90" />
        <line x1="10" y1={c} x2="90" y2={c} />
        <rect x={c - 4} y={c - 4} width="8" height="8" />
      </g>
    </svg>
  );
}

/** Tracé de sortie en pointillés, un point de départ et un point d'arrivée. */
export function DashedTrail({ color = "violet", className }: { color?: Tone; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true" style={{ color: tone(color) }}>
      <g fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke">
        <path d="M10 78 C 90 76, 140 62, 200 40 S 320 8, 388 12" strokeDasharray="5 6" vectorEffect="non-scaling-stroke" />
        <circle cx="10" cy="78" r="4.5" vectorEffect="non-scaling-stroke" />
        <circle cx="388" cy="12" r="6" vectorEffect="non-scaling-stroke" />
      </g>
      <circle cx="388" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}

/** Faisceau de lignes ondulées, comme les lignes de la charte. */
export function WavyLines({
  color = "violet",
  count = 9,
  amplitude = 6,
  className,
  style,
}: {
  color?: Tone;
  count?: number;
  amplitude?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const lines = Array.from({ length: count }, (_, i) => {
    const y = 10 + (i * 100) / Math.max(1, count - 1);
    const a = amplitude * (0.7 + 0.3 * Math.sin(i * 1.7));
    const p = (i * 0.45) % (Math.PI * 2);
    const pts = Array.from({ length: 9 }, (_, k) => {
      const x = (k * 400) / 8;
      return `${x.toFixed(1)},${(y + a * Math.sin(k * 0.9 + p)).toFixed(1)}`;
    });
    // Courbe lissée (Catmull-Rom simplifiée en quadratiques).
    let d = `M${pts[0]}`;
    for (let k = 1; k < pts.length - 1; k++) {
      const [x1, y1] = pts[k].split(",").map(Number);
      const [x2, y2] = pts[k + 1].split(",").map(Number);
      d += ` Q${x1},${y1} ${((x1 + x2) / 2).toFixed(1)},${((y1 + y2) / 2).toFixed(1)}`;
    }
    d += ` T${pts[pts.length - 1]}`;
    return d;
  });
  return (
    <svg className={className} style={{ color: tone(color), ...style }} viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        {lines.map((d, i) => (
          <path key={i} d={d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}

/** Profil d'altitude : aire douce, pointillés d'altitude, graduations. */
export function ElevationProfile({ className }: { className?: string }) {
  const curve = "M0 100 C 30 96, 50 70, 80 52 S 120 28, 150 40 S 210 60, 250 58 S 300 46, 330 62 S 370 36, 390 52 L 400 100 Z";
  return (
    <svg className={className} viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true">
      <g stroke="var(--c-violet)" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke">
        {[30, 55, 80].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} strokeDasharray="5 5" opacity="0.7" vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      <path d={curve} fill="color-mix(in srgb, var(--c-violet) 24%, transparent)" stroke="var(--c-violet)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <g stroke="var(--c-violet)" strokeWidth="1" vectorEffect="non-scaling-stroke">
        {[60, 120, 180, 240, 300, 360].map((x) => (
          <line key={x} x1={x} x2={x} y1="100" y2="106" vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}

/** Rangée de chevrons, de plus en plus marqués. */
export function Chevrons({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <span className={`${styles.chevrons} ${className ?? ""}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 12 24" style={{ opacity: 0.25 + (0.75 * (i + 1)) / count }}>
          <polyline points="2,2 10,12 2,22" fill="none" stroke="var(--c-violet)" strokeWidth="1.6" />
        </svg>
      ))}
    </span>
  );
}

/** Lignes de niveau concentriques (le « galet » doré de la charte). */
export function TopoRings({ color = "dore", rings = 11, className }: { color?: Tone; rings?: number; className?: string }) {
  const paths = Array.from({ length: rings }, (_, i) => {
    const r = 6 + i * 4;
    const pts = Array.from({ length: 24 }, (_, k) => {
      const a = (k / 24) * Math.PI * 2;
      const wob = 1 + 0.07 * Math.sin(a * 3 + i * 0.6) + 0.04 * Math.cos(a * 5 - i);
      return [50 + r * wob * Math.cos(a) * 1.15, 50 + r * wob * Math.sin(a) * 0.9];
    });
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let k = 0; k < pts.length; k++) {
      const p1 = pts[(k + 1) % pts.length];
      const p2 = pts[(k + 2) % pts.length];
      d += ` Q${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${((p1[0] + p2[0]) / 2).toFixed(1)},${((p1[1] + p2[1]) / 2).toFixed(1)}`;
    }
    return d + "Z";
  });
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" style={{ color: tone(color) }}>
      <g fill="none" stroke="currentColor" strokeWidth="0.8" vectorEffect="non-scaling-stroke">
        {paths.map((d, i) => (
          <path key={i} d={d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}

/**
 * Le ruban de la charte : aplat violet aux deux bouts entaillés. Le texte
 * dedans est en nuit (8,05:1). C'est un vrai bloc de contenu, pas une déco.
 */
export function Ribbon({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`surface-violet ${styles.ribbon} ${className ?? ""}`}>{children}</div>;
}

/**
 * Cadre aux coins coupés (haut-gauche, bas-droite), trait violet fin — le
 * rectangle de la charte. Le contenu est posé dedans, sur le fond de la page.
 */
export function ChamferFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`${styles.chamfer} ${className ?? ""}`}>
      <div className={styles.chamferInner}>{children}</div>
    </div>
  );
}

/** Trame de points (coin de la charte). */
export function DotGrid({ className }: { className?: string }) {
  return <div className={`${styles.dots} ${className ?? ""}`} aria-hidden="true" />;
}
