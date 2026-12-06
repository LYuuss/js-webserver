import express from 'express';

const router = express.Router();

router.get('/', (req, res) => {
    res.render('info', {
        title: 'Informations',
        version: 'js-webserver-1.0.0',
        team: 'Les uniques LYuuss'
    });
});

export default router;