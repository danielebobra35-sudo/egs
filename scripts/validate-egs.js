'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const root = path.join(__dirname, '..');
const bundle = fs.readFileSync(path.join(root, 'egs-server.js'), 'utf8');

assert.doesNotThrow(() => new Function(bundle), 'server bundle must parse');
const marker = 'globalThis.__EGS_EMBED = ';
const start = bundle.indexOf(marker) + marker.length;
const end = bundle.indexOf(';\nconst __path', start);
assert.ok(start >= marker.length && end > start, 'embedded assets must be present');
const embedded = JSON.parse(bundle.slice(start, end));
const browserApp = embedded.public && embedded.public['app.js'];
assert.equal(typeof browserApp, 'string', 'embedded browser app must exist');
assert.doesNotThrow(() => new Function(browserApp), 'browser JavaScript must parse');

assert.match(bundle, /route\('POST', '\/api\/learning\/ai'/, 'AI API route must exist');
assert.match(browserApp, /pages\.translator/, 'translator page must exist');
assert.match(browserApp, /task:'tutor'/, 'tutor must call the AI route');
assert.match(browserApp, /task:'translate'/, 'translator must call the AI route');
assert.ok(embedded.migrations['003_ai_usage.sql'], 'AI usage migration must exist');
assert.ok(bundle.includes('AI_API_KEY'), 'server must support the secret environment variable');
assert.ok(!bundle.includes('gsk_'), 'no Groq API key may be committed to the repository');

const db = new DatabaseSync(':memory:');
try {
  db.exec('PRAGMA foreign_keys = ON');
  const names = Object.keys(embedded.migrations).filter(x => /^\d+_.*\.sql$/.test(x)).sort();
  assert.deepEqual(names, ['001_init.sql', '002_platform.sql', '003_ai_usage.sql']);
  for (const name of names) db.exec(embedded.migrations[name]);

  const userId = Number(db.prepare(
    "INSERT INTO users(email, name, role, created_at) VALUES (?, ?, 'student', ?)"
  ).run('student@example.test', 'Test Student', new Date().toISOString()).lastInsertRowid);

  const addUsage = db.prepare(`INSERT INTO ai_usage_daily(day, user_id, requests) VALUES (?, ?, 1)
    ON CONFLICT(day, user_id) DO UPDATE SET requests = requests + 1`);
  addUsage.run('2026-12-24', userId);
  addUsage.run('2026-12-24', userId);
  const usage = db.prepare('SELECT requests FROM ai_usage_daily WHERE day = ? AND user_id = ?').get('2026-12-24', userId);
  assert.equal(usage.requests, 2, 'daily usage counter must increment');

  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  const remaining = db.prepare('SELECT COUNT(*) AS n FROM ai_usage_daily').get().n;
  assert.equal(remaining, 0, 'AI usage rows must cascade when a user is deleted');

  console.log('EGS validation passed: server syntax, browser syntax, AI routes, translator wiring and SQLite migrations.');
} finally {
  db.close();
}
