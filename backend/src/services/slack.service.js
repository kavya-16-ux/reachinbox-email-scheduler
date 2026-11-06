const axios = require('axios');

async function sendSlackNotification(webhookUrl, message) {
  if (!webhookUrl) return;
  try {
    await axios.post(webhookUrl, {
      text: message,
    });
  } catch (error) {
    console.error('Error sending Slack alert:', error.message);
  }
}

module.exports = {
  sendSlackNotification,
};