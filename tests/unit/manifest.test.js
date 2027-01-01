import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Syarat browser supaya aplikasi bisa di-install: ikon 192 & 512 ada dan ukurannya benar.
test('manifest: aplikasi bisa di-install', () => {
  const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
  expect(m.display).toBe('standalone');
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const icon of m.icons) {
    const png = readFileSync(`public${icon.src}`);
    expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
  }
  expect(readFileSync('index.html', 'utf8')).toContain('rel="manifest"');
});
