const express = require('express');
const db = require('./database'); // Automatically runs the database connection code

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to parse incoming JSON requests
app.use(express.json());

// Serve static files from the 'public' folder
app.use(express.static('public'));

// Basic health-check endpoint
app.get('/api/health', (req, res) => {
    // This sends a JSON response back to the client
    res.json({
        status: 'success',
        message: 'The Express server is running properly.',
        timestamp: new Date().toISOString()
    });
});

// Create a new note
app.post('/api/notes', (req, res) => {
    const { title, content } = req.body;

    // Validate that title and content exist
    if (!title || !content) {
        return res.status(400).json({
            error: 'Validation failed',
            message: 'Both title and content are required to create a note.'
        });
    }

    // Insert the new note into the SQLite database using a parameterized query
    const insertQuery = `INSERT INTO notes (title, content) VALUES (?, ?)`;
    
    // db.run takes the query, an array of values to replace the ?, and a callback function
    // We use a regular function() instead of () => {} so we can access `this.lastID`
    db.run(insertQuery, [title, content], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to create the note in the database.' });
        }

        // Return a successful response with the newly created note data
        // Status code 201 represents "Created"
        res.status(201).json({
            status: 'success',
            message: 'Note created successfully!',
            data: {
                id: this.lastID, // SQLite automatically generated this ID
                title: title,
                content: content
            }
        });
    });
});

// Get all notes
app.get('/api/notes', (req, res) => {
    // Select all columns from the notes table, ordered by newest first
    const selectQuery = `SELECT * FROM notes ORDER BY created_at DESC`;
    
    // db.all runs the query and returns all matching rows as an array
    db.all(selectQuery, [], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve notes from the database.' });
        }

        // Return a successful response with the array of notes (even if it's empty)
        res.status(200).json({
            status: 'success',
            data: rows
        });
    });
});

// Update a specific note
app.put('/api/notes/:id', (req, res) => {
    const noteId = req.params.id;
    const { title, content } = req.body;

    // Validate that title and content exist
    if (!title || !content) {
        return res.status(400).json({
            error: 'Validation failed',
            message: 'Both title and content are required to update a note.'
        });
    }

    // Update title, content, and updated_at where the id matches
    const updateQuery = `
        UPDATE notes 
        SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = ?
    `;

    // db.run executes the update query
    db.run(updateQuery, [title, content, noteId], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to update the note in the database.' });
        }

        // 'this.changes' tells us how many rows were affected by the UPDATE query
        if (this.changes === 0) {
            // If 0 rows were changed, it means the ID didn't match any existing note
            return res.status(404).json({
                error: 'Not Found',
                message: `No note found with ID ${noteId}`
            });
        }

        // Return a successful response indicating the update worked
        res.status(200).json({
            status: 'success',
            message: `Note ${noteId} updated successfully!`,
            data: {
                id: noteId,
                title: title,
                content: content
            }
        });
    });
});

// Delete a specific note
app.delete('/api/notes/:id', (req, res) => {
    const noteId = req.params.id;

    // Delete the note where the id matches
    const deleteQuery = `DELETE FROM notes WHERE id = ?`;

    // db.run executes the delete query
    db.run(deleteQuery, [noteId], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to delete the note from the database.' });
        }

        // 'this.changes' tells us how many rows were affected by the DELETE query
        if (this.changes === 0) {
            // If 0 rows were deleted, it means the ID didn't match any existing note
            return res.status(404).json({
                error: 'Not Found',
                message: `No note found with ID ${noteId}`
            });
        }

        // Return a successful response indicating the deletion worked
        res.status(200).json({
            status: 'success',
            message: `Note ${noteId} deleted successfully!`
        });
    });
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running and listening on port ${PORT}`);
});
