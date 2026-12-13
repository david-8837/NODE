import React from 'react';
import type { IconLibrary } from '../iconCatalog';

type PresetAppIconConfig = {
  asset?: string;
  iconId?: string;
  label: string;
  background: string;
  foreground: string;
  iconMode?: 'fill' | 'stroke';
};

export const PRESET_APP_ICON_CONFIGS: Record<string, PresetAppIconConfig> = {
  codex: { asset: 'codex', iconId: 'brand-openai', label: 'CX', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  chatgpt: { asset: 'chatgpt', iconId: 'brand-openai', label: 'AI', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  vscode: { asset: 'vscode', iconId: 'brand-vscode', label: 'VS', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  antigravity: { asset: 'antigravity', iconId: 'sparkles', label: 'AG', background: 'transparent', foreground: '#ffffff', iconMode: 'stroke' },
  github: { asset: 'github', iconId: 'brand-github', label: 'GH', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  terminal: { asset: 'terminal', iconId: 'terminal', label: '>_', background: 'transparent', foreground: '#a5f3c3', iconMode: 'stroke' },
  docker: { asset: 'docker', iconId: 'brand-docker', label: 'D', background: 'linear-gradient(145deg, #43bdf0, #0878c9)', foreground: '#ffffff', iconMode: 'fill' },
  chrome_devtools: { asset: 'chrome_devtools', iconId: 'brand-chrome', label: 'C', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  photoshop: { iconId: 'brand-adobe-photoshop', label: 'Ps', background: 'linear-gradient(145deg, #06395a, #001e36)', foreground: '#45b8ff', iconMode: 'stroke' },
  illustrator: { iconId: 'brand-adobe-illustrator', label: 'Ai', background: 'linear-gradient(145deg, #542100, #2b0800)', foreground: '#ffad35', iconMode: 'stroke' },
  premiere: { iconId: 'brand-adobe-premiere', label: 'Pr', background: 'linear-gradient(145deg, #392d72, #18113e)', foreground: '#b9a8ff', iconMode: 'stroke' },
  aftereffects: { iconId: 'brand-adobe-after-effects', label: 'Ae', background: 'linear-gradient(145deg, #342361, #171333)', foreground: '#d9a9ff', iconMode: 'stroke' },
  davinci: { asset: 'davinci', iconId: 'brand-davinciresolve', label: 'DR', background: 'linear-gradient(145deg, #343a46, #171b22)', foreground: '#ffffff', iconMode: 'fill' },
  blender: { asset: 'blender', iconId: 'brand-blender', label: 'Bl', background: 'transparent', foreground: '#ff9a44', iconMode: 'fill' },
  figma: { asset: 'figma', iconId: 'brand-figma', label: 'F', background: 'linear-gradient(145deg, #353535, #171717)', foreground: '#ffffff', iconMode: 'fill' },
  framer: { asset: 'framer', iconId: 'brand-framer', label: 'F', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  canva: { asset: 'canva', label: 'C', background: 'transparent', foreground: '#ffffff' },
  audacity: { asset: 'audacity', iconId: 'brand-audacity', label: 'Au', background: 'linear-gradient(145deg, #343b70, #171b37)', foreground: '#ffe36b', iconMode: 'fill' },
  affinity: { asset: 'affinity', label: 'A', background: 'linear-gradient(145deg, #6053b7, #14677a)', foreground: '#ffffff' },
  excel: { asset: 'excel', label: 'X', background: 'transparent', foreground: '#ffffff' },
  word: { asset: 'word', label: 'W', background: 'transparent', foreground: '#ffffff' },
  powerpoint: { asset: 'powerpoint', label: 'P', background: 'transparent', foreground: '#ffffff' },
  notion: { asset: 'notion', iconId: 'brand-notion', label: 'N', background: 'transparent', foreground: '#171717', iconMode: 'fill' },
  slack: { iconId: 'brand-slack', label: 'S', background: 'linear-gradient(145deg, #ffffff, #f0eaf2)', foreground: '#611f69', iconMode: 'fill' },
  zoom: { asset: 'zoom', iconId: 'brand-zoom', label: 'Z', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  obs: { asset: 'obs', iconId: 'brand-obsstudio', label: 'OBS', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  discord: { asset: 'discord', iconId: 'brand-discord', label: 'D', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  spotify: { asset: 'spotify', iconId: 'brand-spotify', label: 'S', background: 'transparent', foreground: '#102117', iconMode: 'fill' },
  youtube: { asset: 'youtube', iconId: 'brand-youtube', label: 'YT', background: 'transparent', foreground: '#ffffff', iconMode: 'fill' },
  windows: { iconId: 'brand-windows', label: '⊞', background: 'linear-gradient(145deg, #35a6ed, #0068bc)', foreground: '#ffffff', iconMode: 'fill' },
};

export function getMacroIconLibrary(): IconLibrary | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as Window & { __MACRO_ICONS__?: IconLibrary }).__MACRO_ICONS__;
}

function getPresetAppIconPath(iconId: string): string | undefined {
  return getMacroIconLibrary()?.d?.[iconId];
}

export function PresetAppIcon({ id, size = 30 }: { id: string; size?: number }) {
  const config = PRESET_APP_ICON_CONFIGS[id] ?? {
    label: '?',
    background: 'linear-gradient(145deg, #515866, #20242c)',
    foreground: '#ffffff',
  };
  const iconPath = config.iconId ? getPresetAppIconPath(config.iconId) : undefined;
  const iconMode = config.iconMode ?? 'fill';
  const iconAsset = config.asset
    ? config.asset.includes('/') || config.asset.endsWith('.svg') || config.asset.endsWith('.ico')
      ? config.asset
      : `./preset-icons/${config.asset}.svg`
    : undefined;

  return (
    <div
      data-preset-icon={id}
      aria-hidden="true"
      className="flex items-center justify-center shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        background: config.background,
        color: config.foreground,
        border: ['codex', 'chatgpt', 'antigravity', 'spotify', 'youtube', 'discord', 'obs', 'zoom', 'notion', 'excel', 'word', 'powerpoint'].includes(id) ? 'none' : '1px solid rgba(255,255,255,0.22)',
        boxShadow: ['codex', 'chatgpt', 'antigravity', 'spotify', 'youtube', 'discord', 'obs', 'zoom', 'notion', 'excel', 'word', 'powerpoint'].includes(id) ? 'none' : '0 2px 7px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.18)',
      }}
    >
      {iconAsset ? (
        <img
          src={iconAsset}
          alt=""
          draggable={false}
          width={size}
          height={size}
        />
      ) : iconPath ? (
        <svg
          width={Math.round(size * 0.9)}
          height={Math.round(size * 0.9)}
          viewBox="0 0 24 24"
          fill={iconMode === 'fill' ? 'currentColor' : 'none'}
          stroke={iconMode === 'stroke' ? 'currentColor' : 'none'}
          strokeWidth={iconMode === 'stroke' ? 1.7 : 0}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={iconPath} />
        </svg>
      ) : id === 'affinity' ? (
        <svg
          width={Math.round(size * 0.9)}
          height={Math.round(size * 0.9)}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.5 19L10.4 5.8c.6-1.3 2.6-1.3 3.2 0L19.5 19M7.8 13.2h8.4" />
        </svg>
      ) : (
        <span
          className={`font-bold leading-none tracking-tight select-none ${
            id === 'canva'
              ? 'font-serif italic text-[18px]'
              : id === 'affinity'
                ? 'text-[18px]'
                : ['excel', 'word', 'powerpoint'].includes(id)
                  ? 'text-[14px]'
                  : 'text-[12px]'
          }`}
          style={size > 30 ? { fontSize: `${Math.round(size * 0.36)}px` } : undefined}
        >
          {config.label}
        </span>
      )}
    </div>
  );
}
