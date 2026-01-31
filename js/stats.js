/**
 * Stats Module
 * Handles statistics and analytics for the Pomodoro Timer
 */

const Stats = {
    // Current stats
    data: {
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

    // XP per action
    XP_VALUES: {
        COMPLETE_POMODORO: 25,
        COMPLETE_TASK: 50,
        DAILY_GOAL: 100,
        STREAK_BONUS: 10 // per day
    },

    // Level thresholds
    LEVEL_THRESHOLDS: [
        0, 100, 250, 500, 1000, 2000, 3500, 5500, 8000, 11000,
        15000, 20000, 26000, 33000, 41000, 50000, 60000, 72000, 85000, 100000
    ],

    /**
     * Initialize with stored stats
     */
    init(storedStats = {}) {
        this.data = { ...this.data, ...storedStats };
    },

    /**
     * Record a completed pomodoro
     */
    recordPomodoro(durationMinutes, mode = 'work') {
        const today = this.getTodayKey();
        
        if (mode === 'work') {
            this.data.totalPomodoros++;
            this.data.totalFocusMinutes += durationMinutes;
            
            // Update weekly data
            if (!this.data.weeklyData[today]) {
                this.data.weeklyData[today] = { pomodoros: 0, focusMinutes: 0 };
            }
            this.data.weeklyData[today].pomodoros++;
            this.data.weeklyData[today].focusMinutes += durationMinutes;
            
            // Add XP
            this.addXP(this.XP_VALUES.COMPLETE_POMODORO);
            
            // Update streak
            this.updateStreak();
        } else {
            this.data.totalBreakMinutes += durationMinutes;
        }
        
        this.cleanupOldData();
        return this.data;
    },

    /**
     * Add XP
     */
    addXP(amount) {
        this.data.xp += amount;
        
        // Check for level up
        const newLevel = this.calculateLevel(this.data.xp);
        const leveledUp = newLevel > this.data.level;
        this.data.level = newLevel;
        
        return { xp: this.data.xp, level: this.data.level, leveledUp };
    },

    /**
     * Calculate level from XP
     */
    calculateLevel(xp) {
        for (let i = this.LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
            if (xp >= this.LEVEL_THRESHOLDS[i]) {
                return i + 1;
            }
        }
        return 1;
    },

    /**
     * Get XP progress to next level
     */
    getXPProgress() {
        const currentThreshold = this.LEVEL_THRESHOLDS[this.data.level - 1] || 0;
        const nextThreshold = this.LEVEL_THRESHOLDS[this.data.level] || this.LEVEL_THRESHOLDS[this.LEVEL_THRESHOLDS.length - 1];
        
        const progress = this.data.xp - currentThreshold;
        const required = nextThreshold - currentThreshold;
        
        return {
            current: progress,
            required: required,
            percentage: Math.min(100, Math.round((progress / required) * 100))
        };
    },

    /**
     * Update streak
     */
    updateStreak() {
        const today = this.getTodayKey();
        const lastDate = this.data.lastSessionDate;
        
        if (!lastDate) {
            this.data.currentStreak = 1;
        } else if (lastDate !== today) {
            const last = new Date(lastDate);
            const now = new Date(today);
            const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
            
            if (diffDays === 1) {
                this.data.currentStreak++;
                // Streak bonus XP
                this.addXP(this.XP_VALUES.STREAK_BONUS * this.data.currentStreak);
            } else if (diffDays > 1) {
                this.data.currentStreak = 1;
            }
        }
        
        this.data.lastSessionDate = today;
        this.data.longestStreak = Math.max(this.data.longestStreak, this.data.currentStreak);
    },

    /**
     * Get today's key
     */
    getTodayKey() {
        return new Date().toISOString().split('T')[0];
    },

    /**
     * Get today's stats
     */
    getTodayStats() {
        const today = this.getTodayKey();
        return this.data.weeklyData[today] || { pomodoros: 0, focusMinutes: 0 };
    },

    /**
     * Get week stats
     */
    getWeekStats() {
        const days = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const key = date.toISOString().split('T')[0];
            const dayData = this.data.weeklyData[key] || { pomodoros: 0, focusMinutes: 0 };
            
            days.push({
                date: key,
                dayName: date.toLocaleDateString('en', { weekday: 'short' }),
                ...dayData
            });
        }
        
        return days;
    },

    /**
     * Get month heatmap data
     */
    getMonthHeatmap() {
        const days = [];
        const today = new Date();
        
        for (let i = 27; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const key = date.toISOString().split('T')[0];
            const dayData = this.data.weeklyData[key] || { pomodoros: 0, focusMinutes: 0 };
            
            // Calculate intensity level (0-4)
            let level = 0;
            if (dayData.pomodoros >= 8) level = 4;
            else if (dayData.pomodoros >= 6) level = 3;
            else if (dayData.pomodoros >= 4) level = 2;
            else if (dayData.pomodoros >= 1) level = 1;
            
            days.push({
                date: key,
                level,
                pomodoros: dayData.pomodoros
            });
        }
        
        return days;
    },

    /**
     * Get productivity insights
     */
    getInsights() {
        const weekStats = this.getWeekStats();
        const todayStats = this.getTodayStats();
        
        // Find most productive day
        let bestDay = weekStats[0];
        weekStats.forEach(day => {
            if (day.pomodoros > bestDay.pomodoros) {
                bestDay = day;
            }
        });
        
        // Calculate weekly average
        const totalWeekPomodoros = weekStats.reduce((sum, day) => sum + day.pomodoros, 0);
        const avgDaily = Math.round(totalWeekPomodoros / 7 * 10) / 10;
        
        // Calculate focus hours
        const totalFocusHours = Math.round(this.data.totalFocusMinutes / 60 * 10) / 10;
        
        return {
            todayPomodoros: todayStats.pomodoros,
            weeklyTotal: totalWeekPomodoros,
            averageDaily: avgDaily,
            bestDay: bestDay.dayName,
            bestDayCount: bestDay.pomodoros,
            totalFocusHours,
            streak: this.data.currentStreak,
            longestStreak: this.data.longestStreak,
            level: this.data.level,
            xp: this.data.xp
        };
    },

    /**
     * Check if daily goal is met
     */
    isDailyGoalMet(goal) {
        const today = this.getTodayStats();
        return today.pomodoros >= goal;
    },

    /**
     * Clean up old data (keep last 90 days)
     */
    cleanupOldData() {
        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
        
        Object.keys(this.data.weeklyData).forEach(date => {
            if (new Date(date) < ninetyDaysAgo) {
                delete this.data.weeklyData[date];
            }
        });
    },

    /**
     * Get all data
     */
    getData() {
        return { ...this.data };
    },

    /**
     * Reset stats
     */
    reset() {
        this.data = {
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
        };
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Stats;
}
