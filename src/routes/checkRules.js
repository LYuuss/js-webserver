import express from 'express';
import TeamService from '@e12110037/js-npmpackage/server/services/teamService.js';

function createCheckRulesRouter(filePath) {
    const router = express.Router();

    const teamService = new TeamService(filePath);

    router.post('/', async (req, res) => {
        const sum = await teamService.checkRules();

        res.render('checkRules', {
            title: 'Vérification des règles',
            sum,
            budget: 4800
        });
    });

    return router;
}

export default createCheckRulesRouter;