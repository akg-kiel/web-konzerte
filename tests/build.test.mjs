import { expect, test } from 'vite-plus/test';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';

import { venue, venueAddress } from '../src/data/venue.ts';
import { getCanonicalUrl, getStaticPagePaths } from '../src/lib/seo.ts';

test('Besuchsplanung nennt den Zugang und das WC; die Kurzfassung verlinkt zu den Details', async () => {
  const visit = await readFile('dist/besuch-planen/index.html', 'utf8');
  const contact = await readFile('dist/kontakt/index.html', 'utf8');
  for (const fact of Object.values(venue.accessibility)) expect(visit).toContain(fact);
  expect(visit).toContain(venueAddress);
  expect(contact).toContain(venue.accessibility.entrance);
  expect(contact).toContain('href="/besuch-planen/#barrierefreiheit"');
  expect(contact).toContain(`href="${venue.concertPhone.href}"`);
});

test('Raumanfragen: native Datumsfelder ohne öffentliche Belegungsprüfung', async () => {
  const html = await readFile('dist/für-veranstalter/index.html', 'utf8');
  const dateInput = (name) => html.match(new RegExp(`<input\\b[^>]*name="${name}"[^>]*>`))?.[0];
  expect(dateInput('Wunschdatum')).toContain('type="date"');
  expect(dateInput('Wunschdatum')).toContain(' required=""');
  expect(dateInput('Alternativdatum')).toContain('type="date"');
  expect(dateInput('Alternativdatum')).not.toContain(' required=""');
  expect(html).not.toContain('Verfügbarkeit am Wunschtermin');
  expect(html).not.toContain('AvailabilityCalendar');
});

test('Startseite liefert ihre Server-Island-Skripte mit passenden CSP-Hashes', async () => {
  const html = await readFile('dist/index.html', 'utf8');
  const headers = await readFile('dist/_headers', 'utf8');
  const policy = headers.match(/^\/\n\s+Content-Security-Policy: (.+)$/m)?.[1];
  expect(policy).toBeTruthy();
  const inlineScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(
    ([, attributes]) => !/\bsrc=|type="(?:application\/ld\+json|speculationrules)"/.test(attributes)
  );
  expect(inlineScripts.length).toBeGreaterThan(0);
  for (const [, , code] of inlineScripts) {
    const hash = createHash('sha256').update(code).digest('base64');
    expect(policy).toContain(`'sha256-${hash}'`);
  }
  expect(policy.match(/script-src [^;]+/)[0]).not.toContain("'unsafe-inline'");
  expect(html).toContain('1440w');
  expect(html).not.toContain('aria-label="Besuch planen"');
  expect(html).not.toContain('aria-label="Raum anfragen"');
  expect(await readFile('dist/llms.txt', 'utf8')).toMatch(/^# Petruskirche/);
});

test('Startseite verlinkt auf das Konzertprogramm und liefert das quadratische Favicon aus', async () => {
  const html = await readFile('dist/index.html', 'utf8');
  expect(html).toMatch(/href="\/programm\/"[^>]*>Konzertprogramm der Petruskirche<\/a>/);
  expect(html).toContain('rel="icon" type="image/png" sizes="96x96" href="/favicon.png"');
  expect(await sharp('dist/favicon.png').metadata()).toMatchObject({
    format: 'png',
    width: 96,
    height: 96
  });
  expect((await readFile('dist/favicon.ico')).subarray(0, 4)).toStrictEqual(
    Buffer.from([0, 0, 1, 0])
  );
});

test('Build: Indexierung, Formularverdrahtung und lokale Karten', async () => {
  expect(await readFile('dist/.assetsignore', 'utf8')).toMatch(/^server$/m);
  const config = JSON.parse(await readFile('dist/server/wrangler.json', 'utf8'));
  expect(config.assets.run_worker_first).toBe(true);
  expect(config.assets.binding).toBe('ASSETS');
  expect(config.workers_dev).toBe(false);

  const site = new URL('https://petruskirche.events/');
  const pageFiles = (await readdir('src/pages', { recursive: true }))
    .filter((file) => file.endsWith('.astro'))
    .map((file) => `./${file}`);
  for (const path of getStaticPagePaths(pageFiles).filter(
    (path) => !path.startsWith('/programm/')
  )) {
    const html = await readFile(`dist${path}index.html`, 'utf8');
    expect(
      html.includes(`rel="canonical" href="${getCanonicalUrl(site, path)}"`),
      path
    ).toBeTruthy();
    expect(html.includes('name="robots" content="index, follow"'), path).toBeTruthy();
  }

  expect(await readFile('dist/404.html', 'utf8')).toContain(
    'name="robots" content="noindex, follow"'
  );

  const enabled = config.vars.CONTACT_FORMS_ENABLED === 'true';
  const email = config.vars.CONTACT_EMAIL;
  for (const path of ['kontakt', 'für-veranstalter']) {
    const html = await readFile(`dist/${path}/index.html`, 'utf8');
    const form = html.match(/<form\b[^>]*>/)?.[0];
    expect(form, `${path}: expected inquiry form`).toBeTruthy();
    expect(form).not.toContain('toolname=');
    expect(form.includes('data-mail-form'), `${path}: activation must match config`).toBe(enabled);
    expect(form.includes(`action="${enabled ? '/api/contact/' : `mailto:${email}?`}`)).toBeTruthy();
    expect(
      html.includes(`href="mailto:${email}"`),
      `${path}: public contact must match config`
    ).toBeTruthy();
  }

  for (const path of ['besuch-planen', 'kontakt']) {
    const html = await readFile(`dist/${path}/index.html`, 'utf8');
    expect(html).toMatch(/href="https:\/\/www\.openstreetmap\.org\/copyright"/);
    expect(html).not.toMatch(/<iframe\b/);
    expect(html.slice(html.indexOf('<body'))).not.toMatch(
      /<(?:script|img|link)\b[^>]*(?:src|href)="https?:\/\//
    );
  }

  if (enabled) {
    expect(config.vars.TURNSTILE_HOSTNAMES).toBe('petruskirche.events');
    expect(config.vars.TURNSTILE_SITE_KEY.trim()).toBeTruthy();
    expect(config.vars.CONTACT_EMAIL).toBe('kontakt@petruskirche.events');
    expect(config.vars.CONTACT_RECIPIENT).toBe('kontakt@petruskirche.events');
    const mailer = config.send_email.find(({ name }) => name === 'MAILER');
    expect(mailer.destination_address).toBe(config.vars.CONTACT_RECIPIENT);
    expect(mailer.allowed_sender_addresses).toStrictEqual([
      'formular@formmail.petruskirche.events'
    ]);
    expect(mailer.remote).toBe(false);
  }
});
