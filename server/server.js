require('dotenv').config();
const app       = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB then start server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀  Server running on http://localhost:${PORT}`);
    console.log(`📡  API base: http://localhost:${PORT}/api`);
    console.log(`❤️   Health: http://localhost:${PORT}/api/health\n`);
  });
});
