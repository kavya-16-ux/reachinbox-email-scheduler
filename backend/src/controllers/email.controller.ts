import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { emailQueue } from '../queues/emailQueue';
import { searchEmailsInElasticsearch } from '../services/emailSearch.service';

export async function scheduleEmails(req: Request, res: Response) {
  try {
    const { senderEmail, recipients, subject, body, startTime, delaySeconds } = req.body;
    const userId = req.body.userId || 'default-user-id';

    await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: { id: userId, email: senderEmail, name: 'Default User' },
    });

    const startTimestamp = new Date(startTime).getTime();
    const now = Date.now();
    const baseDelay = Math.max(0, startTimestamp - now);
    const stepDelay = (delaySeconds || 2) * 1000;

    const scheduledRecords = [];

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      const jobDelay = baseDelay + i * stepDelay;
      const scheduledTime = new Date(now + jobDelay);

      const emailRecord = await prisma.email.create({
        data: {
          userId,
          recipient,
          senderEmail,
          subject,
          body,
          scheduledTime,
          status: 'SCHEDULED',
        },
      });

      await emailQueue.add(
        'send-email',
        {
          emailId: emailRecord.id,
          userId,
          senderEmail,
          recipient,
          subject,
          body,
        },
        {
          delay: jobDelay,
          jobId: emailRecord.id,
        }
      );

      scheduledRecords.push(emailRecord);
    }

    return res.status(201).json({
      message: `Successfully scheduled ${scheduledRecords.length} emails`,
      emails: scheduledRecords,
    });
  } catch (error: any) {
    console.error('Schedule error:', error);
    return res.status(500).json({ error: error.message });
  }
}

export async function getEmails(req: Request, res: Response) {
  try {
    const status = req.query.status as string;
    const whereClause = status ? { status } : {};
    const emails = await prisma.email.findMany({
      where: whereClause,
      orderBy: { scheduledTime: 'desc' },
    });
    return res.json(emails);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}

export async function searchEmails(req: Request, res: Response) {
  try {
    const query = req.query.q as string;
    if (!query) {
      return res.status(400).json({ error: 'Query parameter q is required' });
    }
    const results = await searchEmailsInElasticsearch(query);
    return res.json(results);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
}