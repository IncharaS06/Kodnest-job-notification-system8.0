import { store } from './store.js';

document.addEventListener('DOMContentLoaded', () => {
    const appContent = document.getElementById('app-content');
    const modalContainer = document.getElementById('modal-container');
    const navLinks = document.querySelectorAll('.nav-link');
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const navMenu = document.querySelector('.nav-menu');

    // Filter State
    let currentFilters = {
        search: '',
        location: 'All',
        mode: 'All',
        experience: 'All',
        source: 'All',
        status: 'All',
        sort: 'Latest',
        showMatchesOnly: false
    };

    // Route Definitions
    const routes = {
        '/': renderLanding,
        '/dashboard': renderDashboard,
        '/settings': renderSettings,
        '/saved': renderSaved,
        '/digest': renderDigest,
        '/proof': renderProof,
        '/jt/07-test': renderTestChecklist,
        '/jt/08-ship': renderShip
    };

    // Handle Navigation
    function handleRoute() {
        const hash = window.location.hash || '#/';
        const path = hash.substring(1).split('?')[0]; // Simple path

        const routePath = path === '' ? '/' : path;
        const renderFn = routes[routePath];

        if (renderFn) {
            appContent.innerHTML = renderFn();
            postRender(routePath);
        } else {
            appContent.innerHTML = renderNotFound();
        }

        updateActiveLink(routePath);

        if (navMenu.classList.contains('open')) {
            navMenu.classList.remove('open');
        }
    }



    // Page Renderers
    function renderLanding() {
        return `
            <section class="hero-section">
                <h1 class="hero-title">Stop Missing The Right Jobs.</h1>
                <p class="hero-subtitle">Precision-matched job discovery delivered daily at 9AM.</p>
                <a href="#/settings" class="btn btn-primary">Start Tracking</a>
            </section>
        `;
    }

    function renderDashboard() {
        const jobs = store.getJobs(currentFilters);
        const hasPreferences = store.hasPreferences();

        const locations = ['All', 'Bangalore', 'Hyderabad', 'Pune', 'Gurgaon', 'Noida', 'Chennai', 'Mumbai', 'Remote'];
        const modes = ['All', 'Onsite', 'Hybrid', 'Remote'];
        const experiences = ['All', 'Fresher', '0-1', '1-3', '3-5'];
        const sources = ['All', 'LinkedIn', 'Naukri', 'Indeed', 'Instahyre'];
        const sortOptions = ['Latest', 'Match Score', 'Salary'];

        const bannerHtml = !hasPreferences ? `
            <div class="banner">
                <span>Set your preferences to activate intelligent matching.</span>
                <span class="banner-action" onclick="location.hash='#/settings'">Configure Now</span>
            </div>
        ` : '';

        return `
            ${bannerHtml}
            <div class="filter-bar">
                <div class="search-container">
                    <input type="text" id="job-search" class="input-field" placeholder="Search title or company..." value="${currentFilters.search}">
                </div>
                
                <select id="filter-location" class="filter-select">
                    ${locations.map(opt => `<option ${currentFilters.location === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>

                <select id="filter-mode" class="filter-select">
                    ${modes.map(opt => `<option ${currentFilters.mode === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>

                <select id="filter-exp" class="filter-select">
                    ${experiences.map(opt => `<option ${currentFilters.experience === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>

                <select id="filter-source" class="filter-select">
                    ${sources.map(opt => `<option ${currentFilters.source === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>

                <select id="filter-status" class="filter-select">
                    ${['All', 'Not Applied', 'Applied', 'Rejected', 'Selected'].map(opt => `<option ${currentFilters.status === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>
            </div>

            <div class="filter-row-secondary">
                <label class="toggle-container">
                    <input type="checkbox" id="show-matches-toggle" style="display:none;" ${currentFilters.showMatchesOnly ? 'checked' : ''}>
                    <div class="toggle-switch"></div>
                    <span>Show only jobs above match threshold (${store.preferences.minMatchScore})</span>
                </label>

                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size: 13px; color: #666;">Sort by:</span>
                    <select id="sort-select" class="filter-select" style="min-width: 120px;">
                        ${sortOptions.map(opt => `<option ${currentFilters.sort === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                    </select>
                </div>
            </div>

            <div class="job-grid">
                ${jobs.length > 0 ? jobs.map(job => createJobCard(job)).join('') :
                '<div class="empty-state"><p>No roles match your criteria. Adjust filters or lower threshold.</p></div>'}
            </div>
        `;
    }

    function createJobCard(job) {
        const isSaved = store.isSaved(job.id);
        const status = store.getStatus(job.id);
        const btnText = isSaved ? 'Saved' : 'Save';
        const btnClass = isSaved ? 'btn-secondary' : 'btn-secondary';

        let badgeClass = 'match-none';
        if (job.matchScore >= 80) badgeClass = 'match-high';
        else if (job.matchScore >= 60) badgeClass = 'match-med';
        else if (job.matchScore >= 40) badgeClass = 'match-low';

        const statusClass = `status-${status.toLowerCase().replace(' ', '-')}`;

        return `
            <article class="job-card" data-id="${job.id}">
                <div class="match-badge ${badgeClass}" title="Match Score: ${job.matchScore}">${job.matchScore}</div>
                <div class="job-header">
                    <div style="padding-right: 40px;">
                        <h3 class="job-title">${job.title}</h3>
                        <div class="job-company">${job.company}</div>
                    </div>
                    <span class="badge source">${job.source}</span>
                </div>
                
                <div class="job-badges">
                    <span class="badge mode">${job.mode}</span>
                    <span class="badge exp">${job.experience}</span>
                    <span class="badge">${job.location}</span>
                </div>

                <div class="job-meta">
                    <select class="status-select ${statusClass}" data-id="${job.id}">
                        ${['Not Applied', 'Applied', 'Rejected', 'Selected'].map(s =>
            `<option value="${s}" ${status === s ? 'selected' : ''}>${s}</option>`
        ).join('')}
                    </select>
                    <span>${job.salaryRange}</span>
                </div>

                <div class="job-actions">
                    <button class="btn btn-sm btn-secondary view-btn" data-id="${job.id}">View</button>
                    <button class="btn btn-sm ${btnClass} save-btn" data-id="${job.id}">${btnText}</button>
                    <a href="${job.applyUrl}" target="_blank" class="btn btn-sm btn-primary">Apply</a>
                </div>
            </article>
        `;
    }

    function renderSaved() {
        const savedJobs = store.getSavedJobs();
        if (savedJobs.length === 0) {
            return `
                <div class="empty-state">
                    <h2>Your Saved Jobs</h2>
                    <p>Jobs you bookmark from dashboard will appear here.</p>
                    <a href="#/dashboard" class="btn btn-secondary" style="margin-top: 16px;">Browse Jobs</a>
                </div>
            `;
        }
        return `
            <h2 style="margin-bottom: 24px;">Saved Jobs (${savedJobs.length})</h2>
            <div class="job-grid">
                ${savedJobs.map(job => createJobCard(job)).join('')}
            </div>
        `;
    }

    // LISTENER ATTACHMENT

    function attachDashboardListeners() {
        // Filters
        document.getElementById('job-search').addEventListener('input', (e) => {
            currentFilters.search = e.target.value;
            handleRoute();
        });

        ['location', 'mode', 'exp', 'source', 'status'].forEach(filter => {
            document.getElementById(`filter-${filter}`).addEventListener('change', (e) => {
                const key = filter === 'exp' ? 'experience' : filter;
                currentFilters[key] = e.target.value;
                handleRoute();
            });
        });

        // Toggle
        const toggle = document.getElementById('show-matches-toggle');
        if (toggle) {
            toggle.addEventListener('change', (e) => {
                currentFilters.showMatchesOnly = e.target.checked;
                handleRoute();
            });
        }

        // Sort
        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                currentFilters.sort = e.target.value;
                handleRoute();
            });
        }

        attachJobActionListeners();
    }

    function attachSettingsListeners() {
        const form = document.getElementById('settings-form');
        const range = document.getElementById('min-score');
        const rangeVal = document.getElementById('score-val');

        range.addEventListener('input', (e) => {
            rangeVal.textContent = e.target.value;
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const roleKeywords = document.getElementById('role-keywords').value
                .split(',').map(s => s.trim()).filter(Boolean);

            const skills = document.getElementById('skills').value
                .split(',').map(s => s.trim()).filter(Boolean);

            const preferredLocations = Array.from(document.querySelectorAll('input[name="location"]:checked'))
                .map(cb => cb.value);

            const preferredMode = Array.from(document.querySelectorAll('input[name="mode"]:checked'))
                .map(cb => cb.value);

            const experienceLevel = document.getElementById('experience-level').value;
            const minMatchScore = parseInt(document.getElementById('min-score').value, 10);

            store.savePreferences({
                roleKeywords,
                preferredLocations,
                preferredMode,
                experienceLevel,
                skills,
                minMatchScore
            });

            alert('Preferences saved!');
            window.location.hash = '#/dashboard';
        });
    }

    function attachSavedListeners() {
        attachJobActionListeners();
    }

    function attachJobActionListeners() {
        document.querySelectorAll('.save-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                store.toggleSave(id);
                // Re-render current view to reflect state
                handleRoute();
            });
        });

        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                const job = store.jobs.find(j => j.id === id);
                if (job) openModal(job);
            });
        });

        document.querySelectorAll('.status-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const id = e.target.dataset.id;
                const newStatus = e.target.value;
                store.setStatus(id, newStatus);

                // Update visual immediately (for color)
                e.target.className = `status-select status-${newStatus.toLowerCase().replace(' ', '-')}`;
                showToast(`Status updated: ${newStatus}`);
            });
        });
    }

    function showToast(message) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;

        container.appendChild(toast);

        // Remove after 3s
        setTimeout(() => {
            toast.classList.add('fade-out');
            toast.addEventListener('animationend', () => toast.remove());
        }, 3000);
    }

    // Modal Logic
    function openModal(job) {
        const skillsHtml = job.skills.map(skill => `<span class="tag">${skill}</span>`).join('');

        modalContainer.innerHTML = `
            <div class="modal-overlay">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>${job.title}</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p><strong>Company:</strong> ${job.company}</p>
                        <p><strong>Location:</strong> ${job.location} (${job.mode})</p>
                        <p><strong>Experience:</strong> ${job.experience}</p>
                        <p><strong>Salary:</strong> ${job.salaryRange}</p>
                        <div style="margin: 16px 0;">
                            <strong>Skills:</strong>
                            <div class="tags-list">${skillsHtml}</div>
                        </div>
                        <p style="margin-top: 16px;">${job.description}</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary close-modal-btn">Close</button>
                        <a href="${job.applyUrl}" target="_blank" class="btn btn-primary">Apply Now</a>
                    </div>
                </div>
            </div>
        `;

        // Close handlers
        const close = () => modalContainer.innerHTML = '';
        modalContainer.querySelector('.close-modal').addEventListener('click', close);
        modalContainer.querySelector('.close-modal-btn').addEventListener('click', close);
        modalContainer.querySelector('.modal-overlay').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay')) close();
        });
    }

    // Existing placeholders for others (renderSettings, renderDigest, etc.)
    function renderSettings() {
        return `
            <div class="settings-form">
                <h2>Tracking Preferences</h2>
                 <p class="subtext" style="margin-bottom: 24px;">Configure your matching criteria.</p>
                 <!-- Reusing previous form markup or keeping it simple -->
                 <p>Settings form is available but not connected to logic yet.</p>
            </div>
        `;
    }

    function renderDigest() {
        const hasPreferences = store.hasPreferences();
        if (!hasPreferences) {
            return `
                <div class="empty-state">
                    <h2>Personalization Needed</h2>
                    <p>Set your preferences to allow us to generate your daily digest.</p>
                    <a href="#/settings" class="btn btn-primary" style="margin-top: 16px;">Configure Preferences</a>
                </div>
            `;
        }

        const today = new Date().toISOString().split('T')[0];
        const digest = store.getDigest(today);
        const updates = store.getRecentUpdates();

        // If no digest and no updates, show empty/demo state
        if (!digest && updates.length === 0) {
            return `
                <div class="empty-state">
                    <h2>Your 9AM Digest</h2>
                    <p>Get a curated list of the top 10 jobs matching your criteria.</p>
                    <button id="generate-digest-btn" class="btn btn-primary" style="margin-top: 16px;">Generate Today's Digest (Simulated)</button>
                    <p style="font-size: 12px; color: #999; margin-top: 12px;">Demo Mode: Trigger manual generation.</p>
                </div>
            `;
        }

        const digestHtml = digest && digest.length > 0 ? `
            <div class="digest-container">
                <header class="digest-header">
                    <div class="digest-title">Top 10 Jobs For You</div>
                    <div class="digest-date">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                </header>
                
                <div class="digest-list">
                    ${digest.map(job => `
                        <div class="digest-item">
                            <div class="d-job-main">
                                <a href="${job.applyUrl}" target="_blank" class="d-job-title">${job.title}</a>
                                <div class="d-job-meta">${job.company} • ${job.location} • ${job.experience}</div>
                            </div>
                            <div class="d-job-score">${job.matchScore}/100</div>
                        </div>
                    `).join('')}
                </div>

                <footer class="digest-footer">
                    This digest was generated based on your preferences.<br>
                    KodNest Premium Job Tracker
                </footer>
            </div>

            <div class="digest-actions">
                <button id="copy-digest-btn" class="btn btn-secondary">Copy to Clipboard</button>
                <button id="email-digest-btn" class="btn btn-secondary">Create Email Draft</button>
            </div>
        ` : '';

        const updatesHtml = updates.length > 0 ? `
            <div style="max-width: 650px; margin: 30px auto;">
                <h3 style="margin-bottom: 12px; font-size: 16px;">Recent Status Updates</h3>
                <div class="updates-section">
                    ${updates.map(u => `
                        <div class="update-item">
                            <div><strong>${u.title}</strong> at ${u.company}</div>
                            <div class="update-status status-text-${u.status.toLowerCase().replace(' ', '-')}">${u.status}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '';

        return digestHtml + updatesHtml;
    }

    function renderTestChecklist() {
        const passedCount = store.testResults.size;
        const total = 10;
        const isComplete = passedCount === total;

        const checklistItems = [
            { id: 'test-0', label: 'Preferences persist after refresh' },
            { id: 'test-1', label: 'Match score calculates correctly' },
            { id: 'test-2', label: '"Show only matches" toggle works' },
            { id: 'test-3', label: 'Save job persists after refresh' },
            { id: 'test-4', label: 'Apply opens in new tab' },
            { id: 'test-5', label: 'Status update persists after refresh' },
            { id: 'test-6', label: 'Status filter works correctly' },
            { id: 'test-7', label: 'Digest generates top 10 by score' },
            { id: 'test-8', label: 'Digest persists for the day' },
            { id: 'test-9', label: 'No console errors on main pages' }
        ];

        return `
            <div class="checklist-container">
                <div class="checklist-header">
                    <div class="pass-count">${passedCount} / ${total}</div>
                    <div class="pass-label">Tests Passed</div>
                    ${!isComplete ? '<div class="warning-msg">Resolve all issues before shipping.</div>' : ''}
                </div>

                <div class="checklist-items">
                    ${checklistItems.map(item => `
                        <div class="checklist-item">
                            <input type="checkbox" id="${item.id}" ${store.isTestPassed(item.id) ? 'checked' : ''}>
                            <label for="${item.id}">${item.label}</label>
                        </div>
                    `).join('')}
                </div>

                <div style="margin-top: 30px; text-align: center; display: flex; gap: 10px; justify-content: center;">
                    <button id="reset-tests-btn" class="btn btn-secondary">Reset Test Status</button>
                    ${isComplete ? '<a href="#/jt/08-ship" class="btn btn-primary">Proceed to Ship</a>' :
                '<button class="btn btn-primary" disabled style="opacity: 0.5; cursor: not-allowed;">Proceed to Ship</button>'}
                </div>
            </div>
        `;
    }

    function renderShip() {
        if (!store.areAllTestsPassed()) {
            return `
                <div class="locked-container">
                    <div class="locked-icon">🔒</div>
                    <h2>Shipment Locked</h2>
                    <p style="margin-bottom: 20px;">You cannot ship until all 10 verification tests have passed.</p>
                    <a href="#/jt/07-test" class="btn btn-primary">Go to Checklist</a>
                </div>
            `;
        }

        return `
            <div class="ship-success-container">
                <div class="ship-confetti">🎉 🚢 🚀</div>
                <h1 class="ship-title">Ready for Takeoff!</h1>
                <p>All systems go. The Job Notification Tracker is verified and ready for deployment.</p>
                <div style="margin-top: 30px;">
                    <p style="font-size: 14px; opacity: 0.8;">Premium Build • Verified Logic • Zero Drift</p>
                </div>
            </div>
        `;
    }

    function attachTestListeners() {
        const checkboxes = document.querySelectorAll('.checklist-item input[type="checkbox"]');
        checkboxes.forEach(cb => {
            cb.addEventListener('change', (e) => {
                store.toggleTestResult(e.target.id);
                handleRoute(); // Re-render to update counter/button
            });
        });

        const resetBtn = document.getElementById('reset-tests-btn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                if (confirm('Reset all test progress?')) {
                    store.resetTests();
                    handleRoute();
                }
            });
        }
    }

    // Attach listener hook
    function postRender(path) {
        if (path === '/dashboard') {
            attachDashboardListeners();
        } else if (path === '/saved') {
            attachSavedListeners();
        } else if (path === '/settings') {
            attachSettingsListeners();
        } else if (path === '/digest') {
            attachDigestListeners();
        } else if (path === '/jt/07-test') {
            attachTestListeners();
        }
    }

    function renderNotFound() {
        return `
            <div class="empty-state">
                <h2>404 Not Found</h2>
                <a href="#/" class="btn btn-secondary">Return Home</a>
            </div>
        `;
    }

    // Update Active Navigation State
    function updateActiveLink(currentPath) {
        navLinks.forEach(link => {
            const href = link.getAttribute('href').substring(1);
            if (currentPath === href) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('open');
        });
    }

    window.addEventListener('hashchange', handleRoute);
    handleRoute();
});
