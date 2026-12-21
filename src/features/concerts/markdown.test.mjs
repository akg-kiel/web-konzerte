import { expect, test } from 'vite-plus/test';

import { concertMarkdown } from './markdown.ts';

test('Sehr tiefe Verschachtelung fällt auf geprüften Klartext zurück', () => {
  const nested = `${'>'.repeat(4000)} *Chor*`;
  expect(concertMarkdown(nested)).toEqual({ text: nested });
  expect(concertMarkdown(`${nested} [Entwurf]`).text).toBeUndefined();
});

test('Vorlagen in nicht angezeigten Markdown-Teilen sperren den ganzen Abschnitt', () => {
  for (const draft of [
    '![Bitte ergänzen](https://example.org/bild)',
    '![[Bild eintragen]](https://example.org/bild)',
    '[Chor](https://example.org/[Platzhalter])',
    '[Chor](https://example.org/ "{{Entwurf}}")'
  ]) {
    const result = concertMarkdown(`Unfertig **mit ${draft}**`);
    expect(result.text).toBeUndefined();
    expect(result.content).toBeUndefined();
  }
});

test('IPv6-Adressen sind gültige Linkziele, aber keine Ausnahme für Zugangsdaten oder Vorlagen', () => {
  const url = 'https://[2001:db8::1]/';
  const { text, content } = concertMarkdown(`[Ensemble](${url})`);
  expect(text).toBe('Ensemble');
  expect(content).toEqual([{ tag: 'a', href: url, children: ['Ensemble'] }]);
  expect(concertMarkdown(`<${url}>`).content[0].href).toBe(url);
  expect(concertMarkdown('[Chor](https://user:pass@[::1]/)').content).toEqual(['Chor']);
  expect(concertMarkdown(`[Chor](${url}[Vorlage])`).text).toBeUndefined();
});

test('Absätze in Zitaten bleiben getrennt, auch ohne weitere Formatierung', () => {
  for (const first of ['Satz eins.', '**Satz** eins.']) {
    const result = concertMarkdown(`> ${first}\n>\n> Satz zwei.`);
    expect(result.text).toBe('Satz eins.\n\nSatz zwei.');
  }
});
