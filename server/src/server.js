require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const models = [
  require('./models/User'),
  require('./models/Job'),
  require('./models/JobListing'),
  require('./models/Company'),
  require('./models/JobCategory'),
  require('./models/SavedJob'),
  require('./models/Interview'),
  require('./models/Resume'),
  require('./models/SavedQuestion'),
];

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
  console.error('Failed to start server: JWT_SECRET must be set to a random value of at least 32 bytes');
  process.exit(1);
}

connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/jobtrack')
  .then(async () => {
    await Promise.all(models.map((model) => model.init()));
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
