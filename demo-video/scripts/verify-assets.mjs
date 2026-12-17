import fs from 'node:fs';
const required=['public/sentry-logo.png','public/grain.png','src/assets/sample-result.json','public/captures/clean/01-landing.png','public/captures/clean/02-sample-result.png'];
for(const f of required){if(!fs.existsSync(f)||fs.statSync(f).size===0) throw new Error(`missing asset: ${f}`)}
console.log(`verified ${required.length} production assets`);
