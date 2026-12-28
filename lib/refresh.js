const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

// Readers see either the previous complete file or its replacement.
function publish(file, text, encoding = 'utf8') {
    const temp = file + '.' + randomUUID() + '.tmp';
    try {
        fs.writeFileSync(temp, text, { encoding, flag: 'wx' });
        fs.renameSync(temp, file);
    } finally {
        fs.rmSync(temp, { force: true });
    }
}

async function schedule(generate, delay, later = setTimeout, report = console.error) {
    try {
        await generate();
    } catch (err) {
        report('Playlist refresh failed', err.message);
    } finally {
        later(() => schedule(generate, delay, later, report), delay);
    }
}

module.exports = { publish, schedule };
