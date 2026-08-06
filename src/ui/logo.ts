/** Логотип приложения (inline SVG — без внешних запросов) */

export const BRAND_LOGO_SVG = `<svg class="brand-logo" width="40" height="40" viewBox="0 0 64 64" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#14b8a6"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#logo-bg)"/>
  <rect x="14" y="36" width="8" height="14" rx="2" fill="#ecfdf5" opacity="0.9"/>
  <rect x="26" y="28" width="8" height="22" rx="2" fill="#ecfdf5"/>
  <rect x="38" y="20" width="8" height="30" rx="2" fill="#5eead4"/>
  <circle cx="46" cy="18" r="3" fill="#99f6e4"/>
  <path d="M14 18h36" stroke="#99f6e4" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
</svg>`;
