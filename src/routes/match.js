import { Router } from 'express';
import { matchVehicles } from '../services/matchService.js';
import { validateMatch } from '../validation/validators.js';

const router = Router();

router.post('/', async (req, res) => {
  const result = validateMatch(req.body);
  if (result) return res.status(400).json({ error: result });

  const { problem, matches } = await matchVehicles(req.body);
  if (problem === 'not_configured') return res.status(503).json({ error: 'Smart matching is not available' });
  if (problem === 'unavailable') return res.status(502).json({ error: 'Smart matching is not available right now' });
  res.json({ data: matches, count: matches.length });
});

export default router;
