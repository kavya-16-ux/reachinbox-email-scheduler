const { Client } = require('@elastic/elasticsearch');

const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
});

async function initElasticsearch() {
  try {
    const exists = await esClient.indices.exists({ index: 'emails' });
    if (!exists) {
      await esClient.indices.create({
        index: 'emails',
        body: {
          mappings: {
            properties: {
              id: { type: 'keyword' },
              userId: { type: 'keyword' },
              recipient: { type: 'text' },
              senderEmail: { type: 'keyword' },
              subject: { type: 'text' },
              body: { type: 'text' },
              status: { type: 'keyword' },
              scheduledTime: { type: 'date' },
              sentTime: { type: 'date' },
            },
          },
        },
      });
      console.log('Elasticsearch "emails" index created');
    }
  } catch (error) {
    console.error('Elasticsearch initialization failed:', error.message);
  }
}

module.exports = { esClient, initElasticsearch };