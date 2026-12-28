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
  ['$\\frac{a}{b}$', '<mfrac>', 'fractions'],
  ['$\\sqrt{x}$', '<msqrt>', 'square roots'],
  ['$\\alpha$', 'α', 'Greek letters'],
  ['$\\begin{matrix}1&2\\\\3&4\\end{matrix}$', '<mtable', 'matrices'],
  ['$\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}$', '<mo>(</mo>', 'parenthesized matrices'],
  ['$\\begin{aligned}x&=2\\\\y&=3\\end{aligned}$', '<mtable', 'aligned workings'],
  ['$\\begin{cases}x&x>0\\\\0&x\\le0\\end{cases}$', '<mtable', 'cases'],
];
for (const [input, expected, label] of cases) {
  assert.ok(render(input).includes(expected), label + ' should render expected MathML');
}
const unsafe = render('Hello <img src=x onerror=alert(1)>');
assert.ok(unsafe.includes('&lt;img'), 'ordinary tutor text must remain HTML-escaped');
assert.ok(!unsafe.includes('<img'), 'renderer must not emit raw HTML from tutor text');
assert.ok(app.includes('${renderTutorText(m.t)}'), 'tutor message output should use safe maths renderer');

// Regression coverage for nested notation, text escaping, and malformed input.
const edgeCases = [
  ['$\\frac{1}{\\frac{2}{3}}$', '<mfrac>', 'nested fractions'],
  ['$\\frac{a_{i}}{b^{2}}$', '<msub>', 'nested scripts inside fractions'],
  ['\\[x=\\frac{-b}{2a}\\]', 'display="block"', 'display equations'],
  ['$\\begin{matrix}\\frac{1}{2}&x\\\\y&z\\end{matrix}$', '<mtable', 'math inside matrix cells'],
];
for (const [input, expected, label] of edgeCases) {
  assert.ok(render(input).includes(expected), label + ' should render');
}
const textInjection = render('$\\text{<img src=x onerror=alert(1)>}$');
assert.ok(textInjection.includes('&lt;img'), 'text inside math must be escaped');
assert.ok(!textInjection.includes('<img'), 'math text must not emit raw HTML');
const malformed = render('$\\begin{matrix}1&2$');
assert.ok(!malformed.includes('<img'), 'malformed maths must not emit raw HTML');


const scriptCases = [
  ['$x_i^2 (' + cases.length + ' notation cases, edge cases, and HTML escaping).');
, '<msup><msub><mi>x</mi><mrow><mi>i</mi></mrow></msub><mrow><mn>2</mn></mrow></msup>', 'subscript followed by superscript'],
  ['$x^2_i (' + cases.length + ' notation cases, edge cases, and HTML escaping).');
, '<msub><msup><mi>x</mi><mrow><mn>2</mn></mrow></msup><mrow><mi>i</mi></mrow></msub>', 'superscript followed by subscript'],
  ['$\\frac{x_i^2}{y_0} (' + cases.length + ' notation cases, edge cases, and HTML escaping).');
, '<msup><msub><mi>x</mi>', 'combined scripts inside a fraction'],
];
for (const [input, expected, label] of scriptCases) {
  assert.ok(render(input).includes(expected), label + ' should render with nested MathML scripts');
}

console.log('Tutor maths renderer tests passed (' + cases.length + ' notation cases, edge cases, and HTML escaping).');
