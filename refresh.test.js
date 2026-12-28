const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { publish, schedule } = require('./lib/refresh');

test('start immediately and wait for completion even on failure', async () => {
    let finish, count = 0, errors = 0;
    const timers = [];
    const pending = schedule(async () => {
        if (++count === 1) await new Promise(resolve => { finish = resolve; });
        else throw Error('offline');
    }, 3600000, (fn, ms) => timers.push({ fn, ms }), () => errors++);
    assert.equal(count, 1);
    assert.equal(timers.length, 0);
    finish();
    await pending;
    assert.equal(timers[0].ms, 3600000);
    await timers.shift().fn();
    assert.equal(errors, 1);
    assert.equal(timers.length, 1);
});

test('publication preserves the previous file after a write error', t => {
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'playlist-'));
    t.after(() => fs.rmSync(dir, {recursive: true}));
    const file = path.join(dir, 'test.xml');
    publish(file, 'one');
    publish(file, 'two');
    assert.throws(() => publish(file, null));
    assert.equal(fs.readFileSync(file, 'utf8'), 'two');
    assert.deepEqual(fs.readdirSync(dir), ['test.xml']);
});
