const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { createBullBoard } = require('@bull-board/api');
const { BullMQAdapter } = require('@bull-board/api/bullMQAdapter');
const { ExpressAdapter } = require('@bull-board/express');

dotenv.config();

const { initElasticsearch } = require('./config/elasticsearch');
const { initMailer } = require('./config/email');
const { emailQueue } = require('./queues/emailQueue');
require('./queues/emailWorker'); // Starts BullMQ Worker from your queues folder

const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Bull-Board UI Setup
const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');
createBullBoard({
  queues: [new BullMQAdapter(emailQueue)],
  serverAdapter,
});
app.use('/admin/queues', serverAdapter.getRouter());

// Connect API routes (handles /api/emails and /api/slack)
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

async function bootstrap() {
  await initMailer();
  await initElasticsearch();

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:5000`);
    console.log(`BullMQ live dashboard: http://localhost:5000/admin/queues`);
  });
}

bootstrap().catch(console.error);