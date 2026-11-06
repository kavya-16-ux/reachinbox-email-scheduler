import { Router } from 'express';
import { scheduleEmails, getEmails, searchEmails } from '../controllers/email.controller';
import { prisma } from '../config/db';

const router = Router();

router.post('/emails/schedule', scheduleEmails);
router.get('/emails', getEmails);
router.get('/emails/search', searchEmails);

router.post('/slack/connect', async (req, res) => {
  const { userId, webhookUrl } = req.body;
  if (!userId || !webhookUrl) {
    return res.status(400).json({ error: 'userId and webhookUrl are required' });
  }
  await prisma.user.upsert({
    where: { id: userId },
    update: { slackWebhook: webhookUrl },
    create: { id: userId, email: 'user@reachinbox.ai', slackWebhook: webhookUrl },
  });
  return res.json({ message: 'Slack webhook connected successfully' });
});

export default router;