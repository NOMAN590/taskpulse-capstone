require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 TaskPulse Backend running on http://localhost:${PORT}`);
});

// At the bottom of backend/server.js
module.exports = app;