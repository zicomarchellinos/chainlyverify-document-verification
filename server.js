'use strict';

const { createApp } = require('./src/app');

const port = Number(process.env.PORT || 3000);
const app = createApp();

app.listen(port, () => {
  console.log(`ChainlyVerify running at http://localhost:${port}`);
  console.log('Ethereum Sepolia anchoring is SIMULATED locally — no real blockchain transaction is sent.');
});
