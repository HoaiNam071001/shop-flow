import { readFileSync, writeFileSync } from 'node:fs';

import { buildTokensCss } from './build-css';
import { tokensFileSchema } from './schema';

const source = new URL('./tokens.json', import.meta.url);
const target = new URL('../styles/tokens.css', import.meta.url);

const file = tokensFileSchema.parse(JSON.parse(readFileSync(source, 'utf8')));
writeFileSync(target, buildTokensCss(file));
