/**
 * =========================================================================
 * RDEV HUB · SISTEMA DE ICONOS SVG AUTOCONTENIDO (window.RDEV_ICONS)
 * - Reemplaza emojis por iconos SVG vectoriales estilo Lucide (24x24,
 *   stroke="currentColor") sin depender de CDNs ni librerias externas.
 * - Funciona de forma automatica sobre HTML estatico, contenido dinamico
 *   y datos cargados desde Google Sheets (MutationObserver seguro).
 * =========================================================================
 */
window.RDEV_ICONS = (function () {
  'use strict';

  const ICONS = {
    'map': '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
    'rocket': '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    'globe': '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    'wheel': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="9"/><line x1="12" y1="15" x2="12" y2="22"/><line x1="2" y1="12" x2="9" y2="12"/><line x1="15" y1="12" x2="22" y2="12"/><line x1="4.93" y1="4.93" x2="9.88" y2="9.88"/><line x1="14.12" y1="14.12" x2="19.07" y2="19.07"/><line x1="19.07" y1="4.93" x2="14.12" y2="9.88"/><line x1="9.88" y1="14.12" x2="4.93" y2="19.07"/>',
    'compass': '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    'orbit': '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(30 12 12)"/>',
    'network': '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><line x1="10.9" y1="6.9" x2="6.1" y2="16.1"/><line x1="13.1" y1="6.9" x2="17.9" y2="16.1"/><line x1="7.2" y1="18" x2="16.8" y2="18"/>',
    'key': '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 3-9.6 9.6"/><path d="m15.5 7.5 3 3"/>',
    'user': '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
    'lock': '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    'unlock': '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.75-1.4"/>',
    'shield': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    'eye': '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/><path d="M10.58 10.58a2 2 0 0 0 2.83 2.83"/>',
    'save': '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    'refresh': '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><polyline points="21 3 21 8 16 8"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    'clipboard': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    'edit': '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    'trash': '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    'brush': '<path d="m14.7 6.3 3 3L8.5 18.5 5 19l.5-3.5z"/><path d="m12.5 8.5 3 3"/><line x1="17" y1="3" x2="21" y2="7"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.68.26 1.18.88 1.24 1.62H21a2 2 0 1 1 0 4h-.09c-.74.06-1.36.56-1.51 1.38z"/>',
    'link': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    'search': '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    'package': '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><line x1="12" y1="22" x2="12" y2="12"/>',
    'folder': '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    'layers': '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    'plus': '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    'pause': '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    'cloud': '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    'radio': '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>',
    'alert': '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    'x-circle': '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    'check-square': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m9 12 2 2 4-4"/>',
    'tag': '<path d="M20.59 13.41 11 3H4v7l9.59 9.59a2 2 0 0 0 2.82 0l4.18-4.18a2 2 0 0 0 0-2.82z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    'loader': '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
    'calendar': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'volume': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    'volume-x': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    'target': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    'trophy': '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    'medal-gold': '<circle cx="12" cy="14" r="6" stroke="#fbbf24" fill="rgba(251,191,36,0.22)"/><path d="M8.5 8.5 6 3h4l2 4 2-4h4l-2.5 5.5" stroke="#fbbf24"/><text x="12" y="16.5" text-anchor="middle" font-size="7" font-weight="800" fill="#fde047" stroke="none">1</text>',
    'medal-silver': '<circle cx="12" cy="14" r="6" stroke="#cbd5e1" fill="rgba(203,213,225,0.22)"/><path d="M8.5 8.5 6 3h4l2 4 2-4h4l-2.5 5.5" stroke="#cbd5e1"/><text x="12" y="16.5" text-anchor="middle" font-size="7" font-weight="800" fill="#f1f5f9" stroke="none">2</text>',
    'medal-bronze': '<circle cx="12" cy="14" r="6" stroke="#fb923c" fill="rgba(251,146,60,0.22)"/><path d="M8.5 8.5 6 3h4l2 4 2-4h4l-2.5 5.5" stroke="#fb923c"/><text x="12" y="16.5" text-anchor="middle" font-size="7" font-weight="800" fill="#fed7aa" stroke="none">3</text>',
    'party': '<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10"/><path d="m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11-.11.7-.72 1.22-1.43 1.22H17"/>',
    'scale': '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    'shuffle': '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    'sort-az': '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="M20 8h-5"/><path d="M15 10V6.5a2.5 2.5 0 0 1 5 0V10"/><path d="M15 14h5l-5 6h5"/>',
    'dice': '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>',
    'gamepad': '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="13" r="0.8" fill="currentColor"/><circle cx="17.5" cy="11" r="0.8" fill="currentColor"/><rect x="2" y="6" width="20" height="12" rx="5"/>',
    'stadium': '<ellipse cx="12" cy="7" rx="9" ry="3"/><path d="M3 7v10c0 1.66 4.03 3 9 3s9-1.34 9-3V7"/><path d="M8 14v4"/><path d="M12 14v5"/><path d="M16 14v4"/>',
    'piano': '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="4" x2="7" y2="13"/><line x1="11" y1="4" x2="11" y2="13"/><line x1="15" y1="4" x2="15" y2="13"/><line x1="19" y1="4" x2="19" y2="13"/><line x1="3" y1="13" x2="21" y2="13"/>',
    'sliders': '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    'headphones': '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    'music': '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    'zap': '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    'pin': '<line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/>',
    'bulb': '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'sparkles': '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    'flame': '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    'star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    'cube': '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
    'wrench': '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    'laptop': '<rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/>',
    'monitor': '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    'smartphone': '<rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    'plug': '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    'palette': '<circle cx="13.5" cy="6.5" r=".75" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".75" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".75" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".75" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    'clapper': '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="m2 10 20-4"/><path d="m7 5 3 4"/><path d="m14 4 3 4"/>',
    'ruler': '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/>',
    'book': '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    'cpu': '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M20 9h3M20 14h3M1 9h3M1 14h3"/>',
    'message': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    'flask': '<path d="M10 2v7.31L4.6 18.6A2 2 0 0 0 6.3 21.5h11.4a2 2 0 0 0 1.7-2.9L14 9.31V2"/><path d="M8.5 2h7"/><line x1="7" y1="15" x2="17" y2="15"/>',
    'building': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M16 10h.01M8 10h.01M12 14h.01M16 14h.01M8 14h.01"/>',
    'bar-chart': '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    'tree': '<path d="M12 3 5 14h14Z"/><path d="M12 14v7"/>',
    'swirl': '<path d="M12 12c0-2 1.5-3.5 3.5-3.5S19 10 19 12c0 3.87-3.13 7-7 7-4.97 0-9-4.03-9-9 0-5.52 4.48-10 10-10"/>',
    'waves': '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
    'dna': '<path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m17 6-2.5-2.5"/><path d="m14 8-1-1"/><path d="m7 18 2.5 2.5"/>',
    'bird': '<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/>',
    'drum': '<ellipse cx="12" cy="9" rx="8" ry="3.5"/><path d="M4 9v6c0 1.93 3.58 3.5 8 3.5s8-1.57 8-3.5V9"/><line x1="12" y1="3" x2="12" y2="5.5"/>',
    'dot-green': '<circle cx="12" cy="12" r="5" fill="#34d399" stroke="none"/>',
    'dot-amber': '<circle cx="12" cy="12" r="5" fill="#fbbf24" stroke="none"/>',
    'dot-rose': '<circle cx="12" cy="12" r="5" fill="#fb7185" stroke="none"/>',
    'dot-violet': '<circle cx="12" cy="12" r="5" fill="#c084fc" stroke="none"/>',
    'dot-cyan': '<circle cx="12" cy="12" r="5" fill="#22d3ee" stroke="none"/>',
  };

  const EMOJI_MAP = {
    '🗺️': 'map', '🗺': 'map',
    '🚀': 'rocket',
    '🌐': 'globe',
    '🎡': 'wheel',
    '🧭': 'compass',
    '🌌': 'orbit',
    '🕸️': 'network', '🕸': 'network',
    '🔑': 'key',
    '👤': 'user',
    '🔒': 'lock',
    '🔓': 'unlock',
    '🔐': 'shield',
    '👁️': 'eye', '👁': 'eye',
    '🙈': 'eye-off',
    '💾': 'save',
    '🔄': 'refresh',
    '⬇️': 'download', '⬇': 'download',
    '⬆️': 'upload', '⬆': 'upload',
    '📋': 'clipboard',
    '📝': 'file-text',
    '✏️': 'edit', '✏': 'edit',
    '🗑️': 'trash', '🗑': 'trash',
    '🧹': 'brush',
    '⚙️': 'settings', '⚙': 'settings',
    '🔗': 'link',
    '🔍': 'search', '🔎': 'search',
    '📦': 'package',
    '📂': 'folder',
    '🗂️': 'layers', '🗂': 'layers',
    '➕': 'plus',
    '⏸️': 'pause', '⏸': 'pause',
    '☁️': 'cloud', '☁': 'cloud',
    '📡': 'radio',
    '🟢': 'dot-green',
    '🟡': 'dot-amber',
    '🔴': 'dot-rose',
    '🟣': 'dot-violet',
    '⚠️': 'alert', '⚠': 'alert',
    '❌': 'x-circle',
    '☑️': 'check-square', '☑': 'check-square',
    '🆕': 'tag',
    '⏳': 'loader',
    '📅': 'calendar',
    '🔊': 'volume',
    '🔇': 'volume-x',
    '🎯': 'target',
    '🏆': 'trophy',
    '🥇': 'medal-gold',
    '🥈': 'medal-silver',
    '🥉': 'medal-bronze',
    '🎉': 'party',
    '⚖️': 'scale', '⚖': 'scale',
    '🔀': 'shuffle',
    '🔤': 'sort-az',
    '🎲': 'dice',
    '🎮': 'gamepad',
    '🕹️': 'gamepad', '🕹': 'gamepad',
    '🎰': 'wheel',
    '🏟️': 'stadium', '🏟': 'stadium',
    '🎹': 'piano',
    '🎛️': 'sliders', '🎛': 'sliders',
    '🎧': 'headphones',
    '🎵': 'music',
    '⚡': 'zap',
    '📌': 'pin',
    '💡': 'bulb',
    '✨': 'sparkles',
    '🔥': 'flame',
    '⭐': 'star',
    '🧊': 'cube',
    '🧰': 'wrench',
    '🛠️': 'wrench', '🛠': 'wrench',
    '💻': 'laptop',
    '🖥️': 'monitor', '🖥': 'monitor',
    '📱': 'smartphone',
    '🔌': 'plug',
    '🎨': 'palette',
    '🎬': 'clapper',
    '📐': 'ruler',
    '📚': 'book',
    '🧠': 'cpu',
    '💬': 'message',
    '🔬': 'flask',
    '🏢': 'building',
    '📊': 'bar-chart',
    '📈': 'trending-up',
    '🪐': 'orbit',
    '🌳': 'tree',
    '🌀': 'swirl',
    '🌊': 'waves',
    '🧬': 'dna',
    '🐦': 'bird',
    '🥁': 'drum',
    '🪵': 'layers',
    '🫧': 'sparkles',
  };

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  const EMOJI_KEYS = Object.keys(EMOJI_MAP).sort(function (a, b) {
    return b.length - a.length;
  });
  const EMOJI_REGEX = new RegExp(EMOJI_KEYS.map(escapeRegex).join('|'), 'g');

  const SKIP_TAGS = {
    SCRIPT: 1,
    STYLE: 1,
    TEXTAREA: 1,
    INPUT: 1,
    OPTION: 1,
    SELECT: 1,
    CODE: 1,
    PRE: 1,
    SVG: 1,
    CANVAS: 1,
  };

  let isMutating = false;
  let observer = null;

  function ensureStyles() {
    if (document.getElementById('rdev-icon-styles')) return;
    const style = document.createElement('style');
    style.id = 'rdev-icon-styles';
    style.textContent =
      '.rdev-ico{display:inline-block;width:1.08em;height:1.08em;vertical-align:-0.17em;flex-shrink:0;pointer-events:none;}';
    document.head.appendChild(style);
  }

  function svg(name, extraClass) {
    const body = ICONS[name] || ICONS['sparkles'];
    const cls = extraClass ? 'rdev-ico ' + extraClass : 'rdev-ico';
    return (
      '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body +
      '</svg>'
    );
  }

  function fromEmoji(emoji, extraClass) {
    const key = String(emoji || '').trim();
    const name = EMOJI_MAP[key];
    return name ? svg(name, extraClass) : '';
  }

  function createSvgNode(name) {
    const wrap = document.createElement('span');
    wrap.innerHTML = svg(name);
    return wrap.firstChild;
  }

  function shouldSkipNode(node) {
    let cur = node.parentNode;
    while (cur && cur.nodeType === 1) {
      if (SKIP_TAGS[cur.tagName]) return true;
      if (cur.isContentEditable) return true;
      if (cur.classList && cur.classList.contains('rdev-ico')) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  function replaceTextNode(textNode) {
    if (!textNode || textNode.nodeType !== 3) return;
    const value = textNode.nodeValue;
    if (!value) return;
    EMOJI_REGEX.lastIndex = 0;
    if (!EMOJI_REGEX.test(value)) return;
    if (shouldSkipNode(textNode)) return;

    EMOJI_REGEX.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let lastIdx = 0;
    let match;

    while ((match = EMOJI_REGEX.exec(value)) !== null) {
      if (match.index > lastIdx) {
        frag.appendChild(document.createTextNode(value.slice(lastIdx, match.index)));
      }
      const iconName = EMOJI_MAP[match[0]];
      if (iconName) {
        const node = createSvgNode(iconName);
        if (node) frag.appendChild(node);
      } else {
        frag.appendChild(document.createTextNode(match[0]));
      }
      lastIdx = EMOJI_REGEX.lastIndex;
    }

    if (lastIdx < value.length) {
      frag.appendChild(document.createTextNode(value.slice(lastIdx)));
    }

    if (textNode.parentNode) {
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }

  function scan(root) {
    const target = root || document.body;
    if (!target) return;
    ensureStyles();

    if (target.nodeType === 3) {
      isMutating = true;
      try {
        replaceTextNode(target);
      } finally {
        isMutating = false;
      }
      return;
    }

    if (target.nodeType !== 1 && target.nodeType !== 9) return;
    if (SKIP_TAGS[target.tagName]) return;

    const nodes = [];
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    let current;
    while ((current = walker.nextNode())) {
      EMOJI_REGEX.lastIndex = 0;
      if (EMOJI_REGEX.test(current.nodeValue)) {
        nodes.push(current);
      }
    }

    if (!nodes.length) return;
    isMutating = true;
    try {
      for (let i = 0; i < nodes.length; i++) {
        replaceTextNode(nodes[i]);
      }
    } finally {
      isMutating = false;
    }
  }

  function startObserver() {
    if (observer || !document.body || typeof MutationObserver === 'undefined') return;
    observer = new MutationObserver(function (mutations) {
      if (isMutating) return;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'characterData') {
          scan(m.target);
        } else if (m.addedNodes && m.addedNodes.length) {
          for (let j = 0; j < m.addedNodes.length; j++) {
            scan(m.addedNodes[j]);
          }
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  function boot() {
    ensureStyles();
    scan(document.body);
    startObserver();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // =========================================================================
  // GALERIA EXTENDIDA LUCIDE (1,500+ ICONOS SVG CON RESPALDO OFFLINE)
  // =========================================================================
  const GALLERY_CATEGORIES = [
    'Todos',
    'Destacados',
    'Código y Tech',
    'Diseño y Media',
    'Juegos y Audio',
    'Ciencia y 3D',
    'Interfaz y Datos',
    'General',
  ];

  const FEATURED_SET = {
    'rocket': 1, 'globe': 1, 'map': 1, 'wheel': 1, 'cpu': 1, 'bot': 1,
    'sparkles': 1, 'zap': 1, 'flame': 1, 'trophy': 1, 'gamepad-2': 1,
    'gamepad': 1, 'compass': 1, 'layers': 1, 'code': 1, 'terminal': 1,
    'database': 1, 'cloud': 1, 'shield': 1, 'lock': 1, 'key': 1,
    'music': 1, 'headphones': 1, 'palette': 1, 'cube': 1, 'box': 1,
    'atom': 1, 'flask-conical': 1, 'orbit': 1, 'bar-chart-3': 1,
    'trending-up': 1, 'brain': 1, 'dice-5': 1, 'target': 1, 'wrench': 1,
    'lightbulb': 1, 'star': 1, 'heart': 1, 'film': 1, 'camera': 1,
    'smartphone': 1, 'monitor': 1, 'laptop': 1, 'plug': 1, 'folder': 1,
    'book-open': 1, 'network': 1, 'sliders-horizontal': 1,
  };

  const SPANISH_ALIASES = {
    'rocket': 'cohete lanzar publicado inicio espacio',
    'globe': 'mundo web internet global sitio atlas',
    'map': 'mapa ruta roadmap proyecto hub',
    'wheel': 'ruleta rueda giro sorteo',
    'compass': 'brujula laberinto navegacion camino algoritmo',
    'orbit': 'orbita planeta sistema solar fisica espacio',
    'network': 'red grafo nodos interconexion mapa',
    'cpu': 'procesador chip ia cerebro tecnologia',
    'bot': 'robot ia asistente agente automatizacion',
    'brain': 'cerebro mente ia inteligencia aprendizaje',
    'code': 'codigo programacion desarrollo html js',
    'terminal': 'consola comandos shell cli',
    'database': 'base datos bd sheets sql almacenamiento',
    'cloud': 'nube sync sheets respaldo servidor',
    'server': 'servidor backend hosting api',
    'shield': 'escudo seguridad cifrado admin proteccion',
    'lock': 'candado bloqueo seguridad privado',
    'key': 'llave acceso clave password login',
    'user': 'usuario perfil persona cuenta admin',
    'users': 'usuarios equipo grupo comunidad',
    'star': 'estrella favorito media prioridad destacado',
    'flame': 'fuego alta prioridad caliente popular',
    'zap': 'rayo rapido energia desarrollo reflejos',
    'sparkles': 'brillo magia ia nuevo destacado',
    'lightbulb': 'idea foco bombilla creatividad',
    'trophy': 'trofeo torneo ganador premio competencia',
    'target': 'objetivo meta punteria precision',
    'gamepad': 'juego control mando arcade consola',
    'dice': 'dado azar suerte 3d mesa',
    'music': 'musica audio sonido nota cancion',
    'headphones': 'audifonos musica focus podcast ambiente',
    'volume': 'volumen sonido audio altavoz bocina',
    'mic': 'microfono voz grabar audio',
    'radio': 'radio senal transmision vivo radar',
    'piano': 'piano teclado musica sintetizador',
    'palette': 'paleta color diseno arte pintura',
    'brush': 'pincel dibujo arte limpiar diseno',
    'pen': 'lapiz pluma editar dibujar firma',
    'camera': 'camara foto imagen captura',
    'video': 'video pelicula clip grabacion',
    'film': 'cine video edicion montaje',
    'clapper': 'claqueta video cine edicion',
    'image': 'imagen foto galeria png',
    'layers': 'capas pila tier list orden estructura',
    'box': 'caja cubo 3d paquete blender',
    'cube': 'cubo 3d blender geometria malla',
    'atom': 'atomo ciencia fisica quimica energia',
    'flask': 'matraz laboratorio ciencia experimento quimica',
    'dna': 'adn biologia vida conway evolucion',
    'waves': 'ondas fluido agua plasma sonido',
    'swirl': 'espiral caos vortice remolino',
    'tree': 'arbol binario grafo naturaleza datos',
    'bird': 'ave pajaro parvada boids',
    'chart': 'grafico estadistica metricas datos analytics',
    'trending': 'tendencia crecimiento ranking ordenamiento',
    'bar': 'barras grafico estadistica ranking',
    'sliders': 'controles mezclador ajustes consola ecualizador',
    'wrench': 'llave herramienta ajuste reparacion dev',
    'settings': 'engrane configuracion ajustes opciones',
    'plug': 'enchufe conector compuerta logica electronica api',
    'laptop': 'laptop computadora codigo escritorio app',
    'monitor': 'pantalla monitor escritorio pc',
    'smartphone': 'celular telefono movil qr app',
    'qr': 'codigo qr escaner enlace',
    'folder': 'carpeta archivos proyectos directorio',
    'file': 'archivo documento nota texto json',
    'book': 'libro notas estudio conocimiento wiki',
    'calendar': 'calendario fecha meta agenda',
    'clock': 'reloj tiempo cronometro pomodoro',
    'timer': 'temporizador cronometro pomodoro',
    'hourglass': 'reloj arena tiempo espera fisica',
    'search': 'buscar lupa filtro explorar',
    'link': 'enlace link url compartir',
    'download': 'descargar exportar guardar',
    'upload': 'subir importar cargar',
    'save': 'guardar respaldo disco',
    'trash': 'basura eliminar borrar limpiar',
    'heart': 'corazon me gusta salud favorito',
    'home': 'inicio casa portal hub',
    'sun': 'sol luz tema dia',
    'moon': 'luna noche tema oscuro',
    'eye': 'ojo vista mostrar portafolio',
    'check': 'check listo completado tarea aprobado',
    'pin': 'chincheta pendiente fijar',
    'flag': 'bandera meta hito torneo',
    'award': 'medalla premio logro',
    'crown': 'corona rey top lider primero',
    'gauge': 'medidor velocidad rendimiento benchmark',
    'activity': 'actividad pulso senal monitor vivo',
    'wifi': 'wifi conexion red internet',
    'bluetooth': 'bluetooth inalambrico dispositivo',
    'battery': 'bateria energia carga',
    'mail': 'correo email mensaje contacto',
    'message': 'mensaje chat conversacion asistente',
    'bell': 'campana notificacion alerta',
    'gift': 'regalo premio sorpresa',
    'shopping': 'tienda compras carrito',
    'wallet': 'cartera dinero presupuesto pago',
    'map-pin': 'ubicacion pin lugar mapa',
  };

  let cachedLucideByKebab = null;
  let cachedGalleryCatalog = null;

  function escapeAttr(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function pascalToKebab(name) {
    return String(name || '')
      .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
      .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
      .replace(/([a-zA-Z])([0-9])/g, '$1-$2')
      .toLowerCase();
  }

  function getLucideIndex() {
    const lib = window.lucide && window.lucide.icons;
    if (!lib || typeof lib !== 'object') return null;
    if (cachedLucideByKebab) return cachedLucideByKebab;
    cachedLucideByKebab = Object.create(null);
    const keys = Object.keys(lib);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const kebab = pascalToKebab(k);
      if (!cachedLucideByKebab[kebab]) {
        cachedLucideByKebab[kebab] = lib[k];
      }
      if (!cachedLucideByKebab[k.toLowerCase()]) {
        cachedLucideByKebab[k.toLowerCase()] = lib[k];
      }
    }
    return cachedLucideByKebab;
  }

  function serializeChildren(list) {
    if (!Array.isArray(list)) return '';
    let out = '';
    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      if (!Array.isArray(entry) || !entry[0]) continue;
      const tag = String(entry[0]);
      const attrs = entry[1] && typeof entry[1] === 'object' ? entry[1] : {};
      let attrStr = '';
      const attrKeys = Object.keys(attrs);
      for (let j = 0; j < attrKeys.length; j++) {
        const ak = attrKeys[j];
        if (ak === 'key') continue;
        attrStr += ' ' + ak + '="' + escapeAttr(attrs[ak]) + '"';
      }
      if (Array.isArray(entry[2]) && entry[2].length) {
        out += '<' + tag + attrStr + '>' + serializeChildren(entry[2]) + '</' + tag + '>';
      } else {
        out += '<' + tag + attrStr + '/>';
      }
    }
    return out;
  }

  function renderLucideNode(iconDef, extraClass) {
    if (!Array.isArray(iconDef) || !iconDef.length) return '';
    let children = iconDef;
    if (typeof iconDef[0] === 'string' && iconDef[0] === 'svg' && Array.isArray(iconDef[2])) {
      children = iconDef[2];
    }
    const inner = serializeChildren(children);
    if (!inner) return '';
    const cls = extraClass ? 'rdev-ico ' + extraClass : 'rdev-ico';
    return (
      '<svg class="' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      inner +
      '</svg>'
    );
  }

  function renderIcon(value, extraClass) {
    const raw = String(value || '').trim();
    if (!raw) return svg('rocket', extraClass);

    let name = raw;
    if (raw.indexOf('ico:') === 0) {
      name = raw.slice(4).trim().toLowerCase();
    } else if (EMOJI_MAP[raw]) {
      return svg(EMOJI_MAP[raw], extraClass);
    }

    if (ICONS[name]) {
      return svg(name, extraClass);
    }

    const lucideIdx = getLucideIndex();
    if (lucideIdx) {
      const def = lucideIdx[name] || lucideIdx[name.replace(/-/g, '')];
      if (def) {
        const rendered = renderLucideNode(def, extraClass);
        if (rendered) return rendered;
      }
    }

    return svg('rocket', extraClass);
  }

  function classifyIcon(kebab) {
    if (/(code|terminal|cpu|chip|bot|brain|database|server|cloud|wifi|bluetooth|bug|git|binary|braces|brackets|laptop|monitor|smartphone|tablet|hard-drive|usb|plug|circuit|qr|webhook|network|router|cable|battery|power|keyboard|mouse)/.test(kebab)) {
      return 'Código y Tech';
    }
    if (/(palette|brush|pen|pencil|eraser|camera|video|film|clapper|image|frame|aperture|layers|layout|grid|crop|ruler|scissors|eye|wand|paint|pipette|type|font|figma|sparkles)/.test(kebab)) {
      return 'Diseño y Media';
    }
    if (/(game|dice|music|audio|headphone|mic|volume|speaker|radio|disc|guitar|drum|piano|trophy|medal|award|crown|target|sword|shield|swords|flag|ticket|puzzle|joystick|club|spade|diamond|heart)/.test(kebab)) {
      return 'Juegos y Audio';
    }
    if (/(atom|flask|test-tube|microscope|dna|orbit|planet|rocket|compass|telescope|magnet|wave|flame|droplet|snowflake|sun|moon|wind|zap|bolt|tree|leaf|sprout|flower|bird|fish|bug|box|cube|hexagon|octagon|triangle|pentagon|prism)/.test(kebab)) {
      return 'Ciencia y 3D';
    }
    if (/(chart|bar|line|pie|trending|activity|gauge|calendar|clock|timer|alarm|hourglass|check|circle|square|arrow|chevron|search|filter|sliders|settings|wrench|hammer|lock|unlock|key|user|users|mail|message|bell|folder|file|book|bookmark|clipboard|list|table|tag|hash|link|share|download|upload|save|trash)/.test(kebab)) {
      return 'Interfaz y Datos';
    }
    return 'General';
  }

  function buildAliases(kebab) {
    const parts = [kebab.replace(/-/g, ' ')];
    const keys = Object.keys(SPANISH_ALIASES);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (kebab === k || kebab.indexOf(k) !== -1) {
        parts.push(SPANISH_ALIASES[k]);
      }
    }
    return parts.join(' ').toLowerCase();
  }

  function getGalleryCatalog() {
    const lucideIdx = getLucideIndex();
    const hasLucide = Boolean(lucideIdx);
    if (cachedGalleryCatalog && cachedGalleryCatalog._hasLucide === hasLucide) {
      return cachedGalleryCatalog;
    }

    const seen = Object.create(null);
    const items = [];

    function pushName(kebab) {
      if (!kebab || seen[kebab]) return;
      if (kebab.indexOf('dot-') === 0 || kebab.indexOf('medal-') === 0) return;
      seen[kebab] = 1;
      items.push({
        id: 'ico:' + kebab,
        name: kebab,
        category: classifyIcon(kebab),
        featured: Boolean(FEATURED_SET[kebab]),
        searchText: buildAliases(kebab),
      });
    }

    Object.keys(FEATURED_SET).forEach(pushName);
    if (hasLucide && window.lucide && window.lucide.icons) {
      const lucideKeys = Object.keys(window.lucide.icons);
      for (let i = 0; i < lucideKeys.length; i++) {
        pushName(pascalToKebab(lucideKeys[i]));
      }
    }
    Object.keys(ICONS).forEach(pushName);

    const catalog = {
      total: items.length,
      categories: GALLERY_CATEGORIES,
      items: items,
      _hasLucide: hasLucide,
    };
    cachedGalleryCatalog = catalog;
    return catalog;
  }

  return {
    svg: svg,
    fromEmoji: fromEmoji,
    renderIcon: renderIcon,
    getGalleryCatalog: getGalleryCatalog,
    scan: scan,
    ICONS: ICONS,
  };
})();
