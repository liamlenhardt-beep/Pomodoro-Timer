/**
 * Main Application
 * Ties together all modules for the Pomodoro Timer
 */

const App = {
    // Module references
    timer: null,
    storage: null,
    audio: null,
    tasks: null,
    stats: null,
    ui: null,

    // Settings
    settings: {},

    /**
     * Initialize the application
     */
    init() {
        // Initialize modules
        this.storage = Storage;
        this.timer = Timer;
        this.audio = Audio;
        this.tasks = Tasks;
        this.stats = Stats;
        this.ui = UI;

        // Load saved data
        this.loadData();

        // Initialize UI
        this.ui.init();

        // Setup callbacks
        this.setupCallbacks();

        // Setup event listeners
        this.setupEventListeners();

        // Initial UI update
        this.updateUI();

        // Request notification permission
        this.requestNotificationPermission();

        // Apply saved atmosphere
        const savedAtmosphere = this.storage.get('pomodoro_atmosphere') || 'atmospheric';
        this.setAtmosphere(savedAtmosphere);

        // Apply saved sound settings
        this.applySoundSettings();

        console.log('⏱️ Focus Timer initialized!');
    },

    /**
     * Load saved data from storage
     */
    loadData() {
        // Load settings
        this.settings = this.storage.getSettings();

        // Initialize timer with settings
        this.timer.init(this.settings);
        this.timer.loadState(this.storage.getTimerState());

        // Initialize tasks
        const savedTasks = this.storage.getTasks();
        const timerState = this.storage.getTimerState();
        this.tasks.init(savedTasks, timerState.currentTaskId);

        // Initialize stats
        this.stats.init(this.storage.getStats());
    },

    /**
     * Setup module callbacks
     */
    setupCallbacks() {
        // Timer callbacks
        this.timer.setCallbacks({
            onTick: (state) => this.onTimerTick(state),
            onComplete: (data) => this.onTimerComplete(data),
            onStateChange: (state) => this.onTimerStateChange(state)
        });

        // Tasks callback
        this.tasks.setUpdateCallback((data) => {
            this.storage.saveTasks(data.tasks);
            this.storage.saveTimerState({ currentTaskId: data.currentTaskId });
            this.renderTasks();
        });
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Start/Pause button
        document.getElementById('startBtn')?.addEventListener('click', () => {
            this.toggleTimer();
        });

        // Reset button
        document.getElementById('resetBtn')?.addEventListener('click', () => {
            this.resetTimer();
        });

        // Skip button
        document.getElementById('skipBtn')?.addEventListener('click', () => {
            this.skipTimer();
        });

        // Reset count button
        document.getElementById('resetCountBtn')?.addEventListener('click', () => {
            this.resetSessionCount();
        });

        // Mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                this.setMode(mode);
            });
        });

        // Menu button
        document.getElementById('menuBtn')?.addEventListener('click', () => {
            this.ui.toggleSidebar(true);
        });

        document.getElementById('sidebarClose')?.addEventListener('click', () => {
            this.ui.toggleSidebar(false);
        });

        // Sidebar tabs
        document.querySelectorAll('.sidebar-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.ui.switchSidebarTab(tab.dataset.tab);
                this.updateSidebarContent(tab.dataset.tab);
            });
        });

        // Task input
        const taskInput = document.getElementById('taskInput');
        const taskAddBtn = document.getElementById('taskAddBtn');
        
        taskAddBtn?.addEventListener('click', () => {
            this.addTask(taskInput?.value);
            if (taskInput) taskInput.value = '';
        });

        taskInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addTask(taskInput.value);
                taskInput.value = '';
            }
        });

        // Task list delegation
        document.getElementById('taskList')?.addEventListener('click', (e) => {
            const taskItem = e.target.closest('.task-item');
            if (!taskItem) return;

            const taskId = taskItem.dataset.taskId;
            const action = e.target.dataset.action;

            if (action === 'toggle') {
                this.tasks.toggleComplete(taskId);
            } else if (action === 'delete') {
                this.tasks.remove(taskId);
            } else {
                this.tasks.setCurrent(taskId);
            }
        });

        // Current task click
        document.getElementById('currentTask')?.addEventListener('click', () => {
            this.ui.toggleSidebar(true);
            this.ui.switchSidebarTab('tasks');
        });

        // Settings inputs
        document.querySelectorAll('.settings-input').forEach(input => {
            input.addEventListener('change', () => {
                this.updateSettings();
            });
        });

        // Settings toggles
        document.querySelectorAll('.settings-toggle').forEach(toggle => {
            toggle.addEventListener('click', () => {
                toggle.classList.toggle('active');
                this.updateSettings();
                
                // Handle ticking sound toggle immediately
                if (toggle.id === 'tickingSound') {
                    const isActive = toggle.classList.contains('active');
                    if (isActive && this.timer.isRunning) {
                        this.audio.init();
                        this.audio.resume();
                        this.audio.startTicking();
                    } else {
                        this.audio.stopTicking();
                    }
                }
            });
        });

        // Settings selects
        document.querySelectorAll('.settings-select').forEach(select => {
            select.addEventListener('change', () => {
                this.updateSettings();
            });
        });


        // Sound sliders (in music panel)
        document.querySelectorAll('.sound-slider').forEach(slider => {
            slider.addEventListener('input', () => {
                const sound = slider.dataset.sound;
                const volume = parseFloat(slider.value);
                this.audio.setAmbientVolume(sound, volume);
                this.saveSoundSettings();
            });
        });

        // Atmosphere options
        document.querySelectorAll('.atmosphere-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const atmosphere = btn.dataset.atmosphere;
                this.setAtmosphere(atmosphere);
            });
        });

        // Scene selection
        document.querySelectorAll('.scene-option').forEach(option => {
            option.addEventListener('click', () => {
                const scene = option.dataset.scene;
                this.ui.setScene(scene);
            });
        });

        // Spotify integration
        document.getElementById('spotifySearchBtn')?.addEventListener('click', () => {
            window.open('https://open.spotify.com/search', '_blank');
        });

        document.getElementById('spotifyLoadBtn')?.addEventListener('click', () => {
            this.loadSpotifyEmbed();
        });

        document.getElementById('spotifyUrl')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.loadSpotifyEmbed();
            }
        });

        // Spotify presets
        document.querySelectorAll('.spotify-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                const uri = btn.dataset.uri;
                this.embedSpotify(uri);
            });
        });

        // Save current music button
        document.getElementById('saveCurrentBtn')?.addEventListener('click', () => {
            this.saveCurrentMusic();
        });

        // Load saved music on init
        this.renderSavedMusic();

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                const modal = btn.closest('.modal-overlay');
                if (modal) this.ui.closeModal(modal.id);
            });
        });

        // Quick actions
        document.querySelectorAll('.quick-action').forEach(action => {
            action.addEventListener('click', () => {
                const actionType = action.dataset.action;
                this.handleQuickAction(actionType);
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ignore if in input
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this.toggleTimer();
                    break;
                case 'KeyR':
                    this.resetTimer();
                    break;
                case 'KeyS':
                    this.skipTimer();
                    break;
                case 'KeyM':
                    this.ui.toggleSidebar();
                    break;
                case 'Digit1':
                    this.setMode('work');
                    break;
                case 'Digit2':
                    this.setMode('shortBreak');
                    break;
                case 'Digit3':
                    this.setMode('longBreak');
                    break;
            }
        });

        // Visibility change (pause when hidden option)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.timer.isRunning) {
                // Could pause timer here if desired
            }
        });

        // Before unload - save state
        window.addEventListener('beforeunload', () => {
            this.saveState();
        });
    },

    /**
     * Toggle timer
     */
    toggleTimer() {
        this.audio.init();
        this.audio.resume();
        
        const isRunning = this.timer.toggle();
        
        if (isRunning && this.settings.tickingSound) {
            this.audio.startTicking();
        } else {
            this.audio.stopTicking();
        }
        
        this.ui.updateStartButton(isRunning);
    },

    /**
     * Reset timer
     */
    resetTimer() {
        this.timer.reset();
        this.audio.stopTicking();
    },

    /**
     * Skip to next session
     */
    skipTimer() {
        this.timer.skip();
        this.audio.stopTicking();
    },

    /**
     * Reset session count
     */
    resetSessionCount() {
        this.timer.sessionsCompleted = 0;
        this.ui.updateSessionCounter(0, this.settings.dailyGoal);
        this.saveState();
    },

    /**
     * Set timer mode
     */
    setMode(mode) {
        this.timer.setMode(mode);
        this.ui.updateMode(mode);
        this.audio.stopTicking();
    },

    /**
     * Timer tick callback
     */
    onTimerTick(state) {
        this.ui.updateTimer(state.timeLeft, state.totalTime, state.isRunning);
    },

    /**
     * Timer complete callback
     */
    onTimerComplete(data) {
        const { completedMode, nextMode, sessionsCompleted, skipped } = data;

        // Play notification sound
        this.audio.playNotification('complete');
        this.audio.stopTicking();

        // Show browser notification
        this.showBrowserNotification(completedMode, nextMode);

        // Update UI
        this.ui.updateMode(nextMode);
        this.ui.updateSessionCounter(sessionsCompleted, this.settings.dailyGoal);

        // If completed work session (not skipped)
        if (completedMode === 'work' && !skipped) {
            // Record stats
            const duration = this.settings.workDuration;
            this.stats.recordPomodoro(duration, 'work');
            this.storage.saveStats(this.stats.getData());

            // Update floating stats display
            this.updateFloatingStats();

            // Increment task pomodoro
            this.tasks.incrementPomodoro();

            // Celebration!
            this.ui.triggerConfetti();

            // Check daily goal
            if (this.stats.isDailyGoalMet(this.settings.dailyGoal)) {
                this.ui.showToast({
                    title: 'Daily Goal Reached!',
                    message: `You've completed ${this.settings.dailyGoal} pomodoros today!`,
                    type: 'success',
                    icon: '🎯'
                });
            }
        }

        // Save state
        this.saveState();

        // Update sidebar if open
        this.updateSidebarContent();
    },

    /**
     * Timer state change callback
     */
    onTimerStateChange(state) {
        this.ui.updateTimer(state.timeLeft, state.totalTime, state.isRunning);
        this.ui.updateStartButton(state.isRunning);
        this.saveState();
    },

    /**
     * Add task
     */
    addTask(text) {
        if (!text?.trim()) return;
        
        const task = this.tasks.add(text.trim());
        
        // If no current task, set this one
        if (!this.tasks.getCurrent()) {
            this.tasks.setCurrent(task.id);
        }

        this.renderTasks();
    },

    /**
     * Render tasks
     */
    renderTasks() {
        const container = document.getElementById('taskList');
        const tasks = this.tasks.getAll();
        const currentId = this.tasks.currentTaskId;
        
        this.ui.renderTasks(tasks, currentId, container);
        this.ui.updateCurrentTask(this.tasks.getCurrent());
    },

    /**
     * Update settings
     */
    updateSettings() {
        // Gather settings from inputs
        const longBreakInterval = parseInt(document.getElementById('longBreakInterval')?.value) || 4;
        
        const settings = {
            workDuration: parseInt(document.getElementById('workDuration')?.value) || 25,
            shortBreakDuration: parseInt(document.getElementById('shortBreakDuration')?.value) || 5,
            longBreakDuration: parseInt(document.getElementById('longBreakDuration')?.value) || 15,
            sessionsBeforeLongBreak: longBreakInterval,
            dailyGoal: parseInt(document.getElementById('dailyGoal')?.value) || 8,
            tickingSound: document.getElementById('tickingSound')?.classList.contains('active') || false
        };

        this.settings = { ...this.settings, ...settings };
        this.storage.saveSettings(this.settings);
        this.timer.updateSettings(this.settings);
        
        // Update session counter display with new goal
        this.ui.updateSessionCounter(this.timer.sessionsCompleted, this.settings.dailyGoal);
    },

    /**
     * Update sidebar content
     */
    updateSidebarContent(tab) {
        const activeTab = tab || document.querySelector('.sidebar-tab.active')?.dataset.tab || 'tasks';

        switch (activeTab) {
            case 'tasks':
                this.renderTasks();
                break;
            case 'music':
                // Music panel is static, no dynamic render needed
                break;
            case 'settings':
                this.loadSettingsUI();
                break;
        }
    },

    /**
     * Load settings UI
     */
    loadSettingsUI() {
        // Set input values
        const inputs = {
            workDuration: this.settings.workDuration,
            shortBreakDuration: this.settings.shortBreakDuration,
            longBreakDuration: this.settings.longBreakDuration,
            dailyGoal: this.settings.dailyGoal
        };

        Object.entries(inputs).forEach(([id, value]) => {
            const input = document.getElementById(id);
            if (input) input.value = value;
        });

        // Set long break interval select
        const longBreakSelect = document.getElementById('longBreakInterval');
        if (longBreakSelect) {
            longBreakSelect.value = this.settings.sessionsBeforeLongBreak || 4;
        }

        // Set toggles
        const toggles = {
            tickingSound: this.settings.tickingSound
        };

        Object.entries(toggles).forEach(([id, active]) => {
            const toggle = document.getElementById(id);
            if (toggle) toggle.classList.toggle('active', active);
        });
    },

    /**
     * Load Spotify embed from URL input
     */
    loadSpotifyEmbed() {
        const input = document.getElementById('spotifyUrl');
        const url = input?.value?.trim();
        
        if (!url) return;
        
        // Parse Spotify URL to get URI
        // Formats: 
        // https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS
        // https://open.spotify.com/track/...
        // https://open.spotify.com/album/...
        const match = url.match(/spotify\.com\/(playlist|track|album)\/([a-zA-Z0-9]+)/);
        
        if (match) {
            const type = match[1];
            const id = match[2];
            this.embedSpotify(`${type}/${id}`);
        } else {
            this.ui.showToast({
                title: 'Invalid URL',
                message: 'Please enter a valid Spotify URL',
                type: 'error'
            });
        }
    },

    // Current Spotify URI
    currentSpotifyUri: null,

    /**
     * Embed Spotify player
     */
    embedSpotify(uri) {
        const container = document.getElementById('spotifyEmbed');
        if (!container) return;
        
        // Store current URI
        this.currentSpotifyUri = uri;
        
        // Create embed iframe
        container.innerHTML = `
            <iframe 
                style="border-radius: 12px; width: 100%; height: 352px;" 
                src="https://open.spotify.com/embed/${uri}?utm_source=generator&theme=0" 
                frameBorder="0" 
                allowfullscreen="" 
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
                loading="lazy">
            </iframe>
        `;
        
        // Show save section
        const saveSection = document.getElementById('saveCurrentSection');
        if (saveSection) {
            saveSection.classList.remove('hidden');
            // Clear the name input
            const nameInput = document.getElementById('saveMusicName');
            if (nameInput) nameInput.value = '';
        }
        
        this.ui.showToast({
            title: 'Spotify Loaded',
            message: 'Music player is ready!',
            type: 'success',
            icon: '🎵'
        });
    },

    /**
     * Save current music to localStorage
     */
    saveCurrentMusic() {
        if (!this.currentSpotifyUri) return;
        
        const savedMusic = this.storage.get('pomodoro_saved_music') || [];
        
        // Check if already saved
        if (savedMusic.some(item => item.uri === this.currentSpotifyUri)) {
            this.ui.showToast({
                title: 'Already Saved',
                message: 'This is already in your saved music.',
                type: 'info'
            });
            return;
        }
        
        // Get name from input
        const nameInput = document.getElementById('saveMusicName');
        const name = nameInput?.value?.trim() || '';
        
        // Get type from URI (playlist, track, album)
        const parts = this.currentSpotifyUri.split('/');
        const type = parts[0];
        const id = parts[1];
        
        // Add to saved list
        savedMusic.push({
            uri: this.currentSpotifyUri,
            type: type,
            id: id,
            name: name,
            savedAt: Date.now()
        });
        
        this.storage.set('pomodoro_saved_music', savedMusic);
        this.renderSavedMusic();
        
        // Clear and hide save section
        if (nameInput) nameInput.value = '';
        
        this.ui.showToast({
            title: 'Saved!',
            message: 'Added to your saved music.',
            type: 'success',
            icon: '⭐'
        });
    },

    /**
     * Remove saved music
     */
    removeSavedMusic(uri) {
        let savedMusic = this.storage.get('pomodoro_saved_music') || [];
        savedMusic = savedMusic.filter(item => item.uri !== uri);
        this.storage.set('pomodoro_saved_music', savedMusic);
        this.renderSavedMusic();
    },

    /**
     * Render saved music list
     */
    renderSavedMusic() {
        const container = document.getElementById('savedMusicList');
        if (!container) return;
        
        const savedMusic = this.storage.get('pomodoro_saved_music') || [];
        
        if (savedMusic.length === 0) {
            container.innerHTML = `
                <p class="text-muted" style="font-size: 0.85rem; text-align: center; padding: 16px 0;">
                    No saved music yet. Load a song or playlist and click "Save to My Music".
                </p>
            `;
            return;
        }
        
        container.innerHTML = savedMusic.map(item => {
            const icon = item.type === 'playlist' ? '📋' : item.type === 'album' ? '💿' : '🎵';
            const typeLabel = item.type.charAt(0).toUpperCase() + item.type.slice(1);
            const displayName = item.name || typeLabel;
            
            return `
                <div class="saved-music-item" style="display: flex; align-items: center; gap: 8px;">
                    <button class="saved-music-play" data-uri="${item.uri}" style="flex: 1; padding: 10px 12px; background: var(--bg-secondary); border: none; border-radius: 8px; cursor: pointer; text-align: left; display: flex; align-items: center; gap: 8px; color: var(--text-primary); font-size: 0.9rem;">
                        <span>${icon}</span>
                        <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${displayName}</span>
                        <span style="color: var(--text-muted); font-size: 0.75rem;">▶</span>
                    </button>
                    <button class="saved-music-remove" data-uri="${item.uri}" style="padding: 8px 10px; background: transparent; border: none; cursor: pointer; color: var(--text-muted); font-size: 1rem;" title="Remove">×</button>
                </div>
            `;
        }).join('');
        
        // Add event listeners
        container.querySelectorAll('.saved-music-play').forEach(btn => {
            btn.addEventListener('click', () => {
                this.embedSpotify(btn.dataset.uri);
            });
        });
        
        container.querySelectorAll('.saved-music-remove').forEach(btn => {
            btn.addEventListener('click', () => {
                this.removeSavedMusic(btn.dataset.uri);
            });
        });
    },

    /**
     * Set atmosphere
     */
    setAtmosphere(atmosphere) {
        document.body.setAttribute('data-atmosphere', atmosphere);
        document.documentElement.setAttribute('data-atmosphere', atmosphere);
        this.storage.set('pomodoro_atmosphere', atmosphere);
        
        // Update active state
        document.querySelectorAll('.atmosphere-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.atmosphere === atmosphere);
        });
    },

    /**
     * Handle quick actions
     */
    handleQuickAction(action) {
        switch (action) {
            case 'music':
                this.ui.toggleSidebar(true);
                this.ui.switchSidebarTab('music');
                this.updateSidebarContent('music');
                break;
            case 'settings':
                this.ui.toggleSidebar(true);
                this.ui.switchSidebarTab('settings');
                this.updateSidebarContent('settings');
                break;
            case 'fullscreen':
                this.toggleFullscreen();
                break;
        }
    },

    /**
     * Toggle fullscreen
     */
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    },

    /**
     * Apply sound settings
     */
    applySoundSettings() {
        const soundSettings = this.storage.getSoundSettings();
        
        Object.entries(soundSettings).forEach(([sound, volume]) => {
            const slider = document.querySelector(`[data-sound="${sound}"]`);
            if (slider) slider.value = volume;
            
            if (volume > 0) {
                this.audio.startAmbient(sound, volume);
            }
        });
    },

    /**
     * Save sound settings
     */
    saveSoundSettings() {
        const settings = {};
        document.querySelectorAll('.sound-slider').forEach(slider => {
            settings[slider.dataset.sound] = parseFloat(slider.value);
        });
        this.storage.saveSoundSettings(settings);
    },

    /**
     * Request notification permission
     */
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    },

    /**
     * Show browser notification
     */
    showBrowserNotification(completedMode, nextMode) {
        if (!('Notification' in window)) return;
        if (Notification.permission !== 'granted') return;

        const title = 'Focus Timer';
        let body, icon;

        if (completedMode === 'work') {
            body = 'Focus session complete! Time for a break.';
            icon = '🍅';
        } else {
            body = 'Break is over! Ready to focus?';
            icon = '💪';
        }

        new Notification(title, { body, icon });
    },

    /**
     * Save current state
     */
    saveState() {
        this.storage.saveTimerState({
            ...this.timer.getState(),
            currentTaskId: this.tasks.currentTaskId
        });
    },

    /**
     * Update UI
     */
    updateUI() {
        const state = this.timer.getState();
        
        this.ui.updateTimer(state.timeLeft, state.totalTime, state.isRunning);
        this.ui.updateMode(state.currentMode);
        this.ui.updateStartButton(state.isRunning);
        this.ui.updateSessionCounter(state.sessionsCompleted, this.settings.dailyGoal);
        this.ui.updateCurrentTask(this.tasks.getCurrent());
        
        // Update floating stats
        this.updateFloatingStats();
        
        this.renderTasks();
    },

    /**
     * Update floating stats display
     */
    updateFloatingStats() {
        const statsData = this.stats.getData();
        const todayStats = this.stats.getTodayStats();
        
        // Update today count
        const todayCountEl = document.getElementById('todayCount');
        if (todayCountEl) todayCountEl.textContent = todayStats.pomodoros;
        
        // Update total minutes display
        const totalMinutesEl = document.getElementById('totalMinutes');
        if (totalMinutesEl) {
            totalMinutesEl.textContent = statsData.totalFocusMinutes;
        }
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = App;
}
