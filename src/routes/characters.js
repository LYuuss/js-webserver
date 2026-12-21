import express from 'express';
import multer from 'multer';
import createError from 'http-errors';

import CharacterService from '@e12110037/js-npmpackage/server/services/characterService.js';
import { normalizeCharacterForm } from '../utils/normalizeCharacterForm.js';

function createCharactersRouter(filePath, picturesDirectory) {
    const router = express.Router();

    const service = new CharacterService(
        filePath,
        picturesDirectory
    );

    const upload = multer({
        storage: multer.memoryStorage(),
        limits: {
            fileSize: 2 * 1024 * 1024
        }
    });

    async function requireCharacter(id) {
        const character = await service.getById(id, filePath);

        if (!character) {
            throw createError(404, 'Character not found');
        }

        return character;
    }

    router.get('/', (req, res) => {
        res.redirect('/');
    });

    router.get('/new', async (req, res) => {
        res.render('characters/form', {
            title: 'Nouveau personnage',
            character: {},
            characters: await service.getAll(),
            editing: false
        });
    });

    router.get('/:id', async (req, res) => {
        const character = await requireCharacter(req.params.id);

        res.render('characters/show', {
            title: character.name,
            character,
            characters: await service.getAll()
        });
    });

    router.get('/:id/edit', async (req, res) => {
        const character = await requireCharacter(req.params.id);

        res.render('characters/form', {
            title: `Modifier ${character.name}`,
            character,
            characters: await service.getAll(),
            editing: true
        });
    });

    router.post('/', async (req, res) => {
        const character = await service.create(
            normalizeCharacterForm(req.body)
        );

        res.redirect(303, `/characters/${character.sub}`);
    });

    router.put('/:id', async (req, res) => {
        await requireCharacter(req.params.id);

        await service.replace(
            req.params.id,
            normalizeCharacterForm(req.body)
        );

        res.redirect(303, `/characters/${req.params.id}`);
    });

    router.patch('/:id', async (req, res) => {
        await requireCharacter(req.params.id);

        await service.modify(
            req.params.id,
            normalizeCharacterForm(req.body)
        );

        res.redirect(303, `/characters/${req.params.id}`);
    });

    router.delete('/:id', async (req, res) => {
        await requireCharacter(req.params.id);

        await service.erase(req.params.id);

        res.redirect(303, '/');
    });

    router.post(
        '/:id/picture',
        upload.single('picture'),
        async (req, res) => {
            await requireCharacter(req.params.id);

            await service.modify(
                req.params.id,
                {},
                req.file
            );

            res.redirect(303, `/characters/${req.params.id}`);
        }
    );

    return router;
}

export default createCharactersRouter;