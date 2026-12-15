const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const jobRoutes = require('./routes/jobRoutes');
const authRoutes = require('./routes/authRoutes');
const listingRoutes = require('./routes/listingRoutes');
const savedJobRoutes = require('./routes/savedJobRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const profileRoutes = require('./routes/profileRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const resumeRoutes = require('./routes/resumeRoutes');
const prepRoutes = require('./routes/prepRoutes');
const adminRoutes = require('./routes/adminRoutes');
const requireAuth = require('./middleware/requireAuth');
const requireAdmin = require('./middleware/requireAdmin');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/jobs', requireAuth, jobRoutes);
app.use('/api/listings', requireAuth, listingRoutes);
app.use('/api/saved-jobs', requireAuth, savedJobRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);
app.use('/api/profile', requireAuth, profileRoutes);
app.use('/api/interviews', requireAuth, interviewRoutes);
app.use('/api/resumes', requireAuth, resumeRoutes);
app.use('/api/prep', requireAuth, prepRoutes);
app.use('/api/admin', requireAuth, requireAdmin, adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
