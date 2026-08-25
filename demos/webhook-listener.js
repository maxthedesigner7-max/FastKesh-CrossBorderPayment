const express = require('express');
const crypto = require('crypto');
const app = express();
const PORT = 3000;

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;
if (!WEBHOOK_SECRET) {
  console.error('[ERROR] WEBHOOK_SECRET environment variable is required. Refusing to start.');
  process.exit(1);
}

app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));

app.post('/webhook', (req, res) => {
  console.log('\n======================================================');
  console.log(`🔔 WEBHOOK RECEIVED AT ${new Date().toISOString()}`);
  
  const signature = req.headers['x-fastkesh-signature'];
  const timestamp = req.headers['x-fastkesh-timestamp'];

  if (!signature) {
    console.error('❌ Missing X-FastKesh-Signature header');
    return res.status(401).send('Unauthorized');
  }

  // Verify the signature: hmacSha256(timestamp + "." + json, secret)
  const dataToSign = timestamp + "." + req.rawBody.toString();
  const hmac = crypto.createHmac('sha256', WEBHOOK_SECRET);
  hmac.update(dataToSign);
  const expectedSignature = hmac.digest('hex');

  if (signature !== expectedSignature) {
    console.error(`❌ Signature Verification FAILED!`);
    console.error(`   Expected: ${expectedSignature}`);
    console.error(`   Received: ${signature}`);
    return res.status(401).send('Unauthorized');
  }

  console.log('✅ Signature Verification PASSED');
  console.log('📦 Payload:', JSON.stringify(req.body, null, 2));
  console.log('======================================================\n');

  res.status(200).send('Webhook Received');
});

app.listen(PORT, () => {
  console.log(`Webhook Listener running on http://localhost:${PORT}/webhook`);
  console.log(`HMAC secret loaded from WEBHOOK_SECRET env var (not displayed).`);
});
