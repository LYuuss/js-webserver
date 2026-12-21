import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

import { createApp } from '../src/app.js';
import { startTestServer } from '../test-utils/startTestServer.js';

import CharacterService from '@e12110037/js-npmpackage/server/services/characterService.js';
import { findAll, findBySub } from '@e12110037/js-npmpackage/server/repositories/characterRepository.js';

async function createTestApp(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'webserver-')
    );

    const filePath = path.join(directory, 'characters.json');
    const picturesDirectory = path.join(directory, 'pictures');

    await fs.writeFile(filePath, '[]', 'utf8');
    await fs.mkdir(picturesDirectory);

    t.after(async () => {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    });

    const app = createApp(filePath, picturesDirectory);

    const urlRoot = await startTestServer(t, app);

    const service = new CharacterService(
        filePath,
        picturesDirectory
    );

    return { filePath, urlRoot, service, picturesDirectory };
}

function makeCharacter(overrides = {}) {
    return {
        name: 'Achille',
        is_deity: false,
        strength: 60,
        beauty: 45,
        politics: 30,
        vitality: 55,
        ...overrides
    };
}

function makeForm(overrides = {}) {
    return new URLSearchParams(
        makeCharacter(overrides)
    );
}

async function submitForm(url, body) {
    return fetch(url, {
        method: 'POST',
        body,
        redirect: 'manual'
    });
}

const pngImage = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    'base64'
);

function makePictureForm() {
    const form = new FormData();

    form.append(
        'picture',
        new Blob([pngImage], { type: 'image/png' }),
        'achille.png'
    );

    return form;
}

test('GET / affiche les personnages en HTML', async (t) => {
    const { urlRoot, service } = await createTestApp(t);

    await service.create(makeCharacter());

    const response = await fetch(urlRoot);

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get('content-type'),
        /^text\/html/
    );

    const html = await response.text();

    assert.match(html, /Achille/);
    assert.match(html, /Les uniques LYuuss/);
    assert.match(html, /\/assets\/main.css/);
    assert.match(html, /\/assets\/main.js/);
});

test('GET /characters/:id affiche la fiche du personnage', async (t) => {
    const { urlRoot, service } = await createTestApp(t);

    const achille = await service.create(makeCharacter());

    const response = await fetch(
        `${urlRoot}/characters/${achille.sub}`
    );

    assert.equal(response.status, 200);

    const html = await response.text();

    assert.match(html, /Achille/);
    assert.match(html, /Force : 60/);
    assert.match(html, /Modifier/);
});

test('GET /characters/inexistant retourne 404', async (t) => {
    const { urlRoot } = await createTestApp(t);

    const response = await fetch(
        `${urlRoot}/characters/inexistant`
    );

    assert.equal(response.status, 404);
});

test('GET /characters/new affiche le formulaire', async (t) => {
    const { urlRoot } = await createTestApp(t);

    const response = await fetch(
        `${urlRoot}/characters/new`
    );

    assert.equal(response.status, 200);

    const html = await response.text();

    assert.match(html, /Nouveau personnage/);
    assert.match(html, /name="name"/);
    assert.match(html, /name="strength"/);
});

test('POST /characters crée un personnage et redirige', async (t) => {
    const { urlRoot, filePath } = await createTestApp(t);

    const response = await submitForm(
        `${urlRoot}/characters`,
        makeForm()
    );

    assert.equal(response.status, 303);

    const characters = await findAll(filePath);

    assert.equal(characters.length, 1);
    assert.equal(characters[0].name, 'Achille');
    assert.equal(characters[0].strength, 60);
    assert.equal(characters[0].is_deity, false);

    assert.equal(
        response.headers.get('location'),
        `/characters/${characters[0].sub}`
    );
});

test('POST /characters accepte plusieurs relations', async (t) => {
    const { urlRoot, filePath, service } = await createTestApp(t);

    const zeus = await service.create(
        makeCharacter({
            name: 'Zeus',
            is_deity: true
        })
    );

    const ares = await service.create(
        makeCharacter({
            name: 'Arès',
            is_deity: true
        })
    );

    const form = makeForm({ name: 'Kratos' });

    form.append('hate_subs', zeus.sub);
    form.append('hate_subs', ares.sub);

    const response = await submitForm(
        `${urlRoot}/characters`,
        form
    );

    assert.equal(response.status, 303);

    const characters = await findAll(filePath);

    const kratos = characters.find(c => c.name === 'Kratos');

    assert.ok(kratos);

    assert.deepStrictEqual(
        kratos.hate_subs,
        [zeus.sub, ares.sub]
    );
});

test('POST avec _method PATCH modifie le personnage', async (t) => {
    const { urlRoot, filePath, service } = await createTestApp(t);

    const achille = await service.create(makeCharacter());

    const form = makeForm({
        name: 'Achille le héros',
        strength: 50
    });

    form.set('_method', 'PATCH');

    const response = await submitForm(
        `${urlRoot}/characters/${achille.sub}`,
        form
    );

    assert.equal(response.status, 303);

    const updated = await findBySub(
        achille.sub,
        filePath
    );

    assert.equal(updated.name, 'Achille le héros');
    assert.equal(updated.strength, 50);
    assert.equal(updated.sub, achille.sub);
});

test('POST avec _method PUT remplace le personnage', async (t) => {
    const { urlRoot, filePath, service } = await createTestApp(t);

    const achille = await service.create(
        makeCharacter({ family_name: 'Ancien nom' })
    );

    const form = makeForm({
        name: 'Hector',
        strength: 55
    });

    form.set('_method', 'PUT');

    const response = await submitForm(
        `${urlRoot}/characters/${achille.sub}`,
        form
    );

    assert.equal(response.status, 303);

    const updated = await findBySub(achille.sub, filePath);

    assert.equal(updated.name, 'Hector');
    assert.equal(updated.strength, 55);
    assert.equal(updated.family_name, undefined);
    assert.equal(updated.sub, achille.sub);
});

test('POST avec _method DELETE supprime le personnage', async (t) => {
    const { urlRoot, filePath, service } = await createTestApp(t);

    const achille = await service.create(makeCharacter());

    const response = await submitForm(
        `${urlRoot}/characters/${achille.sub}`,
        new URLSearchParams({ _method: 'DELETE' })
    );

    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/');

    assert.equal(
        await findBySub(achille.sub, filePath),
        null
    );
});

test('POST /characters/:id/picture ajoute une image', async (t) => {
    const { urlRoot, filePath, service } = await createTestApp(t);

    const achille = await service.create(makeCharacter());

    const image = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
        'base64'
    );

    const form = new FormData();

    form.append(
        'picture',
        new Blob([image], { type: 'image/png' }),
        'achille.png'
    );

    const response = await submitForm(
        `${urlRoot}/characters/${achille.sub}/picture`,
        form
    );

    assert.equal(response.status, 303);

    const updated = await findBySub(achille.sub, filePath);

    assert.ok(updated.picture);

    const imageResponse = await fetch(
        `${urlRoot}${updated.picture}`
    );

    assert.equal(imageResponse.status, 200);

    assert.deepStrictEqual(
        Buffer.from(await imageResponse.arrayBuffer()),
        image
    );
});

test('Deux modifications simultanées ne laissent aucune image orpheline', async (t) => {
    const {
        filePath,
        urlRoot,
        service,
        picturesDirectory
    } = await createTestApp(t);

    const achille = await service.create(
        makeCharacter(),
        {
            mimetype: 'image/png',
            size: pngImage.length,
            buffer: pngImage
        }
    );

    const url = `${urlRoot}/characters/${achille.sub}/picture`;

    const responses = await Promise.all([
        submitForm(url, makePictureForm()),
        submitForm(url, makePictureForm())
    ]);

    for (const response of responses) {
        assert.equal(response.status, 303);

        assert.equal(
            response.headers.get('location'),
            `/characters/${achille.sub}`
        );
    }

    const persisted = await findBySub(
        achille.sub,
        filePath
    );

    assert.notEqual(persisted.picture, achille.picture);

    const files = await fs.readdir(picturesDirectory);

    assert.deepStrictEqual(files, [
        path.basename(persisted.picture)
    ]);
});

test('Un échec de persistance ne laisse pas une image orpheline', async (t) => {
    const { filePath, picturesDirectory } =
        await createTestApp(t);

    const service = new CharacterService(
        path.join(path.dirname(filePath), 'inexistant.json'),
        picturesDirectory
    );

    await assert.rejects(
        service.create(makeCharacter(), {
            mimetype: 'image/png',
            size: pngImage.length,
            buffer: pngImage
        }),
        { code: 'ENOENT' }
    );

    assert.deepStrictEqual(
        await fs.readdir(picturesDirectory),
        []
    );
});

test('GET /graph affiche les données du graphe en HTML', async (t) => {
    const { urlRoot, service } = await createTestApp(t);

    const zeus = await service.create(
        makeCharacter({
            name: 'Zeus',
            is_deity: true
        })
    );

    const achille = await service.create(
        makeCharacter({
            tutelary_deity_subs: [zeus.sub]
        })
    );

    const response = await fetch(`${urlRoot}/graph`);

    assert.equal(response.status, 200);

    assert.match(
        response.headers.get('content-type'),
        /^text\/html/
    );

    const html = await response.text();

    assert.match(html, /id="character-graph"/);
    assert.match(html, /data-characters="[^"]+"/);
    assert.match(html, /tutelary_deity_subs/);

    assert.ok(html.includes(zeus.sub));
    assert.ok(html.includes(achille.sub));
});