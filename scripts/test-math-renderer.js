'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');

const source = fs.readFileSync('egs-server.js', 'utf8');
const marker = 'globalThis.__EGS_EMBED = ';
const start = source.indexOf(marker) + marker.length;
const end = source.indexOf(';\nconst __path', start);
assert.ok(start >= marker.length && end > start, 'embedded EGS bundle should be present');
const embedded = JSON.parse(source.slice(start, end));
const app = embedded.public['app.js'];
const helperStart = app.indexOf('/* Safe local MathML renderer');
const helperEnd = app.indexOf('\nconst KEY=', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'math renderer should be embedded in app.js');
const helper = app.slice(helperStart, helperEnd);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const render = new Function('esc', helper + '\nreturn renderTutorText;')(esc);

const cases = [
  ['$x^2$', '<msup>', 'powers'],
  ['$v_0$', '<msub>', 'subscripts'],
  ['$\\\\frac{a}{b}$', '<mfrac>', 'fractions'],
  ['$\\\\sqrt{x}$', '<msqrt>', 'square roots'],
  ['$\\\\alpha$', 'α', 'Greek letters'],
  ['$\\\\begin{matrix}1&2\\\\\\\\3&4\\\\end{matrix}$', '<mtable', 'matrices'],
  ['$\\\\begin{pmatrix}a&b\\\\\\\\c&d\\\\end{pmatrix}$', '<mo>(</mo>', 'parenthesized matrices'],
  ['$\\\\begin{aligned}x&=2\\\\\\\\y&=3\\\\end{aligned}$', '<mtable', 'aligned workings'],
  ['$\\\\begin{cases}x&x>0\\\\\\\\0&x\\\\le0\\\\end{cases}$', '<mtable', 'cases'],
];
for (const [input, expected, label] of cases) {
  assert.ok(render(input).includes(expected), label + ' should render expected MathML');
}
const unsafe = render('Hello <img src=x onerror=alert(1)>');
assert.ok(unsafe.includes('&lt;img'), 'ordinary tutor text must remain HTML-escaped');
assert.ok(!unsafe.includes('<img'), 'renderer must not emit raw HTML from tutor text');
assert.ok(app.includes('${renderTutorText(m.t)}'), 'tutor message output should use safe maths renderer');
console.log('Tutor maths renderer tests passed (' + cases.length + ' notation cases plus HTML escaping).');
