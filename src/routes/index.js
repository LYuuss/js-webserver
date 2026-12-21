import express from 'express';
import CharacterService from '@e12110037/js-npmpackage/server/services/characterService.js';

function createIndexRouter(filePath, picturesDirectory) {
    const router = express.Router();

    const service = new CharacterService(
        filePath,
        picturesDirectory
    );

    router.get('/', async (req, res) => {
        const characters = await service.getAll();

        res.render('index', {
            title: 'Les uniques LYuuss',
            characters
        });
    });

    router.get('/graph', async (req, res) => {
        const characters = await service.getAll();

        res.render('graph', {
            title: 'Graphe des relations',
            characters
        });
    });

    return router;
}

export default createIndexRouter;