import { test } from 'node:test';
import assert from 'node:assert/strict';

import app from '../src/app.js';
import { startTestServer } from '../test-utils/startTestServer.js';

test('GET /info retourne une page HTML', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await fetch(`${urlRoot}/info`);

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get('content-type'),
        /^text\/html/
    );

    const html = await response.text();

    assert.match(html, /Les uniques LYuuss/);
    assert.match(html, /js-webserver-1\.0\.0/);
});