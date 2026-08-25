const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 1. Define where the database file will be stored
const dbPath = path.resolve(__dirname, 'database.sqlite');

// 2. Initialize the SQLite database connection
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        
        // 3. Create the 'notes' table if it doesn't already exist
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `;
        
        db.run(createTableQuery, (err) => {
            if (err) {
                console.error('Error creating table:', err.message);
            } else {
                console.log('Notes table is ready.');
            }
        });
    }
});

module.exports = db;
