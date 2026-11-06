const axios = require('axios');
const { redisConnection } = require('../config/redis');

const MAX_EMAILS_PER_HOUR = 200;

function getCurrentHourKey(senderEmail) {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  const hour = String(now.getUTCHours()).padStart(2, '0');
  return `ratelimit:${senderEmail}:${year}-${month}-${day}-${hour}`;
}

async function checkAndIncrementHourlyLimit(senderEmail) {
  const key = getCurrentHourKey(senderEmail);
  const currentCount = await redisConnection.incr(key);

  if (currentCount === 1) {
    await redisConnection.expire(key, 3600);
  }

  if (currentCount > MAX_EMAILS_PER_HOUR) {
    return {
      allowed: false,
      currentCount,
      resetInSeconds: await redisConnection.ttl(key),
    };
  }

  return { allowed: true, currentCount };
}

async function sendSlackRateLimitAlert(webhookUrl, senderEmail, currentCount) {
  if (!webhookUrl) return;
  try {
    await axios.post(webhookUrl, {
      text: `⚠️ *Rate Limit Warning*: Sender \`${senderEmail}\` has exceeded the hourly limit of ${MAX_EMAILS_PER_HOUR} emails (Current count: ${currentCount}). Future jobs are being rescheduled.`,
    });
  } catch (err) {
    console.error('Failed to dispatch Slack alert:', err.message);
  }
}

module.exports = {
  checkAndIncrementHourlyLimit,
  sendSlackRateLimitAlert,
  MAX_EMAILS_PER_HOUR,
};