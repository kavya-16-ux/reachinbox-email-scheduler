import { esClient } from '../config/elasticsearch';

const INDEX_NAME = 'emails';

export async function initElasticIndex() {
  try {
    const exists = await esClient.indices.exists({ index: INDEX_NAME });
    if (!exists) {
      await esClient.indices.create({
        index: INDEX_NAME,
        body: {
          mappings: {
            properties: {
              id: { type: 'keyword' },
              userId: { type: 'keyword' },
              recipient: { type: 'keyword' },
              subject: { type: 'text' },
              body: { type: 'text' },
              senderEmail: { type: 'keyword' },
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
    console.error('Elasticsearch index initialization error:', error);
  }
}

export async function indexEmailInElasticsearch(email: any) {
  try {
    await esClient.index({
      index: INDEX_NAME,
      id: email.id,
      document: email,
    });
  } catch (error) {
    console.error('Failed to index email in Elasticsearch:', error);
  }
}

export async function searchEmailsInElasticsearch(query: string) {
  try {
    const response = await esClient.search({
      index: INDEX_NAME,
      body: {
        query: {
          multi_match: {
            query,
            fields: ['subject', 'body', 'recipient', 'senderEmail'],
          },
        },
      },
    });
    return response.hits.hits.map((hit) => hit._source);
  } catch (error) {
    console.error('Search error in Elasticsearch:', error);
    return [];
  }
}