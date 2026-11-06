const express = require('express');
const { prisma } = require('../config/prisma');
const { emailQueue } = require('../queues/emailQueue');
const { esClient } = require('../config/elasticsearch');

const router = express.Router();

// Schedule bulk or individual emails
router.post('/emails/schedule', async (req, res) => {
  try {
    const {
      senderEmail,
      recipients,
      subject,
      body,
      scheduleDelayMinutes = 0,
      rateLimitDelaySeconds = 2,
    } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'At least one recipient email is required.' });
    }

    let user = await prisma.user.findFirst();
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: 'default-user-id',
          email: senderEmail || 'default@reachinbox.ai',
          name: 'Default User',
        },
      });
    }

    const scheduledBaseTime = Date.now() + Math.max(0, scheduleDelayMinutes * 60 * 1000);
    const createdEmails = [];

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i].trim();
      const scheduledExecutionTime = new Date(
        scheduledBaseTime + i * (rateLimitDelaySeconds * 1000)
      );

      const emailRecord = await prisma.email.create({
        data: {
          userId: user.id,
          senderEmail,
          recipient,
          subject,
          body,
          scheduledTime: scheduledExecutionTime,
          status: 'SCHEDULED',
        },
      });

      const delayMs = Math.max(0, scheduledExecutionTime.getTime() - Date.now());

      await emailQueue.add(
        'send-email',
        {
          emailId: emailRecord.id,
          recipient,
          subject,
          body,
          senderEmail,
          rateLimitDelaySeconds,
        },
        {
          delay: delayMs,
        }
      );

      createdEmails.push(emailRecord);
    }

    res.status(201).json({
      message: `Enqueued ${createdEmails.length} emails successfully.`,
      emails: createdEmails,
    });
  } catch (error) {
    console.error('Scheduling error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get emails by status filter
router.get('/emails', async (req, res) => {
  try {
    const { status } = req.query;
    const where = status ? { status: String(status) } : {};

    const emails = await prisma.email.findMany({
      where,
      orderBy: { scheduledTime: 'desc' },
    });

    res.json(emails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Real-time Elasticsearch multi-match search
router.get('/emails/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || String(q).trim() === '') {
      const allEmails = await prisma.email.findMany({
        where: { status: 'SENT' },
        orderBy: { sentTime: 'desc' },
      });
      return res.json(allEmails);
    }

    const result = await esClient.search({
      index: 'emails',
      body: {
        query: {
          multi_match: {
            query: String(q),
            fields: ['subject^2', 'recipient', 'body'],
            fuzziness: 'AUTO',
          },
        },
      },
    });

    const hits = result.hits.hits.map((hit) => hit._source);
    res.json(hits);
  } catch (error) {
    console.error('Elasticsearch search error:', error);
    res.status(500).json({ error: 'Search failed in Elasticsearch' });
  }
});

// Slack connect webhook
router.post('/slack/connect', async (req, res) => {
  try {
    const { userId = 'default-user-id', webhookUrl } = req.body;
    if (!webhookUrl) {
      return res.status(400).json({ error: 'Webhook URL is required' });
    }

    const user = await prisma.user.upsert({
      where: { id: userId },
      update: { slackWebhookUrl: webhookUrl },
      create: {
        id: userId,
        email: 'default@reachinbox.ai',
        name: 'Default User',
        slackWebhookUrl: webhookUrl,
      },
    });

    res.json({ message: 'Slack webhook configured successfully', user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;