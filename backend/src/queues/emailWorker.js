const { Worker } = require('bullmq');
const nodemailer = require('nodemailer');
const { redisConnection } = require('../config/redis');
const { getMailer } = require('../config/email');
const { prisma } = require('../config/prisma');
const { esClient } = require('../config/elasticsearch');
const { checkAndIncrementHourlyLimit, sendSlackRateLimitAlert } = require('../services/rateLimiter.service');

const emailWorker = new Worker(
  'email-queue',
  async (job) => {
    const { emailId, recipient, subject, body, senderEmail, rateLimitDelaySeconds } = job.data;

    // Check sliding window hourly capacity
    const rateCheck = await checkAndIncrementHourlyLimit(senderEmail);
    if (!rateCheck.allowed) {
      console.warn(`Hourly limit reached for ${senderEmail}. Rescheduling job ${job.id}`);
      
      const user = await prisma.user.findFirst();
      if (user && user.slackWebhookUrl) {
        await sendSlackRateLimitAlert(user.slackWebhookUrl, senderEmail, rateCheck.currentCount);
      }

      await prisma.email.update({
        where: { id: emailId },
        data: { status: 'RESCHEDULED' },
      });

      const rescheduleDelay = (rateCheck.resetInSeconds || 3600) * 1000;
      await job.moveToDelayed(Date.now() + rescheduleDelay, job.token);
      return;
    }

    // Dispatch via SMTP
    const mailer = getMailer();
    const info = await mailer.sendMail({
      from: `ReachInbox <${senderEmail}>`,
      to: recipient,
      subject,
      html: body,
    });

    console.log(`Email dispatched to ${recipient}`);
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`Ethereal Preview URL: ${previewUrl}`);
    }

    const sentTime = new Date();

    // Update MySQL
    const updatedEmail = await prisma.email.update({
      where: { id: emailId },
      data: {
        status: 'SENT',
        sentTime,
      },
    });

    // Index into Elasticsearch
    try {
      await esClient.index({
        index: 'emails',
        id: updatedEmail.id,
        document: {
          id: updatedEmail.id,
          userId: updatedEmail.userId,
          recipient: updatedEmail.recipient,
          senderEmail: updatedEmail.senderEmail,
          subject: updatedEmail.subject,
          body: updatedEmail.body,
          status: updatedEmail.status,
          scheduledTime: updatedEmail.scheduledTime,
          sentTime: updatedEmail.sentTime,
        },
      });
      await esClient.indices.refresh({ index: 'emails' });
    } catch (esError) {
      console.error('Failed to index dispatched email in Elasticsearch:', esError.message);
    }
  },
  {
    connection: redisConnection,
    limiter: {
      max: 1,
      duration: 2000, // 2-second rate limit between consecutive emails
    },
  }
);

emailWorker.on('failed', (job, err) => {
  console.error(`Job ${job ? job.id : 'unknown'} failed:`, err.message);
});

module.exports = { emailWorker };