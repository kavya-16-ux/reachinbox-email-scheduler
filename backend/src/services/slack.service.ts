import axios from 'axios';
import { prisma } from '../config/db';

export async function sendSlackAlert(userId: string, message: string) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.slackWebhook) {
      console.log(`[Slack] No webhook configured for user ${userId}. Skipping notification.`);
      return;
    }

    await axios.post(user.slackWebhook, {
      text: `⚠️ *ReachInbox Rate Limit Alert*: ${message}`,
    });
    console.log(`[Slack] Alert successfully sent to user ${userId}`);
  } catch (error: any) {
    console.error('Failed to send Slack alert:', error.message);
  }
}