import createError from 'http-errors';
import express from 'express';
import path from 'node:path';
import logger from 'morgan';

import createIndexRouter from './routes/index.js';
import infoRouter from './routes/info.js';
import createCharactersRouter from './routes/characters.js';
import createPicturesRouter from './routes/pictures.js'
import createCheckRulesRouter from './routes/checkRules.js';
import createFightRouter from './routes/fight.js';
import methodOverride from 'method-override';
import cachePolicy from '@e12110037/js-npmpackage/server/middlewares/cachePolicy.js';

function createApp(filePath, picturesDirectory){
  var app = express();

  // view engine setup
  app.set('views', path.join(import.meta.dirname, '..', 'views'));
  app.set('view engine', 'ejs');
  
  app.use(cachePolicy);
  app.use(logger('dev'));
  app.use(express.urlencoded({ extended: false }));

  app.use(methodOverride(req => {
      if (req.body && '_method' in req.body) {
          const method = req.body._method;

          delete req.body._method;

          return method;
      }
  }));
  app.use(
      '/assets',
      express.static(
          path.join(import.meta.dirname, '..', 'public', 'dist'),
          {
              cacheControl: false
          }
      )
  );

  app.use('/', createIndexRouter(filePath, picturesDirectory));
  app.use('/info', infoRouter);
  app.use('/characters', createCharactersRouter(filePath, picturesDirectory));
  app.use('/pictures', createPicturesRouter(picturesDirectory));
  app.use('/check_rules', createCheckRulesRouter(filePath));
  app.use('/fight', createFightRouter());

  // catch 404 and forward to error handler
  app.use(function(req, res, next) {
    next(createError(404));
  });

  // error handler
  app.use(function(err, req, res, next) {
    // set locals, only providing error in development
    res.locals.message = err.message;
    res.locals.error = req.app.get('env') === 'development' ? err : {};

    // render the error page
    res.status(err.status || 500);
    res.render('error');
  });
  return app;
}

export { createApp };
export default createApp();
