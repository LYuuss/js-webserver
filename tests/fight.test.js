import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';

import app from '../src/app.js';
import { startTestServer } from '../test-utils/startTestServer.js';

function makeCharacters() {
    return Array.from({ length: 20 }, (_, i) => ({
        sub: randomUUID(),
        name: `Character ${i + 1}`,
        is_deity: i >= 10,
        strength: 60,
        beauty: 60,
        politics: 60,
        vitality: 60
    }));
}

async function startTeamServer(t, name, characters) {
    const teamApp = express();

    teamApp.get('/info', (req, res) => {
        res.json({
            version: '1.0.0',
            team: name
        });
    });

    teamApp.get('/characters', (req, res) => {
        res.json(characters);
    });

    return startTestServer(t, teamApp);
}

async function requestFight(urlRoot, team1, team2) {
    return fetch(`${urlRoot}/fight`, {
        method: 'POST',
        body: new URLSearchParams({
            team_1_base_url: team1,
            team_2_base_url: team2
        })
    });
}

test('GET /fight affiche le formulaire de combat', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await fetch(`${urlRoot}/fight`);

    assert.equal(response.status, 200);
    assert.match(
        response.headers.get('content-type'),
        /^text\/html/
    );

    const html = await response.text();

    assert.match(html, /Arène des combats/);
    assert.match(html, /name="team_1_base_url"/);
    assert.match(html, /name="team_2_base_url"/);
    assert.match(html, /method="POST"/i);
});

test('POST /fight affiche les 9 combats', async (t) => {
    const team1Url = await startTeamServer(
        t,
        'Olympiens',
        makeCharacters()
    );

    const team2Url = await startTeamServer(
        t,
        'Titans',
        makeCharacters()
    );

    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        team1Url,
        team2Url
    );

    assert.equal(response.status, 200);
    assert.match(
        response.headers.get('content-type'),
        /^text\/html/
    );

    const html = await response.text();

    assert.match(html, /Olympiens/);
    assert.match(html, /Titans/);
    assert.match(html, /4800/);

    // Vérification du nombre de combats dans le tableau.
    const tbody = html.match(
        /<tbody\b[^>]*>([\s\S]*?)<\/tbody>/
    );

    assert.ok(tbody);

    const rows = tbody[1].match(/<tr\b[^>]*>/g);

    assert.equal(rows?.length, 9);
});

test('POST /fight affiche la disqualification', async (t) => {
    const characters = makeCharacters();

    characters.pop();

    const team1Url = await startTeamServer(
        t,
        'Olympiens',
        makeCharacters()
    );

    const team2Url = await startTeamServer(
        t,
        'Titans',
        characters
    );

    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        team1Url,
        team2Url
    );

    assert.equal(response.status, 200);

    const html = await response.text();

    assert.match(html, /disqualification/i);
    assert.match(html, /Olympiens/);
    assert.match(html, /Titans/);
    assert.match(html, /The team must contain 20 characters/);

    assert.doesNotMatch(html, /<tbody\b/);
});

test('POST /fight refuse une URL invalide', async (t) => {
    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        'invalid-url',
        'http://localhost:8082'
    );

    assert.equal(response.status, 400);

    const html = await response.text();

    assert.match(html, /Les URL des équipes sont invalides/);
});

test('POST /fight retourne 502 si un serveur distant échoue', async (t) => {
    const failingApp = express();

    failingApp.get('/info', (req, res) => {
        res.json({ team: 'Titans' });
    });

    failingApp.get('/characters', (req, res) => {
        res.sendStatus(503);
    });

    const failingUrl = await startTestServer(t, failingApp);

    const validUrl = await startTeamServer(
        t,
        'Olympiens',
        makeCharacters()
    );

    const urlRoot = await startTestServer(t, app);

    const response = await requestFight(
        urlRoot,
        validUrl,
        failingUrl
    );

    assert.equal(response.status, 502);

    const html = await response.text();

    assert.match(
        html,
        /Impossible de récupérer les équipes distantes/
    );
});

