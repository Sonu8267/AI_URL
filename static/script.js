/**
 * URL Shortener - Frontend JavaScript
 * Handles all client-side functionality and API interactions
 */

// ============================================
// Constants and DOM Elements
// ============================================

const API_BASE_URL = '';
const DEBOUNCE_DELAY = 300;

// DOM Elements
const urlInput = document.getElementById('urlInput');
const shortenBtn = document.getElementById('shortenBtn');
const resultCard = document.getElementById('resultCard');
const closeResultBtn = document.getElementById('closeResultBtn');
const copyBtn = document.getElementById('copyBtn');
const shareBtn = document.getElementById('shareBtn');
const shortenMoreBtn = document.getElementById('shortenMoreBtn');
const searchInput = document.getElementById('searchInput');
const urlsContainer = document.getElementById('urlsContainer');
const emptyState = document.getElementById('emptyState');
const loadingState = document.getElementById('loadingState');
const inputError = document.getElementById('inputError');
const toastContainer = document.getElementById('toastContainer');
const originalUrlDisplay = document.getElementById('originalUrlDisplay');
const shortUrlDisplay = document.getElementById('shortUrlDisplay');

let debounceTimer;
let currentShortCode = '';

// ============================================
// Initialization
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    loadAllUrls();
    setupNavigation();
});

function initializeEventListeners() {
    shortenBtn.addEventListener('click', handleShortenUrl);
    urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleShortenUrl();
    });
    closeResultBtn.addEventListener('click', closeResultCard);
    copyBtn.addEventListener('click', copyToClipboard);
    shareBtn.addEventListener('click', shareUrl);
    shortenMoreBtn.addEventListener('click', () => {
        closeResultCard();
        urlInput.focus();
    });
    searchInput.addEventListener('input', handleSearch);
}

// ============================================
// URL Shortening
// ============================================

async function handleShortenUrl() {
    const url = urlInput.value.trim();
    
    // Clear previous errors
    clearError();
    
    if (!url) {
        showError('Please enter a URL');
        return;
    }
    
    // Show loading state
    setShortenButtonLoading(true);
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/shorten`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ original_url: url })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            showError(data.message || 'Failed to shorten URL');
            return;
        }
        
        // Show success
        currentShortCode = data.short_code;
        displayResult(data.original_url, data.short_url);
        showToast(data.message, 'success');
        urlInput.value = '';
        
        // Reload URLs list
        await loadAllUrls();
        
    } catch (error) {
        console.error('Error:', error);
        showError('An error occurred. Please try again.');
    } finally {
        setShortenButtonLoading(false);
    }
}

// ============================================
// Result Display
// ============================================

function displayResult(originalUrl, shortUrl) {
    originalUrlDisplay.textContent = originalUrl;
    shortUrlDisplay.textContent = shortUrl;
    resultCard.classList.remove('hidden');
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeResultCard() {
    resultCard.classList.add('hidden');
}

// ============================================
// Copy to Clipboard
// ============================================

async function copyToClipboard() {
    const shortUrl = shortUrlDisplay.textContent;
    
    try {
        await navigator.clipboard.writeText(shortUrl);
        showToast('Short URL copied to clipboard!', 'success');
        
        // Visual feedback
        const originalText = copyBtn.querySelector('.copy-text').textContent;
        copyBtn.querySelector('.copy-text').textContent = 'Copied!';
        copyBtn.classList.add('copied');
        
        setTimeout(() => {
            copyBtn.querySelector('.copy-text').textContent = originalText;
            copyBtn.classList.remove('copied');
        }, 2000);
        
    } catch (error) {
        console.error('Copy failed:', error);
        showToast('Failed to copy URL', 'error');
    }
}

// ============================================
// Share URL
// ============================================

function shareUrl() {
    const shortUrl = shortUrlDisplay.textContent;
    const originalUrl = originalUrlDisplay.textContent;
    
    if (navigator.share) {
        navigator.share({
            title: 'Check out this shortened URL',
            text: `I shortened this URL for you: ${originalUrl}`,
            url: shortUrl
        }).catch(err => console.log('Share failed:', err));
    } else {
        // Fallback: Copy to clipboard
        copyToClipboard();
    }
}

// ============================================
// Load and Display URLs
// ============================================

async function loadAllUrls() {
    try {
        showLoading(true);
        
        const response = await fetch(`${API_BASE_URL}/api/urls`);
        const data = await response.json();
        
        if (data.success && data.urls.length > 0) {
            displayUrls(data.urls);
            emptyState.classList.add('hidden');
        } else {
            showEmptyState();
        }
        
    } catch (error) {
        console.error('Error loading URLs:', error);
        showToast('Failed to load URLs', 'error');
    } finally {
        showLoading(false);
    }
}

function displayUrls(urls) {
    urlsContainer.innerHTML = '';
    
    urls.forEach(url => {
        const card = createUrlCard(url);
        urlsContainer.appendChild(card);
    });
    
    emptyState.classList.add('hidden');
    urlsContainer.classList.remove('hidden');
}

function createUrlCard(url) {
    const card = document.createElement('div');
    card.className = 'url-card';
    
    const shortUrl = `${window.location.origin}/s/${url.short_code}`;
    const createdDate = new Date(url.created_at).toLocaleDateString();
    const createdTime = new Date(url.created_at).toLocaleTimeString();
    
    const truncatedOriginal = url.original_url.length > 80 
        ? url.original_url.substring(0, 80) + '...' 
        : url.original_url;
    
    card.innerHTML = `
        <div class="url-card-info">
            <div>
                <div class="url-card-label">Short Code</div>
                <div class="url-card-code">${url.short_code}</div>
            </div>
            <div>
                <div class="url-card-label">Original URL</div>
                <div class="url-card-original" title="${url.original_url}">${truncatedOriginal}</div>
            </div>
            <div class="url-card-meta">
                <div class="meta-item">
                    <span>📅</span>
                    <span>${createdDate}</span>
                </div>
                <div class="meta-item">
                    <span>🕐</span>
                    <span>${createdTime}</span>
                </div>
                <div class="meta-item">
                    <span>👁️</span>
                    <span>${url.click_count} clicks</span>
                </div>
            </div>
        </div>
        <div class="url-card-actions">
            <button class="action-icon-btn copy-url-btn" title="Copy short URL" data-short-url="${shortUrl}">
                📋
            </button>
            <button class="action-icon-btn open-btn" title="Open URL" data-short-code="${url.short_code}">
                🔗
            </button>
            <button class="action-icon-btn stats-btn" title="View statistics" data-short-code="${url.short_code}">
                📊
            </button>
            <button class="action-icon-btn delete-btn" title="Delete URL" data-short-code="${url.short_code}">
                🗑️
            </button>
        </div>
    `;
    
    // Event listeners
    card.querySelector('.copy-url-btn').addEventListener('click', (e) => {
        const shortUrl = e.target.dataset.shortUrl;
        navigator.clipboard.writeText(shortUrl)
            .then(() => showToast('Short URL copied!', 'success'))
            .catch(() => showToast('Copy failed', 'error'));
    });
    
    card.querySelector('.open-btn').addEventListener('click', (e) => {
        const shortCode = e.target.dataset.shortCode;
        window.open(`${window.location.origin}/s/${shortCode}`, '_blank');
    });
    
    card.querySelector('.stats-btn').addEventListener('click', (e) => {
        const shortCode = e.target.dataset.shortCode;
        showStats(shortCode);
    });
    
    card.querySelector('.delete-btn').addEventListener('click', (e) => {
        const shortCode = e.target.dataset.shortCode;
        handleDeleteUrl(shortCode);
    });
    
    return card;
}

// ============================================
// Search URLs
// ============================================

function handleSearch() {
    clearTimeout(debounceTimer);
    
    debounceTimer = setTimeout(async () => {
        const query = searchInput.value.trim();
        
        if (!query) {
            loadAllUrls();
            return;
        }
        
        try {
            showLoading(true);
            
            const response = await fetch(`${API_BASE_URL}/api/urls?search=${encodeURIComponent(query)}`);
            const data = await response.json();
            
            if (data.urls.length > 0) {
                displayUrls(data.urls);
            } else {
                showEmptyState('No URLs found matching your search.');
            }
            
        } catch (error) {
            console.error('Search error:', error);
            showToast('Search failed', 'error');
        } finally {
            showLoading(false);
        }
    }, DEBOUNCE_DELAY);
}

// ============================================
// Delete URL
// ============================================

async function handleDeleteUrl(shortCode) {
    if (!confirm('Are you sure you want to delete this URL?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/delete/${shortCode}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('URL deleted successfully', 'success');
            await loadAllUrls();
        } else {
            showToast(data.message || 'Failed to delete URL', 'error');
        }
        
    } catch (error) {
        console.error('Delete error:', error);
        showToast('Error deleting URL', 'error');
    }
}

// ============================================
// Statistics
// ============================================

function showStats(shortCode) {
    const shortUrl = `${window.location.origin}/s/${shortCode}`;
    showToast(`Statistics for ${shortCode}: Visit ${shortUrl} to see details`, 'info');
}

// ============================================
// UI Helpers
// ============================================

function showError(message) {
    inputError.textContent = message;
    inputError.classList.remove('hidden');
}

function clearError() {
    inputError.textContent = '';
    inputError.classList.add('hidden');
}

function setShortenButtonLoading(isLoading) {
    if (isLoading) {
        shortenBtn.disabled = true;
        shortenBtn.querySelector('.btn-text').classList.add('hidden');
        shortenBtn.querySelector('.btn-loader').classList.remove('hidden');
    } else {
        shortenBtn.disabled = false;
        shortenBtn.querySelector('.btn-text').classList.remove('hidden');
        shortenBtn.querySelector('.btn-loader').classList.add('hidden');
    }
}

function showEmptyState(message = 'No shortened URLs yet. Create your first one above!') {
    emptyState.textContent = '';
    emptyState.innerHTML = `
        <div class="empty-icon">📭</div>
        <p>${message}</p>
    `;
    emptyState.classList.remove('hidden');
    urlsContainer.innerHTML = '';
}

function showLoading(show) {
    if (show) {
        loadingState.classList.remove('hidden');
        urlsContainer.innerHTML = '';
    } else {
        loadingState.classList.add('hidden');
    }
}

// ============================================
// Toast Notifications
// ============================================

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.remove();
    }, 4000);
}

// ============================================
// Navigation
// ============================================

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

// ============================================
// Utility Functions
// ============================================

function validateUrl(url) {
    try {
        new URL(url);
        return true;
    } catch (error) {
        return false;
    }
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Handle keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K to focus on search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput.focus();
    }
    
    // Ctrl/Cmd + Shift + N for new URL
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N') {
        e.preventDefault();
        urlInput.focus();
    }
});

// ============================================
// Performance: Lazy Loading
// ============================================

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    });
    
    document.querySelectorAll('.url-card').forEach(card => {
        observer.observe(card);
    });
}
