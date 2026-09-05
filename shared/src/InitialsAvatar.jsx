import React from 'react';
import { Avatar } from 'antd';

/**
 * Local, deterministic avatars — a drop-in replacement for the api.dicebear.com
 * images the portals used to embed. Nothing (names, emails) is sent to a third
 * party any more.
 *
 * - `avatarDataUri(name)` returns a `data:` SVG for use as an <Avatar src=...>,
 *   so existing <Avatar> call sites only need the src expression swapped.
 * - `<InitialsAvatar name=... />` is the component form for new code.
 */
const PALETTE = ['#00b853', '#3b82f6', '#6366f1', '#f59e0b', '#ef4444', '#0ea5e9', '#8b5cf6', '#14b8a6'];

function initials(str) {
  const s = String(str ?? '').trim();
  if (!s) return '?';
  if (s.includes('@')) return s[0].toUpperCase();
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function colorFor(str) {
  const s = String(str ?? '');
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function avatarDataUri(name) {
  const text = initials(name);
  const bg = colorFor(name);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">` +
    `<rect width="100" height="100" fill="${bg}"/>` +
    `<text x="50" y="50" dy="0.35em" text-anchor="middle" ` +
    `font-family="Plus Jakarta Sans, -apple-system, sans-serif" font-size="42" font-weight="700" fill="#ffffff">` +
    `${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const InitialsAvatar = ({ name, seed, size = 32, shape = 'circle', style, ...rest }) => (
  <Avatar size={size} shape={shape} src={avatarDataUri(name ?? seed)} style={style} {...rest} />
);

export default InitialsAvatar;
