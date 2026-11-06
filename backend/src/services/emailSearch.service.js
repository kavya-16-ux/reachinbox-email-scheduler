const { esClient } = require('../config/elasticsearch');

async function indexEmail(email) {
  try {
    await esClient.index({
      index: 'emails',
      id: email.id,
      document: {
        id: email.id,
        userId: email.userId,
        recipient: email.recipient,
        senderEmail: email.senderEmail,
        subject: email.subject,
        body: email.body,
        status: email.status,
        scheduledTime: email.scheduledTime,
        sentTime: email.sentTime,
      },
    });
    await esClient.indices.refresh({ index: 'emails' });
  } catch (error) {
    console.error('Failed to index email in Elasticsearch:', error.message);
  }
}

async function searchEmailsInES(query) {
  if (!query || query.trim() === '') return [];

  const result = await esClient.search({
    index: 'emails',
    body: {
      query: {
        multi_match: {
          query,
          fields: ['subject^2', 'recipient', 'body'],
          fuzziness: 'AUTO',
        },
      },
    },
  });

  return result.hits.hits.map((hit) => hit._source);
}

module.exports = {
  indexEmail,
  searchEmailsInES,
};