import {readFileSync} from 'node:fs';
import {compileCatalog} from './catalog.mjs';

const {livers} = JSON.parse(readFileSync('public/data/generated/index.json','utf8'));
compileCatalog(livers, process.argv[2]);
