/**
 * Timer Module
 * Core timer engine for the Pomodoro Timer
 */

const Timer = {
    // State
    timeLeft: 25 * 60,
    totalTime: 25 * 60,
    isRunning: false,
    currentMode: 'work', // 'work', 'shortBreak', 'longBreak'
    sessionsCompleted: 0,
    timerId: null,
    tickCallback: null,
    completeCallback: null,
    stateChangeCallback: null,

    // Settings (will be loaded from storage)
    settings: {
        workDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        sessionsBeforeLongBreak: 4,
        autoStartBreaks: false,
        autoStartWork: false
    },

    /**
     * Initialize timer with settings
     */
    init(settings = {}) {
        this.settings = { ...this.settings, ...settings };
        this.timeLeft = this.settings.workDuration * 60;
        this.totalTime = this.timeLeft;
    },

    /**
     * Load state from storage
     */
    loadState(state) {
        if (state) {
            this.timeLeft = state.timeLeft || this.settings.workDuration * 60;
            this.totalTime = state.totalTime || this.timeLeft;
            this.currentMode = state.currentMode || 'work';
            this.sessionsCompleted = state.sessionsCompleted || 0;
            this.isRunning = false; // Always start paused
        }
    },

    /**
     * Get current state
     */
    getState() {
        return {
            timeLeft: this.timeLeft,
            totalTime: this.totalTime,
            currentMode: this.currentMode,
            sessionsCompleted: this.sessionsCompleted,
            isRunning: this.isRunning
        };
    },

    /**
     * Set callbacks
     */
    setCallbacks({ onTick, onComplete, onStateChange }) {
        if (onTick) this.tickCallback = onTick;
        if (onComplete) this.completeCallback = onComplete;
        if (onStateChange) this.stateChangeCallback = onStateChange;
    },

    /**
     * Start the timer
     */
    start() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.notifyStateChange();
        
        this.timerId = setInterval(() => {
            this.timeLeft--;
            
            if (this.tickCallback) {
                this.tickCallback(this.getState());
            }
            
            if (this.timeLeft <= 0) {
                this.complete();
            }
        }, 1000);
    },

    /**
     * Pause the timer
     */
    pause() {
        if (!this.isRunning) return;
        
        this.isRunning = false;
        clearInterval(this.timerId);
        this.timerId = null;
        this.notifyStateChange();
    },

    /**
     * Toggle timer (start/pause)
     */
    toggle() {
        if (this.isRunning) {
            this.pause();
        } else {
            this.start();
        }
        return this.isRunning;
    },

    /**
     * Reset current timer
     */
    reset() {
        this.pause();
        this.timeLeft = this.getDurationForMode(this.currentMode) * 60;
        this.totalTime = this.timeLeft;
        this.notifyStateChange();
    },

    /**
     * Skip to next session
     */
    skip() {
        this.pause();
        this.handleSessionComplete(true);
    },

    /**
     * Add extra time
     */
    addTime(minutes = 5) {
        this.timeLeft += minutes * 60;
        this.totalTime += minutes * 60;
        this.notifyStateChange();
    },

    /**
     * Set mode (work, shortBreak, longBreak)
     */
    setMode(mode) {
        this.pause();
        this.currentMode = mode;
        this.timeLeft = this.getDurationForMode(mode) * 60;
        this.totalTime = this.timeLeft;
        this.notifyStateChange();
    },

    /**
     * Get duration for mode
     */
    getDurationForMode(mode) {
        switch (mode) {
            case 'work':
                return this.settings.workDuration;
            case 'shortBreak':
                return this.settings.shortBreakDuration;
            case 'longBreak':
                return this.settings.longBreakDuration;
            default:
                return this.settings.workDuration;
        }
    },

    /**
     * Handle session complete
     */
    complete() {
        this.pause();
        this.handleSessionComplete(false);
    },

    /**
     * Handle session complete logic
     */
    handleSessionComplete(skipped = false) {
        const completedMode = this.currentMode;
        
        // Count sessions even when skipped
        if (completedMode === 'work') {
            this.sessionsCompleted++;
        }
        
        // Determine next mode
        let nextMode;
        if (completedMode === 'work') {
            // Check if long breaks are enabled (sessionsBeforeLongBreak > 0)
            if (this.settings.sessionsBeforeLongBreak > 0 &&
                this.sessionsCompleted > 0 && 
                this.sessionsCompleted % this.settings.sessionsBeforeLongBreak === 0) {
                nextMode = 'longBreak';
            } else {
                nextMode = 'shortBreak';
            }
        } else {
            nextMode = 'work';
        }
        
        // Switch to next mode
        this.currentMode = nextMode;
        this.timeLeft = this.getDurationForMode(nextMode) * 60;
        this.totalTime = this.timeLeft;
        
        // Call complete callback
        if (this.completeCallback) {
            this.completeCallback({
                completedMode,
                nextMode,
                sessionsCompleted: this.sessionsCompleted,
                skipped
            });
        }
        
        // Auto-start next session (always enabled)
        setTimeout(() => this.start(), 1000);
        
        this.notifyStateChange();
    },

    /**
     * Notify state change
     */
    notifyStateChange() {
        if (this.stateChangeCallback) {
            this.stateChangeCallback(this.getState());
        }
    },

    /**
     * Update settings
     */
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        
        // Update current timer if not running
        if (!this.isRunning) {
            this.timeLeft = this.getDurationForMode(this.currentMode) * 60;
            this.totalTime = this.timeLeft;
            this.notifyStateChange();
        }
    },

    /**
     * Get formatted time string
     */
    getFormattedTime() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    },

    /**
     * Get progress (0 to 1)
     */
    getProgress() {
        return this.timeLeft / this.totalTime;
    },

    /**
     * Get session in current cycle
     */
    getSessionInCycle() {
        return (this.sessionsCompleted % this.settings.sessionsBeforeLongBreak) + 1;
    },

    /**
     * Destroy timer
     */
    destroy() {
        this.pause();
        this.tickCallback = null;
        this.completeCallback = null;
        this.stateChangeCallback = null;
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Timer;
}
