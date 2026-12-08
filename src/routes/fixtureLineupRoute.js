// src/routes/fixtureLineupRoute.js

import express from 'express';
import { getFixtureLineup } from '../controllers/fixtureLineupController.js';

const router = express.Router();

// Ruta: /fixtures/:fixtureId/lineup?sport=cs2|lol|dota2
router.get('/:fixtureId/lineup', getFixtureLineup);

export default router;
