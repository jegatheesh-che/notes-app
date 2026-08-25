document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const newNoteBtn = document.getElementById('newNoteBtn');
    const modal = document.getElementById('noteModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const noteForm = document.getElementById('noteForm');
    const modalTitle = document.getElementById('modalTitle');
    const emptyState = document.getElementById('emptyState');
    const loadingState = document.getElementById('loadingState');
    const notesGrid = document.getElementById('notesGrid');
    const searchInput = document.getElementById('searchInput');

    // UI State
    let isEditing = false;
    let editingNoteId = null;
    let editingNoteCard = null;

    // Load notes when the page starts
    fetchNotes();

    // ==========================================================================
    // API Calls
    // ==========================================================================

    // Fetch all notes from the backend
    async function fetchNotes() {
        try {
            // 1. Show loading state, hide everything else
            emptyState.classList.add('hidden');
            notesGrid.classList.add('hidden');
            loadingState.classList.remove('hidden');

            // 2. Make the HTTP GET request to our Express server
            const response = await fetch('/api/notes');
            
            // 3. Check if the server responded with an error status (like 500)
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            // 4. Parse the JSON response body into a JavaScript object
            const jsonResponse = await response.json();
            const notes = jsonResponse.data;

            // 5. Hide loading state
            loadingState.classList.add('hidden');

            // 6. Update the UI based on the data
            if (notes.length === 0) {
                // Show empty state if there are no notes
                emptyState.classList.remove('hidden');
            } else {
                // Render the notes if they exist
                renderNotes(notes);
                notesGrid.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Failed to fetch notes:', error);
            loadingState.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.querySelector('h2').textContent = 'Error loading notes';
            emptyState.querySelector('p').textContent = 'Please make sure the backend server is running.';
        }
    }

    // ==========================================================================
    // UI Rendering
    // ==========================================================================

    function renderNotes(notes) {
        // Clear out any old HTML in the grid
        notesGrid.innerHTML = '';
        
        // Loop through each note object from the database
        notes.forEach(note => {
            // Create a new article element
            const noteCard = document.createElement('article');
            noteCard.className = 'note-card';
            
            // Format the date nicely
            const date = new Date(note.created_at).toLocaleDateString();

            // Use innerHTML to construct the internal structure
            noteCard.innerHTML = `
                <div class="note-content-wrapper">
                    <h3 class="note-title">${escapeHTML(note.title)}</h3>
                    <p class="note-body">${escapeHTML(note.content)}</p>
                </div>
                <div class="note-footer">
                    <span class="note-date">${date}</span>
                    <div class="note-actions">
                        <button class="action-btn edit-btn" data-id="${note.id}" title="Edit note">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                            </svg>
                        </button>
                        <button class="action-btn delete-btn" data-id="${note.id}" title="Delete note">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
            
            // Append the new card to the grid
            notesGrid.appendChild(noteCard);
        });
    }

    // Simple function to prevent XSS attacks when injecting text into HTML
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ==========================================================================
    // Event Listeners (UI Only for now)
    // ==========================================================================

    newNoteBtn.addEventListener('click', () => {
        isEditing = false;
        editingNoteId = null;
        editingNoteCard = null;
        modalTitle.textContent = 'Create a Note';
        noteForm.reset();
        openModal();
    });

    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    // Handle form submission for creating a new note
    noteForm.addEventListener('submit', async (e) => {
        // Prevent the browser from refreshing the page
        e.preventDefault();
        
        // Read the title and content from the form fields
        const title = document.getElementById('titleInput').value.trim();
        const content = document.getElementById('contentInput').value.trim();
        
        // Validate that both fields contain meaningful text
        if (!title || !content) {
            alert('Both title and content are required.');
            return;
        }

        // Show loading state on the button and prevent duplicate submissions
        const saveBtn = document.getElementById('saveBtn');
        const originalBtnText = saveBtn.textContent;
        saveBtn.textContent = 'Saving...';
        saveBtn.disabled = true;

        try {
            // Determine URL and Method based on mode (EDIT vs CREATE)
            const url = isEditing ? `/api/notes/${editingNoteId}` : '/api/notes';
            const method = isEditing ? 'PUT' : 'POST';

            // Send request with JSON data and Content-Type header
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ title, content })
            });

            // Wait for response and handle HTTP errors
            if (!response.ok) {
                throw new Error(`Failed to save note. Status: ${response.status}`);
            }

            // Read the returned JSON
            const jsonResponse = await response.json();
            const savedNote = jsonResponse.data;

            // On successful creation or update:
            closeModal(); // Close the modal/form
            noteForm.reset(); // Clear the form fields
            
            if (isEditing) {
                // Update the existing card in the DOM directly
                editingNoteCard.querySelector('.note-title').innerHTML = escapeHTML(savedNote.title);
                editingNoteCard.querySelector('.note-body').innerHTML = escapeHTML(savedNote.content);
                
                // Reset edit state
                isEditing = false;
                editingNoteId = null;
                editingNoteCard = null;
            } else {
                // Hide the empty state and ensure notes grid is visible
                emptyState.classList.add('hidden');
                notesGrid.classList.remove('hidden');

                // Add the newly created note to the existing UI
                const noteCard = document.createElement('article');
                noteCard.className = 'note-card';
                
                // Format the date (since the server response doesn't include created_at, we use current date)
                const date = new Date().toLocaleDateString();

                noteCard.innerHTML = `
                    <div class="note-content-wrapper">
                        <h3 class="note-title">${escapeHTML(savedNote.title)}</h3>
                        <p class="note-body">${escapeHTML(savedNote.content)}</p>
                    </div>
                    <div class="note-footer">
                        <span class="note-date">${date}</span>
                        <div class="note-actions">
                            <button class="action-btn edit-btn" data-id="${savedNote.id}" title="Edit note">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                                </svg>
                            </button>
                            <button class="action-btn delete-btn" data-id="${savedNote.id}" title="Delete note">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                `;
                
                // Insert the new note at the beginning of the grid
                notesGrid.insertBefore(noteCard, notesGrid.firstChild);
            }

        } catch (error) {
            console.error('Error creating note:', error);
            alert('Failed to save the note. Please try again.');
        } finally {
            // Reset button state
            saveBtn.textContent = originalBtnText;
            saveBtn.disabled = false;
        }
    });

    // Handle Delete Note (using Event Delegation)
    notesGrid.addEventListener('click', async (e) => {
        // Find the closest delete button to the click target
        const deleteBtn = e.target.closest('.delete-btn');
        if (!deleteBtn) return; // Not a delete button click
        
        // Identify the note ID from the data-id attribute
        const noteId = deleteBtn.getAttribute('data-id');
        
        // Ask for confirmation
        if (!confirm('Are you sure you want to delete this note?')) {
            return; // If canceled, do nothing
        }
        
        // Show deleting state (disable button, reduce opacity)
        deleteBtn.disabled = true;
        deleteBtn.style.opacity = '0.5';
        
        try {
            // Send DELETE request to backend
            const response = await fetch(`/api/notes/${noteId}`, {
                method: 'DELETE'
            });
            
            // Check HTTP response
            if (!response.ok) {
                throw new Error(`Failed to delete. Status: ${response.status}`);
            }
            
            // If successful, remove ONLY this note's card from the DOM
            const noteCard = deleteBtn.closest('.note-card');
            if (noteCard) {
                noteCard.remove();
            }
            
            // If no notes are left, show the empty state again
            if (notesGrid.children.length === 0) {
                notesGrid.classList.add('hidden');
                emptyState.classList.remove('hidden');
            }
            
        } catch (error) {
            console.error('Error deleting note:', error);
            alert('Failed to delete the note. Please try again.');
            // Re-enable button on failure
            deleteBtn.disabled = false;
            deleteBtn.style.opacity = '1';
        }
    });

    // Handle Edit Note (using Event Delegation)
    notesGrid.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-btn');
        if (!editBtn) return;
        
        // 1 & 2. Identify note ID and get existing data from the DOM
        const noteCard = editBtn.closest('.note-card');
        const title = noteCard.querySelector('.note-title').textContent;
        const content = noteCard.querySelector('.note-body').textContent;
        
        // 7. Update JavaScript state
        isEditing = true;
        editingNoteId = editBtn.getAttribute('data-id');
        editingNoteCard = noteCard;
        
        // 4, 5, 6. Populate modal and clearly indicate EDIT mode
        modalTitle.textContent = 'Edit Note';
        document.getElementById('titleInput').value = title;
        document.getElementById('contentInput').value = content;
        
        // 3. Open the existing note modal
        openModal();
    });

    function openModal() {
        modal.classList.remove('hidden');
        setTimeout(() => document.getElementById('titleInput').focus(), 100);
    }

    function closeModal() {
        modal.classList.add('hidden');
        noteForm.reset();
    }
});
