// Global State
let state = {
    releases: [],
    filteredReleases: [],
    activeTag: 'all',
    searchQuery: '',
    sortOrder: 'newest',
    selectedText: '',
    isLoading: false
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    releasesContainer: document.getElementById('releases-container'),
    searchInput: document.getElementById('search-input'),
    tagsFilter: document.getElementById('tags-filter'),
    sortSelect: document.getElementById('sort-select'),
    activeFiltersInfo: document.getElementById('active-filters-info'),
    clearFiltersBtn: document.getElementById('clear-filters-btn'),
    
    // Stats
    countTotal: document.getElementById('count-total'),
    countGa: document.getElementById('count-ga'),
    countPreview: document.getElementById('count-preview'),
    countOther: document.getElementById('count-other'),
    
    // Modal
    tweetModal: document.getElementById('tweet-modal'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCount: document.getElementById('char-count'),
    tweetPreviewText: document.getElementById('tweet-preview-text'),
    closeModalBtn: document.getElementById('close-modal-btn'),
    cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
    publishTweetBtn: document.getElementById('publish-tweet-btn'),
    
    // Floating selection button
    floatingTweetBtn: document.getElementById('floating-tweet-btn'),
    
    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchReleases();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Notes
    elements.refreshBtn.addEventListener('click', fetchReleases);
    
    // Filters & Search
    elements.searchInput.addEventListener('input', debounce((e) => {
        state.searchQuery = e.target.value.trim().toLowerCase();
        applyFiltersAndSort();
    }, 300));
    
    elements.tagsFilter.addEventListener('click', (e) => {
        const btn = e.target.closest('.tag-btn');
        if (!btn) return;
        
        // Update active class
        document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        state.activeTag = btn.dataset.tag;
        applyFiltersAndSort();
    });
    
    elements.sortSelect.addEventListener('change', (e) => {
        state.sortOrder = e.target.value;
        applyFiltersAndSort();
    });
    
    elements.clearFiltersBtn.addEventListener('click', () => {
        elements.searchInput.value = '';
        state.searchQuery = '';
        state.activeTag = 'all';
        
        document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.tag-btn[data-tag="all"]').classList.add('active');
        
        elements.sortSelect.value = 'newest';
        state.sortOrder = 'newest';
        
        applyFiltersAndSort();
    });
    
    // Selection Tweet triggers
    document.addEventListener('mouseup', handleTextSelection);
    document.addEventListener('touchend', handleTextSelection);
    
    elements.floatingTweetBtn.addEventListener('mousedown', (e) => {
        // Prevent clearing selection when clicking the button
        e.preventDefault();
        e.stopPropagation();
        openTweetModal(state.selectedText, true);
    });
    
    // Modal controls
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelTweetBtn.addEventListener('click', closeTweetModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeTweetModal();
    });
    
    elements.tweetTextarea.addEventListener('input', updateCharCountAndPreview);
    
    elements.publishTweetBtn.addEventListener('click', publishTweet);
}

// Fetch Release Notes
async function fetchReleases() {
    if (state.isLoading) return;
    
    setLoadingState(true);
    
    try {
        const response = await fetch('/api/releases');
        const data = await response.json();
        
        if (data.success && data.releases) {
            // Process and enrich release notes with tags
            state.releases = data.releases.map(release => {
                const tags = determineTags(release);
                return { ...release, tags };
            });
            
            showToast('Release notes loaded successfully!', 'success');
            calculateStats();
            applyFiltersAndSort();
        } else {
            throw new Error(data.error || 'Failed to fetch release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showToast(`Error: ${error.message}`, 'error');
        renderErrorState(error.message);
    } finally {
        setLoadingState(false);
    }
}

// Toggle Loading UI States
function setLoadingState(loading) {
    state.isLoading = loading;
    if (loading) {
        elements.refreshIcon.classList.add('spinning');
        elements.refreshBtn.disabled = true;
        renderSkeletons();
    } else {
        elements.refreshIcon.classList.remove('spinning');
        elements.refreshBtn.disabled = false;
    }
}

// Show skeleton cards during loading
function renderSkeletons() {
    elements.releasesContainer.innerHTML = `
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
    `;
}

function renderErrorState(message) {
    elements.releasesContainer.innerHTML = `
        <div class="error-state" style="text-align: center; padding: 3rem; background: var(--card-bg); border-radius: var(--border-radius-md); border: 1px dashed var(--accent-purple);">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 3rem; color: var(--accent-purple); margin-bottom: 1rem;"></i>
            <h3 style="font-family: var(--font-display); font-size: 1.25rem; margin-bottom: 0.5rem;">Failed to load update feed</h3>
            <p style="color: var(--text-secondary); max-width: 400px; margin: 0 auto 1.5rem auto; font-size: 0.9rem;">${message}</p>
            <button class="btn btn-primary" onclick="fetchReleases()">Try Again</button>
        </div>
    `;
}

// Tag classification helper
function determineTags(release) {
    const textToScan = `${release.title} ${release.content}`.toLowerCase();
    const tags = [];
    
    // GA Check
    if (textToScan.includes('general availability') || textToScan.includes(' ga ') || textToScan.includes('(ga)')) {
        tags.push('GA');
    }
    // Preview Check
    if (textToScan.includes('preview') || textToScan.includes('beta') || textToScan.includes('pre-release')) {
        tags.push('Preview');
    }
    // SQL & Query
    if (textToScan.includes('sql') || textToScan.includes('query') || textToScan.includes('select') || textToScan.includes('syntax') || textToScan.includes('function') || textToScan.includes('procedure')) {
        tags.push('SQL');
    }
    // Security
    if (textToScan.includes('security') || textToScan.includes('iam') || textToScan.includes('encryption') || textToScan.includes('kms') || textToScan.includes('credentials') || textToScan.includes('access control') || textToScan.includes('permission')) {
        tags.push('Security');
    }
    // Performance
    if (textToScan.includes('performance') || textToScan.includes('optimize') || textToScan.includes('fast') || textToScan.includes('speed') || textToScan.includes('latency') || textToScan.includes('slots') || textToScan.includes('execution')) {
        tags.push('Performance');
    }
    // Storage
    if (textToScan.includes('storage') || textToScan.includes('table') || textToScan.includes('partition') || textToScan.includes('cluster') || textToScan.includes('materialized') || textToScan.includes('clone')) {
        tags.push('Storage');
    }
    // Pricing
    if (textToScan.includes('pricing') || textToScan.includes('cost') || textToScan.includes('billing') || textToScan.includes('pricing-model') || textToScan.includes('invoice') || textToScan.includes('charge')) {
        tags.push('Pricing');
    }
    
    // Default fallback
    if (tags.length === 0) {
        tags.push('General');
    }
    
    return tags;
}

// Calculate Stats for Top Ribbon
function calculateStats() {
    const total = state.releases.length;
    let ga = 0;
    let preview = 0;
    let other = 0;
    
    state.releases.forEach(r => {
        if (r.tags.includes('GA')) ga++;
        else if (r.tags.includes('Preview')) preview++;
        else other++;
    });
    
    elements.countTotal.textContent = total;
    elements.countGa.textContent = ga;
    elements.countPreview.textContent = preview;
    elements.countOther.textContent = other;
}

// Apply Filters, Search and Sorting
function applyFiltersAndSort() {
    let result = [...state.releases];
    
    // 1. Tag Filtering
    if (state.activeTag !== 'all') {
        result = result.filter(r => r.tags.includes(state.activeTag));
    }
    
    // 2. Search filtering
    if (state.searchQuery) {
        result = result.filter(r => 
            r.title.toLowerCase().includes(state.searchQuery) || 
            r.content.toLowerCase().includes(state.searchQuery)
        );
    }
    
    // 3. Sorting
    result.sort((a, b) => {
        const dateA = new Date(a.published);
        const dateB = new Date(b.published);
        return state.sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });
    
    state.filteredReleases = result;
    
    // Toggle active filter info area
    if (state.activeTag !== 'all' || state.searchQuery) {
        elements.activeFiltersInfo.style.display = 'flex';
        elements.activeFiltersInfo.querySelector('span').innerHTML = 
            `Showing <strong>${result.length}</strong> updates matching filters.`;
    } else {
        elements.activeFiltersInfo.style.display = 'none';
    }
    
    renderReleases();
}

// Render release cards to DOM
function renderReleases() {
    const container = elements.releasesContainer;
    container.innerHTML = '';
    
    if (state.filteredReleases.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: 4rem; background: var(--card-bg); border-radius: var(--border-radius-md); border: 1px dashed rgba(255,255,255,0.06);">
                <i class="fa-solid fa-folder-open" style="font-size: 2.5rem; color: var(--text-muted); margin-bottom: 1rem;"></i>
                <h4 style="margin-bottom: 0.25rem;">No updates found</h4>
                <p style="color: var(--text-secondary); font-size: 0.9rem;">Try adjusting your search keywords or tags.</p>
            </div>
        `;
        return;
    }
    
    state.filteredReleases.forEach((release, index) => {
        const card = document.createElement('article');
        card.className = 'release-card';
        card.dataset.id = release.id;
        
        // Format Date
        const dateObj = new Date(release.published);
        const formattedDate = isNaN(dateObj) ? release.published : dateObj.toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
        
        // Build badges HTML
        const badgesHtml = release.tags.map(tag => {
            let badgeClass = 'badge-general';
            let iconClass = 'fa-tag';
            
            if (tag === 'GA') { badgeClass = 'badge-ga'; iconClass = 'fa-circle-check'; }
            else if (tag === 'Preview') { badgeClass = 'badge-preview'; iconClass = 'fa-compass'; }
            else if (tag === 'SQL') { badgeClass = 'badge-sql'; iconClass = 'fa-code'; }
            else if (tag === 'Security') { badgeClass = 'badge-security'; iconClass = 'fa-shield-halved'; }
            else if (tag === 'Performance') { badgeClass = 'badge-performance'; iconClass = 'fa-bolt'; }
            
            return `<span class="badge ${badgeClass}"><i class="fa-solid ${iconClass}"></i> ${tag}</span>`;
        }).join('');
        
        card.innerHTML = `
            <div class="release-header">
                <div class="release-meta">
                    <h3 class="release-title">${escapeHTML(release.title)}</h3>
                    <div class="release-date">
                        <i class="fa-regular fa-calendar"></i>
                        <span>${formattedDate}</span>
                    </div>
                </div>
                <div class="release-tags">
                    ${badgesHtml}
                </div>
            </div>
            <div class="release-content text-selectable">
                ${release.content}
            </div>
            <div class="release-actions">
                <a href="${release.link}" target="_blank" class="card-action-btn" title="View official release page">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i> Docs Link
                </a>
                <button class="card-action-btn tweet-btn" onclick="tweetRelease('${release.id}')" title="Tweet this update">
                    <i class="fa-brands fa-x-twitter"></i> Tweet Update
                </button>
            </div>
        `;
        
        container.appendChild(card);
    });
}

// Open Tweet Modal with custom text
function tweetRelease(releaseId) {
    const release = state.releases.find(r => r.id === releaseId);
    if (!release) return;
    
    // Create clean tweet text
    // Strip HTML from content for a clean snippet
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = release.content;
    let textContent = tempDiv.textContent || tempDiv.innerText || "";
    
    // Shorten text content
    if (textContent.length > 130) {
        textContent = textContent.slice(0, 130) + '...';
    }
    
    // Standard template
    const tweetText = `📢 BigQuery Update: "${release.title}"\n\n${textContent}\n\nRead details: ${release.link}\n#BigQuery #GoogleCloud`;
    
    openTweetModal(tweetText, false);
}

// Text selection handlers
function handleTextSelection(e) {
    const selection = window.getSelection();
    const selected = selection.toString().trim();
    
    // Ensure selected text is within a release note content container
    if (selected && isSelectionInContent(selection)) {
        state.selectedText = selected;
        
        // Position the floating button
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        // Set coordinates relative to page viewport scrolling
        elements.floatingTweetBtn.style.left = `${rect.left + window.scrollX + (rect.width / 2) - 80}px`;
        elements.floatingTweetBtn.style.top = `${rect.top + window.scrollY - 40}px`;
        elements.floatingTweetBtn.style.display = 'flex';
    } else {
        // Only hide if selection was clicked elsewhere and not on the button
        if (e && e.target !== elements.floatingTweetBtn && !elements.floatingTweetBtn.contains(e.target)) {
            elements.floatingTweetBtn.style.display = 'none';
            state.selectedText = '';
        }
    }
}

// Verify selection is within the release details context
function isSelectionInContent(selection) {
    let node = selection.anchorNode;
    while (node) {
        if (node.classList && node.classList.contains('release-content')) {
            return true;
        }
        node = node.parentNode;
    }
    return false;
}

// Open Composer Modal
function openTweetModal(initialText, isSelection = false) {
    elements.floatingTweetBtn.style.display = 'none';
    
    let text = initialText;
    if (isSelection) {
        // Construct selection-based tweet text
        text = `📢 BigQuery Snippet:\n\n"${initialText}"\n\n#BigQuery #GoogleCloud`;
    }
    
    elements.tweetTextarea.value = text;
    updateCharCountAndPreview();
    
    elements.tweetModal.style.display = 'flex';
    elements.tweetTextarea.focus();
    
    // Clear selection
    window.getSelection().removeAllRanges();
}

// Close Composer Modal
function closeTweetModal() {
    elements.tweetModal.style.display = 'none';
}

// Dynamically refresh counts and mockup preview
function updateCharCountAndPreview() {
    const text = elements.tweetTextarea.value;
    const len = text.length;
    
    elements.charCount.textContent = len;
    
    // Style adjustments for thresholds
    if (len > 280) {
        elements.charCount.className = 'char-counter error';
        elements.publishTweetBtn.disabled = true;
    } else if (len > 250) {
        elements.charCount.className = 'char-counter warning';
        elements.publishTweetBtn.disabled = false;
    } else {
        elements.charCount.className = 'char-counter';
        elements.publishTweetBtn.disabled = false;
    }
    
    // Update preview box
    elements.tweetPreviewText.textContent = text || 'Compose your tweet above...';
}

// Build Web Intent and Redirect to Twitter/X
function publishTweet() {
    const text = elements.tweetTextarea.value;
    if (text.length > 280) {
        showToast('Tweet exceeds X/Twitter character limit of 280 characters!', 'error');
        return;
    }
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(intentUrl, '_blank', 'width=550,height=420,toolbar=no,menubar=no,scrollbars=yes');
    
    closeTweetModal();
    showToast('Redirected to Twitter/X!', 'success');
}

// Toast helper
function showToast(message, type = 'success') {
    elements.toastMessage.textContent = message;
    
    // Icon styles
    const icon = elements.toast.querySelector('.toast-icon');
    if (type === 'error') {
        icon.className = 'fa-solid fa-triangle-exclamation toast-icon';
        icon.style.color = '#ea4335';
    } else if (type === 'success') {
        icon.className = 'fa-solid fa-circle-check toast-icon';
        icon.style.color = 'var(--accent-green)';
    } else {
        icon.className = 'fa-solid fa-circle-info toast-icon';
        icon.style.color = 'var(--accent-blue)';
    }
    
    elements.toast.classList.add('active');
    setTimeout(() => {
        elements.toast.classList.remove('active');
    }, 4000);
}

// Utilities
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
