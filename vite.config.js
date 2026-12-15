import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function validateTreatyDataPlugin() {
  return {
    name: 'validate-treaty-data',
    buildStart() {
      const maritimeData = JSON.parse(fs.readFileSync(new URL('./src/data/maritimeData.json', import.meta.url), 'utf8'));
      const treatyNames = JSON.parse(fs.readFileSync(new URL('./src/data/treatyNames.json', import.meta.url), 'utf8'));
      const byIdx = new Map(treatyNames.map((t) => [t.i, t]));
      if (maritimeData.conventions.length !== 64 || treatyNames.length !== 64 || byIdx.size !== 64) {
        throw new Error(
          `Treaty join check failed: maritimeData=${maritimeData.conventions.length}, treatyNames=${treatyNames.length}, unique=${byIdx.size} (expected 64 ↔ 64)`
        );
      }
      const slugs = new Set();
      for (const c of maritimeData.conventions) {
        const tn = byIdx.get(c.i);
        if (!tn || !tn.short || !tn.title || !tn.slug) {
          throw new Error(`Treaty join check failed: invalid or missing treatyNames entry for index ${c.i}`);
        }
        if (slugs.has(tn.slug)) {
          throw new Error(`Treaty join check failed: duplicate slug "${tn.slug}"`);
        }
        slugs.add(tn.slug);
      }
      const stateSlugs = new Set();
      for (const e of maritimeData.entities) {
        const s = String(e.n)
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        if (!s || stateSlugs.has(s)) {
          throw new Error(`State slug check failed: invalid or duplicate slug "${s}" for "${e.n}"`);
        }
        stateSlugs.add(s);
      }
      if (stateSlugs.size !== 201) {
        throw new Error(`State slug check failed: expected 201 unique state slugs, got ${stateSlugs.size}`);
      }
    },
  };
}

export default defineConfig({
  plugins: [validateTreatyDataPlugin(), react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
