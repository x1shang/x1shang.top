// Scan attributes without mistaking comments or script/style text for HTML tags.
export function* htmlTags(html) {
  const tags = /<!--[\s\S]*?(?:-->|$)|<([a-z][\w:-]*)(?=[\s/>])((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi;
  const rawText = /^(?:script|style|textarea|title|xmp|iframe|noembed|noframes)$/;
  for (let match; (match = tags.exec(html));) {
    if (!match[1]) continue;
    const name = match[1].toLowerCase();
    const attrs = new Map();
    const attributes = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;
    for (const [, key, double, single, bare] of match[2].matchAll(attributes)) {
      const keyLower = key.toLowerCase();
      if (!attrs.has(keyLower)) attrs.set(keyLower, decodeAttribute(double ?? single ?? bare ?? ''));
    }
    const contentStart = tags.lastIndex;
    let contentEnd = contentStart;
    let closed = true;
    if (rawText.test(name)) {
      const endTag = new RegExp('</' + name + '\\s*>', 'gi');
      endTag.lastIndex = contentStart;
      const end = endTag.exec(html);
      contentEnd = end?.index ?? html.length;
      tags.lastIndex = end ? endTag.lastIndex : html.length;
      closed = Boolean(end);
    }
    yield { name, attrs, contentStart, contentEnd, closed, index: match.index };
  }
}

const namedEntities = { amp: '&', apos: "'", gt: '>', lt: '<', nbsp: '\u00a0', quot: '"' };

function decodeAttribute(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|apos|gt|lt|nbsp|quot);/gi, (entity, token) => {
    if (!token.startsWith('#')) return namedEntities[token.toLowerCase()];
    const hex = token[1].toLowerCase() === 'x';
    const point = Number.parseInt(token.slice(hex ? 2 : 1), hex ? 16 : 10);
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '\ufffd';
  });
}
