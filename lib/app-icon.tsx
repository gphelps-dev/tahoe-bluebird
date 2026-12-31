import { ImageResponse } from 'next/og';
/** Home-screen icon. Full bleed, with the peak inside the safe zone so phones can crop it to any shape. */
export const appIcon = (px: number) => new ImageResponse(
  <svg width={px} height={px} viewBox="0 0 64 64">
    <rect width="64" height="64" fill="#0a5ce0" /><circle cx="43" cy="21" r="5.5" fill="#fff" />
    <path d="M-4 64 25 22l10 15 5-6 28 33z" fill="#fff" /><path d="m25 22 10 15-4 4 4 23H20l6-24z" fill="#9db8da" />
  </svg>, { width: px, height: px });
