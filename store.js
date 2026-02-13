import { JOBS as ALL_JOBS } from './data/jobs.js';

const SAVED_KEY = 'kodnest_saved_jobs';

const PREFS_KEY = 'kodnest_preferences';

class Store {
    constructor() {
        this.jobs = ALL_JOBS;
        this.saved = new Set();
        this.preferences = {
            roleKeywords: [],
            preferredLocations: [],
            preferredMode: [],
            experienceLevel: 'Mid-Level',
            skills: [],
            minMatchScore: 40
        };
        this.statusMap = {};
        this.statusHistory = [];
        this.testResults = new Set();
        this.loadSaved();
        this.loadPreferences();
        this.loadStatus();
        this.loadTestResults();
    }

    loadSaved() {
        try {
            const savedRaw = localStorage.getItem(SAVED_KEY);
            if (savedRaw) {
                const savedArr = JSON.parse(savedRaw);
                this.saved = new Set(savedArr);
            }
        } catch (e) {
            console.error("Failed to load saved jobs", e);
        }
    }

    loadPreferences() {
        try {
            const prefsRaw = localStorage.getItem(PREFS_KEY);
            if (prefsRaw) {
                this.preferences = JSON.parse(prefsRaw);
            }
        } catch (e) {
            console.error("Failed to load preferences", e);
        }
    }

    saveToStorage() {
        try {
            localStorage.setItem(SAVED_KEY, JSON.stringify([...this.saved]));
        } catch (e) {
            console.error("Failed to save jobs", e);
        }
    }

    savePreferences(prefs) {
        this.preferences = prefs;
        try {
            localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
        } catch (e) {
            console.error("Failed to save preferences", e);
        }
    }

    calculateMatchScore(job) {
        let score = 0;
        const p = this.preferences;

        // return 0 if no preferences set to avoid noise, or maybe just calc anyway? 
        // Request says "If preferences not set: Show banner...". 
        // We'll calculate score as 0 or low if prefs are empty, but let's try to calc what we can.

        // 1. Role Keywords (+25 Title, +15 Desc)
        if (p.roleKeywords.length > 0) {
            const titleMatch = p.roleKeywords.some(k => job.title.toLowerCase().includes(k.toLowerCase()));
            if (titleMatch) score += 25;

            const descMatch = p.roleKeywords.some(k => job.description.toLowerCase().includes(k.toLowerCase()));
            if (descMatch) score += 15;
        }

        // 2. Location (+15)
        // job.location might be "Bangalore". p.preferredLocations might be ["Bangalore", "Mumbai"]
        if (p.preferredLocations.length > 0) {
            if (p.preferredLocations.includes(job.location)) score += 15;
        }

        // 3. Mode (+10)
        // job.mode is "Remote". p.preferredMode matches.
        if (p.preferredMode.length > 0) {
            if (p.preferredMode.includes(job.mode)) score += 10;
        }

        // 4. Experience (+10)
        // Exact match for now
        if (p.experienceLevel === job.experience) score += 10;

        // 5. Skills Overlap (+15 if any match)
        if (p.skills.length > 0) {
            const hasSkill = job.skills.some(s => p.skills.some(ps => ps.toLowerCase() === s.toLowerCase()));
            if (hasSkill) score += 15;
        }

        // 6. Freshness (+5 if <= 2 days)
        if (job.postedDaysAgo <= 2) score += 5;

        // 7. Source (+5 if LinkedIn)
        if (job.source === 'LinkedIn') score += 5;

        return Math.min(100, score);
    }

    getJobs(filters = {}) {
        let filtered = this.jobs.map(job => {
            return { ...job, matchScore: this.calculateMatchScore(job) };
        });

        if (filters.search) {
            const term = filters.search.toLowerCase();
            filtered = filtered.filter(job =>
                job.title.toLowerCase().includes(term) ||
                job.company.toLowerCase().includes(term)
            );
        }

        if (filters.location && filters.location !== 'All') {
            filtered = filtered.filter(job => job.location === filters.location);
        }

        if (filters.mode && filters.mode !== 'All') {
            filtered = filtered.filter(job => job.mode === filters.mode);
        }

        if (filters.experience && filters.experience !== 'All') {
            filtered = filtered.filter(job => job.experience === filters.experience);
        }

        if (filters.source && filters.source !== 'All') {
            filtered = filtered.filter(job => job.source === filters.source);
        }

        if (filters.status && filters.status !== 'All') {
            filtered = filtered.filter(job => this.getStatus(job.id) === filters.status);
        }

        // "Show only matches" logic
        if (filters.showMatchesOnly) {
            filtered = filtered.filter(job => job.matchScore >= this.preferences.minMatchScore);
        }

        // Sorting
        // Default: Latest (postedDaysAgo ascending)
        // Options: 'Latest', 'Match Score', 'Salary'
        if (filters.sort === 'Match Score') {
            filtered.sort((a, b) => b.matchScore - a.matchScore);
        } else if (filters.sort === 'Salary') {
            // Simple heuristic sort based on string presence of high numbers? 
            // Better to keep it simple or not sort if parsing is too complex. 
            // Let's assume user wants high salary.
            // We can leave strict salary sort out or try simple parsing.
            // Requirement says "simple numeric extract sort if possible".
            // Let's try to extract the first number found.
            const getSal = (s) => {
                const match = s.match(/\d+/);
                return match ? parseInt(match[0], 10) : 0;
            };
            filtered.sort((a, b) => getSal(b.salaryRange) - getSal(a.salaryRange));
        } else {
            // Latest
            filtered.sort((a, b) => a.postedDaysAgo - b.postedDaysAgo);
        }

        return filtered;
    }

    getSavedJobs() {
        return this.jobs
            .filter(job => this.saved.has(job.id))
            .map(job => ({ ...job, matchScore: this.calculateMatchScore(job) }));
    }

    isSaved(id) {
        return this.saved.has(id);
    }

    toggleSave(id) {
        if (this.saved.has(id)) {
            this.saved.delete(id);
        } else {
            this.saved.add(id);
        }
        this.saveToStorage();
        return this.saved.has(id);
    }

    hasPreferences() {
        // Simple check if role or skills are set, otherwise consider empty
        return this.preferences.roleKeywords.length > 0 || this.preferences.skills.length > 0;
    }

    // DIGEST LOGIC

    getDigest(dateString) {
        const key = `jobTrackerDigest_${dateString}`;
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            console.error("Failed to load digest", e);
            return null;
        }
    }

    generateDigest() {
        const today = new Date().toISOString().split('T')[0];

        // 1. Calculate scores for all jobs (if not already done in view context)
        const scoredJobs = this.jobs.map(job => ({
            ...job,
            matchScore: this.calculateMatchScore(job)
        }));

        // 2. Filter > 0 score
        const candidates = scoredJobs.filter(job => job.matchScore > 0);

        // 3. Sort: Score Desc, then Posted Date Asc (Freshness)
        candidates.sort((a, b) => {
            if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
            return a.postedDaysAgo - b.postedDaysAgo;
        });

        // 4. Take top 10
        const digestJobs = candidates.slice(0, 10);

        // 5. Save
        const key = `jobTrackerDigest_${today}`;
        try {
            localStorage.setItem(key, JSON.stringify(digestJobs));
        } catch (e) {
            console.error("Failed to save digest", e);
        }

        return digestJobs;
    }

    // STATUS LOGIC

    loadStatus() {
        try {
            const mapRaw = localStorage.getItem('jobTrackerStatusMap');
            const historyRaw = localStorage.getItem('jobTrackerStatusHistory');
            this.statusMap = mapRaw ? JSON.parse(mapRaw) : {};
            this.statusHistory = historyRaw ? JSON.parse(historyRaw) : [];
        } catch (e) {
            console.error("Failed to load status", e);
            this.statusMap = {};
            this.statusHistory = [];
        }
    }

    saveStatus() {
        try {
            localStorage.setItem('jobTrackerStatusMap', JSON.stringify(this.statusMap));
            localStorage.setItem('jobTrackerStatusHistory', JSON.stringify(this.statusHistory));
        } catch (e) {
            console.error("Failed to save status", e);
        }
    }

    setStatus(id, newStatus) {
        const job = this.jobs.find(j => j.id === id);
        if (!job) return;

        this.statusMap[id] = newStatus;

        // Add to history
        this.statusHistory.unshift({
            jobId: id,
            title: job.title,
            company: job.company,
            status: newStatus,
            date: new Date().toISOString()
        });

        // Keep history manageable (last 50)
        if (this.statusHistory.length > 50) {
            this.statusHistory = this.statusHistory.slice(0, 50);
        }

        this.saveStatus();
    }

    getStatus(id) {
        return this.statusMap[id] || 'Not Applied';
    }

    getRecentUpdates() {
        return this.statusHistory.slice(0, 10); // Return top 10 recent updates
    }

    // TEST CHECKLIST LOGIC

    loadTestResults() {
        try {
            const raw = localStorage.getItem('jobTrackerTestResults');
            this.testResults = raw ? new Set(JSON.parse(raw)) : new Set();
        } catch (e) {
            console.error("Failed to load test results", e);
            this.testResults = new Set();
        }
    }

    saveTestResults() {
        try {
            localStorage.setItem('jobTrackerTestResults', JSON.stringify([...this.testResults]));
        } catch (e) {
            console.error("Failed to save test results", e);
        }
    }

    toggleTestResult(id) {
        if (this.testResults.has(id)) {
            this.testResults.delete(id);
        } else {
            this.testResults.add(id);
        }
        this.saveTestResults();
    }

    isTestPassed(id) {
        return this.testResults.has(id);
    }

    areAllTestsPassed(totalTests = 10) {
        return this.testResults.size === totalTests;
    }

    resetTests() {
        this.testResults = new Set();
        this.saveTestResults();
    }
}

export const store = new Store();
