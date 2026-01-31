/**
 * UI Module
 * Handles UI updates, animations, and visual effects
 */

const UI = {
    // DOM element cache
    elements: {},
    
    // Scene elements
    sceneContainer: null,
    
    // Toast queue
    toastQueue: [],
    
    // Current theme
    currentTheme: 'default',

    /**
     * Initialize UI
     */
    init() {
        this.cacheElements();
        this.setupEventListeners();
    },

    /**
     * Cache frequently used elements
     */
    cacheElements() {
        this.elements = {
            timerDisplay: document.getElementById('timerDisplay'),
            sessionType: document.getElementById('sessionType'),
            progressCircle: document.getElementById('progressCircle'),
            startBtn: document.getElementById('startBtn'),
            sessionCounter: document.getElementById('sessionCounter'),
            currentTask: document.getElementById('currentTask'),
            sidebar: document.getElementById('sidebar'),
            toastContainer: document.getElementById('toastContainer'),
            confettiContainer: document.getElementById('confettiContainer'),
            sceneContainer: document.getElementById('sceneContainer')
        };
    },

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Sidebar toggle
        document.querySelectorAll('[data-toggle-sidebar]').forEach(btn => {
            btn.addEventListener('click', () => this.toggleSidebar());
        });

        // Modal close on overlay click
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    this.closeModal(overlay.id);
                }
            });
        });

        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal-overlay.open').forEach(modal => {
                    this.closeModal(modal.id);
                });
            }
        });
    },

    /**
     * Update timer display
     */
    updateTimer(timeLeft, totalTime, isRunning) {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        if (this.elements.timerDisplay) {
            this.elements.timerDisplay.textContent = display;
            this.elements.timerDisplay.classList.toggle('running', isRunning);
        }
        
        // Update progress ring
        this.updateProgressRing(timeLeft / totalTime);
        
        // Update page title
        document.title = `${display} - Focus Timer`;
    },

    /**
     * Update progress ring
     */
    updateProgressRing(progress) {
        if (!this.elements.progressCircle) return;
        
        const radius = 130;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference * (1 - progress);
        
        this.elements.progressCircle.style.strokeDasharray = circumference;
        this.elements.progressCircle.style.strokeDashoffset = offset;
    },

    /**
     * Update mode display
     */
    updateMode(mode) {
        const body = document.body;
        const timerCard = document.querySelector('.timer-card');
        
        // Remove all mode classes
        body.classList.remove('break-mode', 'long-break-mode');
        timerCard?.classList.remove('break-mode', 'long-break-mode');
        this.elements.progressCircle?.classList.remove('break', 'long-break');
        this.elements.sessionType?.classList.remove('break', 'long-break');
        
        // Update mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active', 'break', 'long-break');
        });
        
        const activeBtn = document.querySelector(`[data-mode="${mode}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }
        
        // Apply mode-specific classes
        if (mode === 'shortBreak') {
            body.classList.add('break-mode');
            timerCard?.classList.add('break-mode');
            this.elements.progressCircle?.classList.add('break');
            this.elements.sessionType?.classList.add('break');
            activeBtn?.classList.add('break');
            if (this.elements.sessionType) {
                this.elements.sessionType.textContent = 'Short Break';
            }
        } else if (mode === 'longBreak') {
            body.classList.add('long-break-mode');
            timerCard?.classList.add('long-break-mode');
            this.elements.progressCircle?.classList.add('long-break');
            this.elements.sessionType?.classList.add('long-break');
            activeBtn?.classList.add('long-break');
            if (this.elements.sessionType) {
                this.elements.sessionType.textContent = 'Long Break';
            }
        } else {
            if (this.elements.sessionType) {
                this.elements.sessionType.textContent = 'Focus Time';
            }
        }
    },

    /**
     * Update start/pause button
     */
    updateStartButton(isRunning) {
        if (this.elements.startBtn) {
            this.elements.startBtn.innerHTML = isRunning 
                ? '<span class="btn-icon-inner">⏸</span> Pause'
                : '<span class="btn-icon-inner">▶</span> Start';
        }
    },

    /**
     * Update session counter
     */
    updateSessionCounter(completed, goal) {
        if (this.elements.sessionCounter) {
            this.elements.sessionCounter.textContent = `${completed} completed`;
        }
        
        // Update goal display
        const sessionGoal = document.getElementById('sessionGoal');
        if (sessionGoal) {
            if (goal && goal > 0) {
                sessionGoal.textContent = `/ ${goal}`;
                sessionGoal.style.display = '';
            } else {
                sessionGoal.style.display = 'none';
            }
        }
        
        // Update floating stats if exists
        const todayCount = document.getElementById('todayCount');
        if (todayCount) {
            todayCount.textContent = completed;
        }
    },

    /**
     * Update current task display
     */
    updateCurrentTask(task) {
        const taskText = this.elements.currentTask?.querySelector('.current-task-text');
        if (taskText) {
            if (task) {
                taskText.textContent = task.text;
                taskText.classList.add('has-task');
            } else {
                taskText.textContent = 'Click to select a task...';
                taskText.classList.remove('has-task');
            }
        }
    },

    /**
     * Toggle sidebar
     */
    toggleSidebar(forceOpen = null) {
        const sidebar = this.elements.sidebar;
        const mainContent = document.querySelector('.main-content');
        
        if (!sidebar) return;
        
        const shouldOpen = forceOpen !== null ? forceOpen : !sidebar.classList.contains('open');
        
        sidebar.classList.toggle('open', shouldOpen);
        mainContent?.classList.toggle('sidebar-open', shouldOpen);
    },

    /**
     * Switch sidebar tab
     */
    switchSidebarTab(tabName) {
        document.querySelectorAll('.sidebar-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });
        
        document.querySelectorAll('.sidebar-panel').forEach(panel => {
            panel.classList.toggle('hidden', panel.id !== `${tabName}Panel`);
        });
    },

    /**
     * Open modal
     */
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
    },

    /**
     * Close modal
     */
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    },

    /**
     * Show toast notification
     */
    showToast({ title, message, type = 'info', duration = 4000, icon = null }) {
        const container = this.elements.toastContainer || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const defaultIcons = {
            info: 'ℹ️',
            success: '✅',
            warning: '⚠️',
            error: '❌',
            achievement: '🏆'
        };
        
        toast.innerHTML = `
            <span class="toast-icon">${icon || defaultIcons[type] || defaultIcons.info}</span>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                ${message ? `<div class="toast-message">${message}</div>` : ''}
            </div>
            <button class="toast-close" aria-label="Close">×</button>
        `;
        
        container.appendChild(toast);
        
        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            this.removeToast(toast);
        });
        
        // Auto remove
        setTimeout(() => {
            this.removeToast(toast);
        }, duration);
        
        return toast;
    },

    /**
     * Remove toast
     */
    removeToast(toast) {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => {
            toast.remove();
        }, 300);
    },

    /**
     * Create toast container
     */
    createToastContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
        this.elements.toastContainer = container;
        return container;
    },

    /**
     * Show achievement toast
     */
    showAchievement(achievement) {
        this.showToast({
            title: 'Achievement Unlocked!',
            message: `${achievement.icon} ${achievement.name}: ${achievement.description}`,
            type: 'achievement',
            duration: 5000,
            icon: '🏆'
        });
    },

    /**
     * Trigger confetti
     */
    triggerConfetti() {
        const container = this.elements.confettiContainer || this.createConfettiContainer();
        const colors = ['#667eea', '#764ba2', '#11998e', '#38ef7d', '#f5576c', '#4facfe', '#ffd700'];
        
        for (let i = 0; i < 50; i++) {
            const confetti = document.createElement('div');
            confetti.className = 'confetti';
            confetti.style.left = `${Math.random() * 100}%`;
            confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.animationDuration = `${2 + Math.random() * 2}s`;
            confetti.style.animationDelay = `${Math.random() * 0.5}s`;
            
            container.appendChild(confetti);
            
            // Remove after animation
            setTimeout(() => {
                confetti.remove();
            }, 4000);
        }
    },

    /**
     * Create confetti container
     */
    createConfettiContainer() {
        const container = document.createElement('div');
        container.id = 'confettiContainer';
        container.className = 'confetti-container';
        document.body.appendChild(container);
        this.elements.confettiContainer = container;
        return container;
    },

    /**
     * Set theme
     */
    setTheme(theme) {
        this.currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        
        // Update theme selector
        document.querySelectorAll('.theme-option').forEach(option => {
            option.classList.toggle('active', option.dataset.theme === theme);
        });
    },

    /**
     * Set focus scene
     */
    setScene(scene) {
        const container = this.elements.sceneContainer || document.getElementById('sceneContainer');
        if (!container) return;
        
        // Clear existing scene
        container.innerHTML = '';
        document.body.className = document.body.className.replace(/scene-\w+/g, '');
        
        if (!scene || scene === 'none') return;
        
        document.body.classList.add(`scene-${scene}`);
        
        switch (scene) {
            case 'rain':
                this.createRainScene(container);
                break;
            case 'space':
                this.createStarsScene(container);
                break;
            case 'forest':
                this.createParticlesScene(container, '#52b788');
                break;
            case 'cafe':
                this.createParticlesScene(container, '#ffd700');
                break;
        }
    },

    /**
     * Create rain scene
     */
    createRainScene(container) {
        const rain = document.createElement('div');
        rain.className = 'rain';
        
        for (let i = 0; i < 100; i++) {
            const drop = document.createElement('div');
            drop.className = 'raindrop';
            drop.style.left = `${Math.random() * 100}%`;
            drop.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
            drop.style.animationDelay = `${Math.random() * 2}s`;
            rain.appendChild(drop);
        }
        
        container.appendChild(rain);
    },

    /**
     * Create stars scene
     */
    createStarsScene(container) {
        const stars = document.createElement('div');
        stars.className = 'stars';
        
        for (let i = 0; i < 100; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.left = `${Math.random() * 100}%`;
            star.style.top = `${Math.random() * 100}%`;
            star.style.animationDelay = `${Math.random() * 2}s`;
            stars.appendChild(star);
        }
        
        container.appendChild(stars);
    },

    /**
     * Create particles scene
     */
    createParticlesScene(container, color = '#ffffff') {
        const particles = document.createElement('div');
        particles.className = 'particles';
        
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = `${Math.random() * 100}%`;
            particle.style.top = `${Math.random() * 100}%`;
            particle.style.backgroundColor = color;
            particle.style.animationDelay = `${Math.random() * 8}s`;
            particles.appendChild(particle);
        }
        
        container.appendChild(particles);
    },

    /**
     * Show breathing exercise
     */
    showBreathingExercise(container) {
        container.innerHTML = `
            <div class="breathing-container">
                <div class="breathing-circle">
                    <span class="breathing-text">Breathe</span>
                </div>
                <p class="mt-lg text-muted">Follow the circle: expand = inhale, contract = exhale</p>
            </div>
        `;
    },

    /**
     * Render tasks list
     */
    renderTasks(tasks, currentTaskId, container) {
        if (!container) return;
        
        if (tasks.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted" style="padding: 40px 20px;">
                    <p style="font-size: 2rem; margin-bottom: 8px;">📋</p>
                    <p>No tasks yet. Add one above!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = tasks.map(task => `
            <li class="task-item ${task.completed ? 'completed' : ''} ${task.id === currentTaskId ? 'active' : ''}" 
                data-task-id="${task.id}">
                <div class="task-checkbox" data-action="toggle">
                    ${task.completed ? '✓' : ''}
                </div>
                <span class="task-text">${this.escapeHtml(task.text)}</span>
                <div class="task-pomodoros">
                    ${Array(task.estimatedPomodoros).fill(0).map((_, i) => 
                        `<div class="task-pomodoro ${i < task.pomodoros ? 'filled' : ''}"></div>`
                    ).join('')}
                </div>
                <button class="task-delete" data-action="delete" aria-label="Delete task">×</button>
            </li>
        `).join('');
    },

    /**
     * Render stats overview
     */
    renderStats(stats, container) {
        if (!container) return;
        
        const insights = stats;
        
        container.innerHTML = `
            <div class="stats-overview">
                <div class="stat-card">
                    <div class="stat-card-icon">⏱️</div>
                    <div class="stat-card-value">${insights.todayPomodoros}</div>
                    <div class="stat-card-label">Today</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">📊</div>
                    <div class="stat-card-value">${insights.weeklyTotal}</div>
                    <div class="stat-card-label">This Week</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">🔥</div>
                    <div class="stat-card-value">${insights.streak}</div>
                    <div class="stat-card-label">Day Streak</div>
                </div>
                <div class="stat-card">
                    <div class="stat-card-icon">⏱️</div>
                    <div class="stat-card-value">${Math.round(insights.totalFocusHours * 60)}m</div>
                    <div class="stat-card-label">Total Focus</div>
                </div>
            </div>
        `;
    },

    /**
     * Render weekly chart
     */
    renderWeeklyChart(weekData, container) {
        if (!container) return;
        
        const maxPomodoros = Math.max(...weekData.map(d => d.pomodoros), 1);
        
        container.innerHTML = `
            <div class="stats-chart">
                <div class="stats-chart-title">This Week</div>
                <div class="bar-chart">
                    ${weekData.map(day => `
                        <div class="bar-day">
                            <div class="bar" style="height: ${(day.pomodoros / maxPomodoros) * 100}px" 
                                 title="${day.pomodoros} pomodoros"></div>
                            <span class="bar-label">${day.dayName}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    },

    /**
     * Render heatmap
     */
    renderHeatmap(heatmapData, container) {
        if (!container) return;
        
        container.innerHTML = `
            <div class="stats-chart">
                <div class="stats-chart-title">Last 4 Weeks</div>
                <div class="heatmap">
                    ${heatmapData.map(day => `
                        <div class="heatmap-day level-${day.level}" 
                             title="${day.date}: ${day.pomodoros} pomodoros"></div>
                    `).join('')}
                </div>
            </div>
        `;
    },

    /**
     * Render streak display
     */
    renderStreak(streak, container) {
        if (!container || streak < 1) return;
        
        container.innerHTML = `
            <div class="streak-display">
                <span class="streak-icon">🔥</span>
                <div class="streak-info">
                    <div class="streak-count">${streak}</div>
                    <div class="streak-label">Day Streak</div>
                </div>
            </div>
        `;
    },

    /**
     * Escape HTML
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * Format time
     */
    formatTime(minutes) {
        if (minutes < 60) return `${minutes}m`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UI;
}
