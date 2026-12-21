import express from 'express';

import FightService from '@e12110037/js-npmpackage/server/services/fightService.js';

function normalizeBaseUrl(value) {
    if (typeof value !== 'string') {
        throw new TypeError('Invalid team base URL');
    }

    const url = new URL(value);

    if (!['http:', 'https:'].includes(url.protocol)) {
        throw new TypeError('Invalid protocol');
    }

    if (url.username || url.password) {
        throw new TypeError('Invalid team base URL');
    }

    if (url.search || url.hash) {
        throw new TypeError('Invalid team base URL');
    }

    return url.href.replace(/\/+$/, '');
}

function createFightRouter(service = new FightService()) {
    const router = express.Router();

    router.get('/', (req, res) => {
        res.render('fight', {
            title: 'Arène des combats',
            team1: '',
            team2: '',
            result: null,
            error: null
        });
    });

    router.post('/', async (req, res) => {
        let team1 = req.body?.team_1_base_url;
        let team2 = req.body?.team_2_base_url;

        try {
            team1 = normalizeBaseUrl(team1);
            team2 = normalizeBaseUrl(team2);

        } catch {
            return res.status(400).render('fight', {
                title: 'Arène des combats',
                team1,
                team2,
                result: null,
                error: 'Les URL des équipes sont invalides'
            });
        }

        try {
            const result = await service.fight(team1, team2);

            return res.render('fight', {
                title: 'Arène des combats',
                team1,
                team2,
                result,
                error: null
            });

        } catch {
            return res.status(502).render('fight', {
                title: 'Arène des combats',
                team1,
                team2,
                result: null,
                error: 'Impossible de récupérer les équipes distantes'
            });
        }
    });

    return router;
}

export default createFightRouter;

