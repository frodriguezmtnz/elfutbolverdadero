// Validaciones de seguridad para contenido embebido/enlaces que llegan de
// Sanity. Se usan en el render (PortableText.astro) para bloquear esquemas
// de URL peligrosos y iframes de dominios no autorizados.

// Solo se admiten enlaces http(s), mailto:, tel:, anclas y rutas relativas.
// Bloquea javascript:, data:, vbscript: y demás esquemas que un editor podría
// pegar en Sanity desde un texto copiado.
export function esHrefSeguro(href: string): boolean {
  return /^(https?:|mailto:|tel:|#|\/)/i.test(href.trim());
}

export function esExterno(href: string): boolean {
  return /^https?:\/\//i.test(href) && !/elfutbolverdadero\.com(\/|$)/i.test(href);
}

// Allowlist de dominios de embed (los embeds del dataset son YouTube /embed/
// o self). Cualquier otro dominio se degrada a texto en vez de renderizar un
// iframe de origen desconocido. En YouTube además se restringe la ruta para
// no admitir /redirect u otras rutas arbitrarias.
const HOSTS_YOUTUBE = new Set([
  'youtube.com',
  'www.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);
const RUTAS_YOUTUBE = /^\/(?:embed|live|shorts|playlist)\/[^/]+/;
const HOSTS_PROPIOS = new Set(['elfutbolverdadero.com', 'www.elfutbolverdadero.com']);

export function esEmbedPermitido(url: string): boolean {
  if (!/^https:\/\//i.test(url)) return false;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (HOSTS_PROPIOS.has(host)) return true;
    if (!HOSTS_YOUTUBE.has(host)) return false;
    return RUTAS_YOUTUBE.test(parsed.pathname);
  } catch {
    return false;
  }
}
