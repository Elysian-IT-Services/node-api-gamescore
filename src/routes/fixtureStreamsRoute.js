// src/routes/fixtureStreamsRoute.js

import express from 'express';
import { getFixtureStreams } from '../controllers/fixtureStreamsController.js';

const router = express.Router();

// Ruta: /fixtures/:fixtureId/streams?sport=cs2|lol|dota2
router.get('/:fixtureId/streams', getFixtureStreams);

export default router;
