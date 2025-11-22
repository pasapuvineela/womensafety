const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const caseRoutes = require('./routes/cases');
const policeRoutes = require('./routes/police');
const communityRoutes = require('./routes/community'); // <--- new

const app = express();
app.use(cors());
app.use(express.json());

// connect to MongoDB
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error', err));

// routes
app.use('/api/auth', authRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/police', policeRoutes);
app.use('/api/community', communityRoutes); // <--- new

// basic health
app.get('/api/ping', (req, res) => res.json({ ok: true, now: Date.now() }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server listening on', PORT));