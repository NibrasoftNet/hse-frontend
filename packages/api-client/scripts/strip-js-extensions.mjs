#!/usr/bin/env node
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../src/client');
const extensionPattern = /(from\s+['"])(\.\.?\/[^'"]*)\.js(['"])/g;

async function strip(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await strip(fullPath);
    } else if (entry.name.endsWith('.ts')) {
      const source = await readFile(fullPath, 'utf8');
      const updated = source.replace(extensionPattern, '$1$2$3');
      if (updated !== source) {
        await writeFile(fullPath, updated);
      }
    }
  }
}

await strip(root);
console.log('Stripped .js extensions from generated relative imports.');
