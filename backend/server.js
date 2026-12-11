'use strict';

const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`AdPack backend server listening on port ${PORT}`);
});
