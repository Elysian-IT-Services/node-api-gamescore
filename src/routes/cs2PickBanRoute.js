// src/routes/cs2PickBanRoute.js

import express from 'express';
import { getPickBanCs2 } from '../controllers/controllerPickBanCs2.js';

const router = express.Router();

router.get('/:fixtureId/pickBan', async (req, res) => {
  try {
    const fixtureId = req.params.fixtureId;
    const data = await getPickBanCs2(fixtureId);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
