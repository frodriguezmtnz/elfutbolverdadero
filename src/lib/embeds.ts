// Validaciones de seguridad para contenido embebido/enlaces que llegan de
// Sanity. Se usan en el render (PortableText.astro) para bloquear esquemas
// de URL peligrosos y iframes de dominios no autorizados.

// Solo se admiten enlaces http(s), mailto:, tel:, anclas y rutas relativas.
// Bloquea javascript:, data:, vbscript: y demás esquemas que un editor podría
// pegar en Sanity desde un texto copiado.
// También rechaza URLs protocol-relative (//host) o con barra invertida
// (/\host): no son XSS, pero sacan al usuario del sitio sin pasar por
// esExterno() (sin rel="noopener noreferrer").
export function esHrefSeguro(href: string): boolean {
  const valor = href.trim();
  if (!valor) return false;
  if (/^[#/]/.test(valor)) return !/^[/\\]{2}/.test(valor) && !valor.startsWith('/\\');
  if (/^(mailto:|tel:)/i.test(valor)) return true;
  if (!/^https?:\/\//i.test(valor)) return false;
  try {
    const url = new URL(valor);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0;
  } catch {
    return false;
  }
}

const DOMINIOS_PROPIOS = new Set(['elfutbolverdadero.com', 'www.elfutbolverdadero.com']);

export function esExterno(href: string): boolean {
  const valor = href.trim();
  if (!/^https?:\/\//i.test(valor)) return false;
  try {
    const host = new URL(valor).hostname.toLowerCase().replace(/\.$/, '');
    return !DOMINIOS_PROPIOS.has(host);
  } catch {
    // http(s) mal formada: tratar como externa (más restrictivo con rel/target)
    return true;
  }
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
