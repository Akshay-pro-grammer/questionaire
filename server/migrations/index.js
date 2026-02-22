/**
 * Database Migrations
 * Handles schema versioning and updates
 */

import db from '../db.js';

// Migration definitions
const migrations = [
    {
        version: 1,
        name: 'initial_schema',
        up: () => {
            // Initial schema already handled in db.js
            // This is just for tracking
        }
    },
    {
        version: 2,
        name: 'add_tags_notes_tracking',
        up: () => {
            // Add notes column to problems
            try {
                db.exec(`ALTER TABLE problems ADD COLUMN notes TEXT DEFAULT NULL`);
            } catch (e) {
                // Column might already exist
                if (!e.message.includes('duplicate column')) throw e;
            }

            // Add completed_at for time tracking
            try {
                db.exec(`ALTER TABLE problems ADD COLUMN completed_at DATETIME DEFAULT NULL`);
            } catch (e) {
                if (!e.message.includes('duplicate column')) throw e;
            }

            // Add contest_name column
            try {
                db.exec(`ALTER TABLE problems ADD COLUMN contest_name TEXT DEFAULT NULL`);
            } catch (e) {
                if (!e.message.includes('duplicate column')) throw e;
            }

            // Create tags table
            db.exec(`
                CREATE TABLE IF NOT EXISTS tags (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    color TEXT DEFAULT '#6366f1',
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Create problem_tags junction table
            db.exec(`
                CREATE TABLE IF NOT EXISTS problem_tags (
                    problem_id INTEGER NOT NULL,
                    tag_id INTEGER NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (problem_id, tag_id),
                    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE,
                    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
                )
            `);
        }
    },
    {
        version: 3,
        name: 'add_user_settings_daily_progress',
        up: () => {
            // User settings table
            db.exec(`
                CREATE TABLE IF NOT EXISTS user_settings (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    leetcode_username TEXT DEFAULT NULL,
                    theme TEXT DEFAULT 'dark',
                    daily_goal INTEGER DEFAULT 3,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Insert default settings
            db.exec(`
                INSERT OR IGNORE INTO user_settings (id) VALUES (1)
            `);

            // Daily progress for streak tracking
            db.exec(`
                CREATE TABLE IF NOT EXISTS daily_progress (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    date DATE NOT NULL UNIQUE,
                    problems_solved INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);
        }
    },
    {
        version: 4,
        name: 'add_playlist_topics',
        up: () => {
            // Create topics table
            db.exec(`
                CREATE TABLE IF NOT EXISTS topics (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    playlist_id INTEGER NOT NULL,
                    name TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
                    UNIQUE(playlist_id, name)
                )
            `);

            // Add topic_id to problems
            try {
                db.exec(`ALTER TABLE problems ADD COLUMN topic_id INTEGER DEFAULT NULL REFERENCES topics(id) ON DELETE SET NULL`);
            } catch (e) {
                if (!e.message.includes('duplicate column')) throw e;
            }
        }
    }
];

/**
 * Create migrations table if not exists
 */
function ensureMigrationsTable() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS migrations (
            version INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
}

/**
 * Get current migration version
 */
function getCurrentVersion() {
    try {
        const result = db.prepare('SELECT MAX(version) as version FROM migrations').get();
        return result?.version || 0;
    } catch {
        return 0;
    }
}

/**
 * Run pending migrations
 */
export function runMigrations() {
    ensureMigrationsTable();

    const currentVersion = getCurrentVersion();
    const pending = migrations.filter(m => m.version > currentVersion);

    if (pending.length === 0) {
        console.log('📦 Database is up to date');
        return;
    }

    console.log(`📦 Running ${pending.length} migration(s)...`);

    for (const migration of pending) {
        try {
            console.log(`  → Applying: ${migration.name} (v${migration.version})`);
            migration.up();

            db.prepare('INSERT INTO migrations (version, name) VALUES (?, ?)')
                .run(migration.version, migration.name);

            console.log(`  ✓ Applied: ${migration.name}`);
        } catch (error) {
            console.error(`  ✕ Failed: ${migration.name}`, error.message);
            throw error;
        }
    }

    console.log('📦 All migrations applied successfully');
}

/**
 * Get migration status
 */
export function getMigrationStatus() {
    ensureMigrationsTable();

    const applied = db.prepare('SELECT * FROM migrations ORDER BY version').all();
    const currentVersion = getCurrentVersion();
    const pending = migrations.filter(m => m.version > currentVersion);

    return {
        currentVersion,
        applied,
        pending: pending.map(m => ({ version: m.version, name: m.name })),
    };
}

export default {
    runMigrations,
    getMigrationStatus,
};
