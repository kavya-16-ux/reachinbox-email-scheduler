import { Worker, Job } from 'bullmq';
import { redisConnection } from '../config/redis';
import { emailQueue } from './emailQueue';
import { prisma } from '../config/db';
import nodemailer from 'nodemailer';
import { checkAndIncrementHourlyLimit } from '../services/rateLimiter.service';
import { sendSlackAlert } from '../services/slack.service';
import { indexEmailInElasticsearch } from '../services/emailSearch.service';

let transporter: nodemailer.Transporter;

async function setupTransporter() {
  const testAccount = await nodemailer.createTestAccount();
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  console.log(`Ethereal SMTP initialized. User: ${testAccount.user}`);
}

setupTransporter();

export const emailWorker = new Worker(
  'email-queue',
  async (job: Job) => {
    const { emailId, senderEmail, recipient, subject, body, userId } = job.data;
    const maxHourlyLimit = Number(process.env.MAX_EMAILS_PER_HOUR) || 200;

    // 1. Idempotency Check
    const emailRecord = await prisma.email.findUnique({ where: { id: emailId } });
    if (!emailRecord || emailRecord.status === 'SENT') {
      return;
    }

    // 2. Hourly Rate Limit Check
    const { allowed, remainingSeconds } = await checkAndIncrementHourlyLimit(senderEmail, maxHourlyLimit);

    if (!allowed) {
      console.warn(`Hourly limit reached for ${senderEmail}. Rescheduling emailId: ${emailId}`);
      await sendSlackAlert(userId, `Sender ${senderEmail} reached the hourly rate limit of ${maxHourlyLimit}.`);

      const delayMs = remainingSeconds * 1000 + 2000;
      await emailQueue.add('send-email', job.data, { delay: delayMs });

      await prisma.email.update({
        where: { id: emailId },
        data: { status: 'RESCHEDULED' },
      });
      return;
    }

    // 3. Dispatch Email via Ethereal SMTP
    const info = await transporter.sendMail({
      from: senderEmail,
      to: recipient,
      subject,
      html: body,
    });

    console.log(`Email dispatched to ${recipient}`);
    console.log(`Ethereal Preview URL: ${nodemailer.getTestMessageUrl(info)}`);

    // 4. Update Database
    const updated = await prisma.email.update({
      where: { id: emailId },
      data: { status: 'SENT', sentTime: new Date() },
    });

    // 5. Index in Elasticsearch
    await indexEmailInElasticsearch(updated);
  },
  {
    connection: redisConnection,
    concurrency: Number(process.env.WORKER_CONCURRENCY) || 5,
    limiter: {
      max: 1,
      duration: 2000, // 2-second minimum delay between sends
    },
  }
);