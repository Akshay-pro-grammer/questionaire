import express from 'express';
import cors from 'cors';
import playlistsRouter from './routes/playlists.js';
import problemsRouter from './routes/problems.js';
import analyticsRouter from './routes/analytics.js';
import tagsRouter from './routes/tags.js';
import topicsRouter from './routes/topics.js';
import settingsRouter from './routes/settings.js';
import importRouter from './routes/import.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { runMigrations } from './migrations/index.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Run database migrations
try {
    runMigrations();
} catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Increased for backup imports

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
});

// Routes
app.use('/api/playlists', playlistsRouter);
app.use('/api', problemsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/tags', tagsRouter);
app.use('/api/topics', topicsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/import', importRouter);
app.use('/api/export', importRouter);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '2.0.0',
    });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Coding Playlist Tracker API running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    console.log(`📈 Dashboard: http://localhost:${PORT}/api/analytics/dashboard`);
});
