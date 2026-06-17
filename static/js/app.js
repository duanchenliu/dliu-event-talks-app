document.addEventListener('DOMContentLoaded', () => {
    // Application State
    let releaseNotes = [];
    let selectedUpdateIds = [];
    let isFetching = false;

    // DOM Elements
    const timelineContainer = document.getElementById('timeline-container');
    const skeletonLoader = document.getElementById('skeleton-loader');
    const errorMessage = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    const retryBtn = document.getElementById('retry-btn');
    const emptyState = document.getElementById('empty-state');
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const lastUpdatedTime = document.getElementById('last-updated-time');
    
    // Stats Elements
    const statTotal = document.querySelector('#stat-total .stat-value');
    const statFeatures = document.querySelector('#stat-features .stat-value');
    const statIssues = document.querySelector('#stat-issues .stat-value');
    const statOthers = document.querySelector('#stat-others .stat-value');
    
    // Controls Elements
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const dateFilter = document.getElementById('date-filter');
    
    // Sidebar Elements
    const tweetEmptyInstructions = document.getElementById('tweet-empty-instructions');
    const tweetComposer = document.getElementById('tweet-composer');
    const selectedCountNum = document.getElementById('selected-count-num');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCount = document.getElementById('char-count');
    const charCounterWrapper = document.getElementById('char-counter-wrapper');
    const charWarning = document.getElementById('char-warning');
    const clearSelectionBtn = document.getElementById('clear-selection-btn');
    const tweetTemplateSelect = document.getElementById('tweet-template-select');
    const tweetShareBtn = document.getElementById('tweet-share-btn');
    const tweetCopyBtn = document.getElementById('tweet-copy-btn');
    const tweetPreviewBtn = document.getElementById('tweet-preview-btn');
    
    // Modal & Toast Elements
    const previewModal = document.getElementById('preview-modal');
    const mockTweetText = document.getElementById('mock-tweet-text');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    // ==========================================================================
    // INITIALIZATION & DATA FETCHING
    // ==========================================================================
    
    async function fetchReleaseNotes(forceRefresh = false) {
        if (isFetching) return;
        
        isFetching = true;
        showLoading(true);
        errorMessage.classList.add('hidden');
        emptyState.classList.add('hidden');
        
        // Add spin animation to refresh button
        refreshIcon.classList.add('spinning');
        refreshBtn.disabled = true;

        try {
            const url = `/api/release-notes${forceRefresh ? '?refresh=true' : ''}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            releaseNotes = data.updates || [];
            
            // Update last updated timestamp
            if (data.last_updated) {
                lastUpdatedTime.textContent = `Last updated: ${data.last_updated}`;
            } else {
                lastUpdatedTime.textContent = `Last updated: Just now`;
            }

            if (data.warning) {
                showToast(data.warning, 'warning');
            }

            // Calculate overall stats on first load
            updateStats(releaseNotes);
            
            // Clear selection on full reload/refresh
            clearSelection();
            
            // Render the timeline
            filterAndRenderTimeline();
            
        } catch (error) {
            console.error('Error fetching release notes:', error);
            errorText.textContent = error.message || 'Could not fetch release notes from the server.';
            errorMessage.classList.remove('hidden');
            timelineContainer.innerHTML = '';
        } finally {
            isFetching = false;
            showLoading(false);
            refreshIcon.classList.remove('spinning');
            refreshBtn.disabled = false;
            // Initialize Lucide icons for any dynamic elements
            lucide.createIcons();
        }
    }

    function showLoading(isLoading) {
        if (isLoading) {
            skeletonLoader.classList.remove('hidden');
            timelineContainer.classList.add('hidden');
        } else {
            skeletonLoader.classList.add('hidden');
            timelineContainer.classList.remove('hidden');
        }
    }

    // ==========================================================================
    // RENDER TIMELINE & STATS
    // ==========================================================================

    function updateStats(notes) {
        statTotal.textContent = notes.length;
        
        const features = notes.filter(n => n.type.toLowerCase() === 'feature').length;
        const issues = notes.filter(n => n.type.toLowerCase() === 'issue').length;
        const others = notes.length - features - issues;
        
        statFeatures.textContent = features;
        statIssues.textContent = issues;
        statOthers.textContent = others;
    }

    function filterAndRenderTimeline() {
        const searchTerm = searchInput.value.toLowerCase().trim();
        const selectedType = typeFilter.value;
        const daysLimit = dateFilter.value;
        
        let filteredNotes = [...releaseNotes];
        
        // 1. Search term filter
        if (searchTerm) {
            filteredNotes = filteredNotes.filter(note => {
                const typeMatch = note.type.toLowerCase().includes(searchTerm);
                
                // Parse description HTML to search only text content
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = note.description;
                const textContent = tempDiv.textContent || tempDiv.innerText || '';
                const descMatch = textContent.toLowerCase().includes(searchTerm);
                
                const dateMatch = note.date.toLowerCase().includes(searchTerm);
                
                return typeMatch || descMatch || dateMatch;
            });
        }
        
        // 2. Type filter
        if (selectedType !== 'all') {
            filteredNotes = filteredNotes.filter(note => note.type === selectedType);
        }
        
        // 3. Date range filter
        if (daysLimit !== 'all') {
            const limitMs = parseInt(daysLimit) * 24 * 60 * 60 * 1000;
            const now = new Date();
            
            filteredNotes = filteredNotes.filter(note => {
                if (!note.raw_date) return true;
                const noteDate = new Date(note.raw_date);
                return (now - noteDate) <= limitMs;
            });
        }

        renderTimeline(filteredNotes);
    }

    function renderTimeline(notes) {
        if (notes.length === 0) {
            timelineContainer.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        
        // Group notes by date
        const groups = {};
        notes.forEach(note => {
            if (!groups[note.date]) {
                groups[note.date] = [];
            }
            groups[note.date].push(note);
        });

        // Generate HTML structure
        let html = '';
        for (const date in groups) {
            html += `
                <div class="timeline-group">
                    <div class="timeline-date-header">
                        <div class="timeline-badge">
                            <i data-lucide="calendar"></i>
                        </div>
                        <h3 class="timeline-date-title">${date}</h3>
                    </div>
            `;
            
            groups[date].forEach(note => {
                const isSelected = selectedUpdateIds.includes(note.id);
                const typeClass = note.type.toLowerCase();
                const badgeClass = ['feature', 'issue', 'changed', 'deprecated', 'resolved'].includes(typeClass) ? typeClass : 'other';
                
                html += `
                    <article class="timeline-card ${isSelected ? 'selected' : ''}" data-id="${note.id}" id="card-${note.id}">
                        <div class="card-top">
                            <div class="card-meta">
                                <span class="update-badge ${badgeClass}">${note.type}</span>
                            </div>
                            
                            <div class="card-selectors">
                                <label class="custom-checkbox" title="Select to Tweet">
                                    <input type="checkbox" class="note-selector-cb" data-id="${note.id}" ${isSelected ? 'checked' : ''}>
                                    <span class="checkmark"></span>
                                </label>
                            </div>
                        </div>
                        
                        <div class="card-content">
                            ${note.description}
                        </div>
                        
                        <div class="card-actions">
                            <a href="${note.link}" target="_blank" rel="noopener noreferrer" class="card-link">
                                <span>View GCP Documentation</span>
                                <i data-lucide="external-link"></i>
                            </a>
                            
                            <button class="btn btn-card-action btn-icon single-tweet-btn" data-id="${note.id}" title="Tweet this update only">
                                <i data-lucide="twitter"></i>
                                <span>Tweet</span>
                            </button>
                        </div>
                    </article>
                `;
            });
            
            html += `</div>`; // Close timeline-group
        }
        
        timelineContainer.innerHTML = html;
        
        // Re-bind event listeners for new DOM elements
        bindCardEvents();
        lucide.createIcons();
    }

    function bindCardEvents() {
        // Checkboxes change event
        document.querySelectorAll('.note-selector-cb').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const id = e.target.getAttribute('data-id');
                const isChecked = e.target.checked;
                toggleNoteSelection(id, isChecked);
            });
        });

        // Card clicks - clicking a card body toggles its selection (excluding clicking links, buttons, or checkboxes)
        document.querySelectorAll('.timeline-card').forEach(card => {
            card.addEventListener('click', (e) => {
                // Ignore click if it's on an interactive element
                if (e.target.closest('a') || e.target.closest('button') || e.target.closest('label') || e.target.closest('input')) {
                    return;
                }
                const id = card.getAttribute('data-id');
                const cb = card.querySelector('.note-selector-cb');
                cb.checked = !cb.checked;
                toggleNoteSelection(id, cb.checked);
            });
        });

        // Single Tweet Buttons click event
        document.querySelectorAll('.single-tweet-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.getAttribute('data-id');
                tweetSingleUpdate(id);
            });
        });
    }

    // ==========================================================================
    // SELECTION MANAGEMENT
    // ==========================================================================

    function toggleNoteSelection(id, isSelected) {
        const card = document.getElementById(`card-${id}`);
        const cb = card.querySelector('.note-selector-cb');
        
        if (isSelected) {
            if (!selectedUpdateIds.includes(id)) {
                selectedUpdateIds.push(id);
            }
            if (card) card.classList.add('selected');
            if (cb) cb.checked = true;
        } else {
            selectedUpdateIds = selectedUpdateIds.filter(item => item !== id);
            if (card) card.classList.remove('selected');
            if (cb) cb.checked = false;
        }
        
        updateSidebarComposer();
    }

    function clearSelection() {
        selectedUpdateIds = [];
        document.querySelectorAll('.timeline-card').forEach(card => {
            card.classList.remove('selected');
            const cb = card.querySelector('.note-selector-cb');
            if (cb) cb.checked = false;
        });
        updateSidebarComposer();
    }

    // ==========================================================================
    // SIDEBAR COMPOSER & TWEET DRAFTING
    // ==========================================================================

    function updateSidebarComposer() {
        const count = selectedUpdateIds.length;
        selectedCountNum.textContent = count;
        
        if (count > 0) {
            tweetEmptyInstructions.classList.add('hidden');
            tweetComposer.classList.remove('hidden');
            clearSelectionBtn.classList.remove('hidden');
            
            generateDraftedTweet();
        } else {
            tweetEmptyInstructions.classList.remove('hidden');
            tweetComposer.classList.add('hidden');
            clearSelectionBtn.classList.add('hidden');
        }
    }

    function stripHtml(html) {
        const tmp = document.createElement('DIV');
        tmp.innerHTML = html;
        
        // Preserve some clean text formatting
        let text = tmp.textContent || tmp.innerText || '';
        
        // Remove excessive spaces
        text = text.replace(/\s+/g, ' ').trim();
        return text;
    }

    function truncateText(text, maxLength = 140) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength - 3) + '...';
    }

    function generateDraftedTweet() {
        if (selectedUpdateIds.length === 0) return;

        const templateStyle = tweetTemplateSelect.value;
        const selectedNotes = releaseNotes.filter(n => selectedUpdateIds.includes(n.id));
        
        let draftText = '';
        
        if (templateStyle === 'bullet') {
            draftText = `🚀 BigQuery Updates Summary:\n\n`;
            selectedNotes.forEach(note => {
                const text = stripHtml(note.description);
                // Truncate to keep the list clean in a tweet
                const summary = truncateText(text, 100);
                draftText += `• [${note.type}] ${summary}\n`;
            });
            draftText += `\nDetails: https://docs.cloud.google.com/feeds/bigquery-release-notes.xml\n#GoogleCloud #BigQuery`;
            
        } else if (templateStyle === 'excited') {
            draftText = `🔥 Google Cloud BigQuery released some awesome updates!\n\n`;
            selectedNotes.forEach((note, idx) => {
                const text = stripHtml(note.description);
                const summary = truncateText(text, 110);
                draftText += `${idx + 1}️⃣ [${note.type}]: ${summary}\n\n`;
            });
            draftText += `Check them out here: https://docs.cloud.google.com/feeds/bigquery-release-notes.xml\n#GCP #DataEngineering`;
            
        } else if (templateStyle === 'formal') {
            draftText = `Google Cloud BigQuery release updates:\n\n`;
            selectedNotes.forEach(note => {
                const text = stripHtml(note.description);
                const summary = truncateText(text, 120);
                draftText += `- ${note.type}: ${summary} (${note.date})\n`;
            });
            draftText += `\nRelease details: https://docs.cloud.google.com/feeds/bigquery-release-notes.xml\n#BigQuery #GCP`;
        }

        tweetTextarea.value = draftText;
        updateCharCounter();
    }

    function updateCharCounter() {
        const len = tweetTextarea.value.length;
        charCount.textContent = len;
        
        // Standard Twitter length is 280 characters
        if (len > 280) {
            charCounterWrapper.className = 'char-counter danger';
            charWarning.classList.remove('hidden');
        } else if (len > 250) {
            charCounterWrapper.className = 'char-counter warning';
            charWarning.classList.add('hidden');
        } else {
            charCounterWrapper.className = 'char-counter';
            charWarning.classList.add('hidden');
        }
    }

    function tweetSingleUpdate(id) {
        const note = releaseNotes.find(n => n.id === id);
        if (!note) return;
        
        const cleanText = stripHtml(note.description);
        const truncatedCleanText = truncateText(cleanText, 180);
        
        const tweetText = `📢 BigQuery Update (${note.date}):\n${note.type} - ${truncatedCleanText}\n\nRead more: ${note.link}\n#BigQuery #GCP`;
        
        const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }

    // ==========================================================================
    // EVENT LISTENERS & UI INTERACTIONS
    // ==========================================================================

    // Controls change events
    searchInput.addEventListener('input', filterAndRenderTimeline);
    typeFilter.addEventListener('change', filterAndRenderTimeline);
    dateFilter.addEventListener('change', filterAndRenderTimeline);
    
    // Refresh & Retry button events
    refreshBtn.addEventListener('click', () => fetchReleaseNotes(true));
    retryBtn.addEventListener('click', () => fetchReleaseNotes(true));
    
    // Clear selection event
    clearSelectionBtn.addEventListener('click', clearSelection);
    
    // Formatting template change event
    tweetTemplateSelect.addEventListener('change', generateDraftedTweet);
    
    // Live text edit inside composer
    tweetTextarea.addEventListener('input', updateCharCounter);
    
    // Tweet Share Action
    tweetShareBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (!text) return;
        
        const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
    });

    // Copy to Clipboard Action
    tweetCopyBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (!text) return;
        
        navigator.clipboard.writeText(text).then(() => {
            showToast('Draft copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            showToast('Failed to copy. Please copy manually.', 'error');
        });
    });

    // Preview Modal Actions
    tweetPreviewBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        if (!text) return;
        
        mockTweetText.textContent = text;
        previewModal.classList.remove('hidden');
        previewModal.setAttribute('aria-hidden', 'false');
    });

    closeModalBtn.addEventListener('click', closeModal);
    
    // Close modal on click outside container
    previewModal.addEventListener('click', (e) => {
        if (e.target === previewModal) {
            closeModal();
        }
    });

    function closeModal() {
        previewModal.classList.add('hidden');
        previewModal.setAttribute('aria-hidden', 'true');
    }

    // Esc key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !previewModal.classList.contains('hidden')) {
            closeModal();
        }
    });

    // Toast Notification System
    let toastTimeout;
    function showToast(message, type = 'success') {
        clearTimeout(toastTimeout);
        toastMessage.textContent = message;
        
        // Reset classes
        toast.className = 'toast';
        
        if (type === 'success') {
            toast.classList.add('success');
            // Dynamically set checkmark icon or update icon styles
        } else if (type === 'error') {
            toast.classList.add('error');
            toast.style.background = '#ef4444';
            toast.style.boxShadow = '0 10px 25px rgba(239, 68, 68, 0.3)';
        } else if (type === 'warning') {
            toast.classList.add('warning');
            toast.style.background = '#f59e0b';
            toast.style.boxShadow = '0 10px 25px rgba(245, 158, 11, 0.3)';
        }
        
        toast.classList.add('show');
        
        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    // Start fetching release notes on load
    fetchReleaseNotes();
});
