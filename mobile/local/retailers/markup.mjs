export const withoutComments = html => html.replace(/<!--[\s\S]*?-->/g, '');

export function entities(text) {
  const named = {amp:'&',quot:'"',apos:"'",nbsp:' ',euro:'€',lt:'<',gt:'>'};
  return text.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|nbsp|euro|lt|gt);/gi, (whole, code) => {
    if (!code.startsWith('#')) return named[code.toLowerCase()];
    const value = Number(code[1].toLowerCase() === 'x' ? '0x' + code.slice(2) : code.slice(1));
    return value <= 0x10ffff ? String.fromCodePoint(value) : whole;
  });
}

export const plain = text => entities(text.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
export const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const captures = (text, expression) => [...text.matchAll(expression)].map(match => match[1]);

export function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([^\s=/<>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)]
    .map(([,name,double,single,bare]) => [name.toLowerCase(),entities(double ?? single ?? bare ?? '')]));
}

export function tags(html, tag) {
  return captures(html, new RegExp(`<${tag}\\b((?:[^"'<>]|"[^"]*"|'[^']*')*)>`, 'gi')).map(attributes);
}

export function products(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].flatMap(([,attr,body]) => {
    if (attributes(attr).type !== 'application/ld+json') return [];
    try {
      const value = JSON.parse(body);
      return (Array.isArray(value) ? value : [value]).filter(node => node?.['@type'] === 'Product');
    } catch { return []; }
  });
}

export function exactUrl(value, origin, pattern) {
  try {
    const url = new URL(value, origin);
    if (url.origin !== origin || url.username || url.password || url.search || url.hash) return null;
    return pattern.test(decodeURIComponent(url.pathname)) ? url.href : null;
  } catch { return null; }
}

export const one = values => values.length === 1 ? values[0] : null;
export const unique = values => one([...new Set(values)]);
export const enabled = tag => tag && !Object.hasOwn(tag,'disabled') && tag['aria-disabled'] !== 'true';
export const schema = name => 'https://schema.org/' + name;

export function priceCents(value, displayed = value) {
  const stable = String(value);
  if (!/^\d+(?:\.\d{1,2}0*)?$/.test(stable) || Number(stable) !== Number(String(displayed).replace(/\s/g,'').replace(',','.'))) {
    throw Error('Conflicting or invalid EUR price');
  }
  const [whole, fraction=''] = stable.split('.');
  const cents = Number(whole) * 100 + Number(fraction.slice(0,2).padEnd(2,'0'));
  if (!Number.isSafeInteger(cents) || cents < 1) throw Error('Invalid EUR price');
  return cents;
}
