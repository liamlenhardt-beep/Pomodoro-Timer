/**
 * Storage Module
 * Handles all localStorage persistence for the Pomodoro Timer
 */

const Storage = {
    KEYS: {
        SETTINGS: 'pomodoro_settings',
        STATS: 'pomodoro_stats',
        TASKS: 'pomodoro_tasks',
        ACHIEVEMENTS: 'pomodoro_achievements',
        TIMER_STATE: 'pomodoro_timer_state',
        THEME: 'pomodoro_theme',
        SOUND_SETTINGS: 'pomodoro_sounds',
        SESSION_HISTORY: 'pomodoro_history'
    },

    // Default settings
    defaults: {
        settings: {
            workDuration: 25,
            shortBreakDuration: 5,
            longBreakDuration: 15,
            sessionsBeforeLongBreak: 4,
            dailyGoal: 4,
            tickingSound: false,
            volume: 0.5
        },
        stats: {
            totalPomodoros: 0,
            totalFocusMinutes: 0,
            totalBreakMinutes: 0,
            currentStreak: 0,
            longestStreak: 0,
            lastSessionDate: null,
            xp: 0,
            level: 1,
            weeklyData: {},
            monthlyData: {}
        },
        tasks: [],
        achievements: {},
        timerState: {
            timeLeft: 25 * 60,
            totalTime: 25 * 60,
            currentMode: 'work',
            sessionsCompleted: 0,
            isRunning: false,
            currentTaskId: null
        },
        theme: 'default',
        soundSettings: {
            rain: 0,
            cafe: 0,
            forest: 0,
            whitenoise: 0,
            lofi: 0,
            fire: 0
        }
    },

    /**
     * Get data from localStorage
     */
    get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Storage get error:', e);
            return null;
        }
    },

    /**
     * Set data in localStorage
     */
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Storage set error:', e);
            return false;
        }
    },

    /**
     * Remove data from localStorage
     */
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Storage remove error:', e);
            return false;
        }
    },

    /**
     * Get settings with defaults
     */
    getSettings() {
        const saved = this.get(this.KEYS.SETTINGS);
        return { ...this.defaults.settings, ...saved };
    },

    /**
     * Save settings
     */
    saveSettings(settings) {
        const current = this.getSettings();
        return this.set(this.KEYS.SETTINGS, { ...current, ...settings });
    },

    /**
     * Get stats with defaults
     */
    getStats() {
        const saved = this.get(this.KEYS.STATS);
        return { ...this.defaults.stats, ...saved };
    },

    /**
     * Save stats
     */
    saveStats(stats) {
        const current = this.getStats();
        return this.set(this.KEYS.STATS, { ...current, ...stats });
    },

    /**
     * Get tasks
     */
    getTasks() {
        return this.get(this.KEYS.TASKS) || [];
    },

    /**
     * Save tasks
     */
    saveTasks(tasks) {
        return this.set(this.KEYS.TASKS, tasks);
    },

    /**
     * Get achievements
     */
    getAchievements() {
        return this.get(this.KEYS.ACHIEVEMENTS) || {};
    },

    /**
     * Save achievements
     */
    saveAchievements(achievements) {
        return this.set(this.KEYS.ACHIEVEMENTS, achievements);
    },

    /**
     * Get timer state
     */
    getTimerState() {
        const saved = this.get(this.KEYS.TIMER_STATE);
        return { ...this.defaults.timerState, ...saved };
    },

    /**
     * Save timer state
     */
    saveTimerState(state) {
        const current = this.getTimerState();
        return this.set(this.KEYS.TIMER_STATE, { ...current, ...state });
    },

    /**
     * Get theme
     */
    getTheme() {
        return this.get(this.KEYS.THEME) || 'default';
    },

    /**
     * Save theme
     */
    saveTheme(theme) {
        return this.set(this.KEYS.THEME, theme);
    },

    /**
     * Get sound settings
     */
    getSoundSettings() {
        const saved = this.get(this.KEYS.SOUND_SETTINGS);
        return { ...this.defaults.soundSettings, ...saved };
    },

    /**
     * Save sound settings
     */
    saveSoundSettings(settings) {
        return this.set(this.KEYS.SOUND_SETTINGS, settings);
    },

    /**
     * Add session to history
     */
    addSessionToHistory(session) {
        const history = this.get(this.KEYS.SESSION_HISTORY) || [];
        history.push({
            ...session,
            timestamp: Date.now()
        });
        
        // Keep only last 1000 sessions
        if (history.length > 1000) {
            history.shift();
        }
        
        return this.set(this.KEYS.SESSION_HISTORY, history);
    },

    /**
     * Get session history
     */
    getSessionHistory() {
        return this.get(this.KEYS.SESSION_HISTORY) || [];
    },

    /**
     * Get today's date string
     */
    getTodayKey() {
        return new Date().toISOString().split('T')[0];
    },

    /**
     * Update daily stats
     */
    updateDailyStats(type, minutes) {
        const stats = this.getStats();
        const today = this.getTodayKey();
        
        if (!stats.weeklyData) stats.weeklyData = {};
        if (!stats.weeklyData[today]) {
            stats.weeklyData[today] = { pomodoros: 0, focusMinutes: 0 };
        }
        
        if (type === 'work') {
            stats.weeklyData[today].pomodoros++;
            stats.weeklyData[today].focusMinutes += minutes;
        }
        
        // Clean up old data (keep last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        Object.keys(stats.weeklyData).forEach(date => {
            if (new Date(date) < thirtyDaysAgo) {
                delete stats.weeklyData[date];
            }
        });
        
        return this.saveStats(stats);
    },

    /**
     * Check and update streak
     */
    updateStreak() {
        const stats = this.getStats();
        const today = this.getTodayKey();
        const lastDate = stats.lastSessionDate;
        
        if (!lastDate) {
            stats.currentStreak = 1;
        } else {
            const last = new Date(lastDate);
            const now = new Date(today);
            const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
            
            if (diffDays === 0) {
                // Same day, streak continues
            } else if (diffDays === 1) {
                // Next day, increment streak
                stats.currentStreak++;
            } else {
                // Streak broken
                stats.currentStreak = 1;
            }
        }
        
        stats.lastSessionDate = today;
        stats.longestStreak = Math.max(stats.longestStreak, stats.currentStreak);
        
        return this.saveStats(stats);
    },

    /**
     * Export all data
     */
    exportData() {
        return {
            settings: this.getSettings(),
            stats: this.getStats(),
            tasks: this.getTasks(),
            achievements: this.getAchievements(),
            theme: this.getTheme(),
            soundSettings: this.getSoundSettings(),
            history: this.getSessionHistory(),
            exportDate: new Date().toISOString()
        };
    },

    /**
     * Import data
     */
    importData(data) {
        try {
            if (data.settings) this.set(this.KEYS.SETTINGS, data.settings);
            if (data.stats) this.set(this.KEYS.STATS, data.stats);
            if (data.tasks) this.set(this.KEYS.TASKS, data.tasks);
            if (data.achievements) this.set(this.KEYS.ACHIEVEMENTS, data.achievements);
            if (data.theme) this.set(this.KEYS.THEME, data.theme);
            if (data.soundSettings) this.set(this.KEYS.SOUND_SETTINGS, data.soundSettings);
            if (data.history) this.set(this.KEYS.SESSION_HISTORY, data.history);
            return true;
        } catch (e) {
            console.error('Import error:', e);
            return false;
        }
    },

    /**
     * Clear all data
     */
    clearAll() {
        Object.values(this.KEYS).forEach(key => {
            this.remove(key);
        });
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Storage;
}
