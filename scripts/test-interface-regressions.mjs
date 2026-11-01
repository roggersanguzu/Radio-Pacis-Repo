import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import assert from 'node:assert/strict';
import test from 'node:test';
const loadModule = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Compile real application modules in memory; no fixture database or content writes.
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function(id, parent, ...args) {
  return originalResolve.call(this, id.startsWith('@/') ? path.resolve(__dirname, '../src', id.slice(2)) : id, parent, ...args);
};
loadModule.extensions['.ts'] = function(module, filename) {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  module._compile(output, filename);
};
const { cleanEditorialHtml, normalizeNewsCategory } = loadModule('../src/lib/editorial-content.ts');
const { hasPermission, normalizeAdminRole } = loadModule('../src/lib/rbac.ts');
const { localizeDocument } = loadModule('../src/lib/translation.ts');
const { localePath } = loadModule('../src/i18n/config.ts');
const { POST } = loadModule('../src/app/api/translate/route.ts');
test('Pasted editorial HTML strips invisible colors, executable markup and unsafe URLs', () => {
  const clean = cleanEditorialHtml('<p style="color:black;background:white">Story <strong>bold</strong></p><script>alert(1)</script><a href="javascript:alert(1)">bad</a>');
  assert.ok(clean.includes('<strong>bold</strong>'));
  assert.ok(!/style=|<script|javascript:/i.test(clean));
});
test('Editorial hyperlinks preserve safe URLs and isolate external windows', () => {
  const clean = cleanEditorialHtml('<a href="https://example.com">Source</a>');
  assert.ok(clean.includes('href="https://example.com"'));
  assert.ok(clean.includes('rel="noopener noreferrer"'));
});
test('News categories normalize case and invalid categories', () => {
  assert.equal(normalizeNewsCategory(' health '), 'Health');
  assert.equal(normalizeNewsCategory('invalid'), 'Others');
});
for (const locale of ['sw', 'fr', 'ar']) {
  test(`${locale}: content uses translated fields while preserving source fallback`, () => {
    const source = { title: 'Original', body: 'Body', localizations: { [locale]: { title: 'Translated' } } };
    const localized = localizeDocument(source, locale);
    assert.equal(localized.title, 'Translated'); assert.equal(localized.body, 'Body'); assert.equal(source.title, 'Original');
    assert.equal(localePath(locale, '/news?category=Health'), `/${locale}/news?category=Health`);
  });
}
test('Editor can write and upload; media manager retains separate publishing permissions', () => {
  assert.ok(hasPermission('content_editor_lead', 'content.manage'));
  assert.ok(hasPermission('content_editor_lead', 'media.manage'));
  assert.ok(hasPermission('media_broadcast_manager', 'media.manage'));
  assert.ok(!hasPermission('media_broadcast_manager', 'content.manage'));
  assert.ok(!hasPermission('station_admin', 'system.manage'));
  assert.equal(normalizeAdminRole('editor'), 'content_editor_lead');
});
for (const body of [{locale:'xx',strings:['Hello']},{locale:'fr',strings:'bad'},{locale:'fr',strings:[1]},{locale:'fr',strings:Array(6).fill('hello')},{locale:'fr',strings:['x'.repeat(10001)]}]) {
  test(`Translation rejects malformed batch ${JSON.stringify(body).slice(0,65)}`, async () => {
    const response = await POST(new Request('http://localhost/api/translate', {method:'POST',body:JSON.stringify(body)}));
    assert.equal(response.status,400);
  });
}
test('Translation preserves a complete long paragraph rather than truncating to 350 characters', async () => {
  const originalFetch = global.fetch;
  const key = process.env.OPENROUTER_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
  const source = 'Long newsroom paragraph. '.repeat(35);
  global.fetch = async url => { assert.equal(new URL(url).searchParams.get('q'),source.trim()); return Response.json([[['Paragraphe complet']]]); };
  try {
    const response = await POST(new Request('http://localhost/api/translate', {method:'POST',body:JSON.stringify({locale:'fr',strings:[source]})}));
    assert.equal(response.status,200); assert.deepEqual((await response.json()).translations,['Paragraphe complet']);
  } finally { global.fetch=originalFetch; if(key) process.env.OPENROUTER_API_KEY=key; }
});
test('English translation passthrough makes no external requests', async () => {
  const response = await POST(new Request('http://localhost/api/translate', {method:'POST',body:JSON.stringify({locale:'en',strings:['Hello']})}));
  assert.deepEqual((await response.json()).translations,['Hello']);
});
const { featuredProgrammes } = loadModule('../src/lib/featured-programmes.ts');
const { uniqueProgrammes } = loadModule('../src/lib/programme-order.ts');
const programmeSlot = { day: 'Sunday', frequency: '90.9 FM', title: 'Sunday Mass – English', category: 'Faith', start: '9:00 pm', end: '10:00 pm', startMinutes: 1260, endMinutes: 1320 };
test('Imported punctuation variants collapse before selecting four featured programmes', () => {
  const items = [{title:'Sunday Mass(English)'},{title:'Sunday Mass –English'},{title:'Back In Time'},{title:'Home Beats'},{title:'Kura Kwaru'}];
  assert.equal(uniqueProgrammes(items).length,4);
  assert.deepEqual(featuredProgrammes(items,[],'en').map(item=>item.title),['Sunday Mass(English)','Back In Time','Home Beats','Kura Kwaru']);
});
test('Featured programmes enrich generic MySQL records from matching schedule data without mutating them', () => {
  const items=[{title:'Sunday Mass(English)',slug:'sunday-mass',category:'General',metadata:{}}];
  const shows=featuredProgrammes(items,[programmeSlot,{...programmeSlot,frequency:'94.5 FM'}],'en');
  assert.equal(shows[0].category,'Faith'); assert.equal(shows[0].station,'90.9 FM / 94.5 FM');
  assert.match(shows[0].time,/Sunday/); assert.match(shows[0].time,/9:00/);
  assert.equal(items[0].category,'General'); assert.deepEqual(items[0].metadata,{});
});
test('Programme editorial overrides stay authoritative and details preserve the selected locale', () => {
  const show=featuredProgrammes([{title:'Sunday Mass(English)',slug:'sunday-mass',category:'Worship',metadata:{station:'104.8 FM',time:'Special broadcast'}}],[programmeSlot],'fr')[0];
  assert.equal(show.category,'Worship'); assert.equal(show.station,'104.8 FM'); assert.equal(show.time,'Special broadcast'); assert.equal(show.href,'/fr/programmes/sunday-mass');
});
test('Unscheduled programmes do not invent broadcast times and distinct languages remain distinct', () => {
  const shows=featuredProgrammes([{title:'Sunday Mass (Alur)'},{title:'Sunday Mass (English)'}],[],'ar');
  assert.equal(shows.length,2); assert.equal(shows[0].time,''); assert.equal(shows[0].href,'/ar/programmes');
});
test('French and Arabic schedule dates use their own weekday labels',()=>{
  assert.match(featuredProgrammes([{title:programmeSlot.title}],[programmeSlot],'fr')[0].time,/dimanche/);
  assert.ok(!featuredProgrammes([{title:programmeSlot.title}],[programmeSlot],'ar')[0].time.includes('Sunday'));
});
test('Featured-show text palettes meet 4.5:1 contrast in both light and dark themes',()=>{
  const css=fs.readFileSync(path.resolve(__dirname,'../src/components/home-featured-programmes.module.css'),'utf8');
  const palettes=[...css.matchAll(/--shows-background: (#[a-f0-9]{6});[\s\S]*?--shows-line: (#[a-f0-9]{6});/g)].map(match=>Object.fromEntries([...match[0].matchAll(/--shows-(\w+): (#[a-f0-9]{6});/g)].map(([,name,value])=>[name,value])));
  const luminance=hex=>hex.slice(1).match(/../g).map(value=>parseInt(value,16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4).reduce((sum,value,i)=>sum+value*[.2126,.7152,.0722][i],0);
  assert.equal(palettes.length,2);
  for(const palette of palettes)for(const background of ['background','card'])for(const foreground of ['ink','muted','accent']){
    const a=luminance(palette[foreground]),b=luminance(palette[background]);
    assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`${foreground} on ${background} must remain readable`);
  }
});
