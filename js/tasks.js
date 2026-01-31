/**
 * Tasks Module
 * Handles task management for the Pomodoro Timer
 */

const Tasks = {
    // Tasks array
    tasks: [],
    
    // Current active task
    currentTaskId: null,
    
    // Callbacks
    onUpdate: null,

    /**
     * Initialize with stored tasks
     */
    init(storedTasks = [], currentTaskId = null) {
        this.tasks = storedTasks.map(task => ({
            id: task.id || this.generateId(),
            text: task.text || '',
            completed: task.completed || false,
            pomodoros: task.pomodoros || 0,
            estimatedPomodoros: task.estimatedPomodoros || 1,
            createdAt: task.createdAt || Date.now(),
            completedAt: task.completedAt || null,
            notes: task.notes || '',
            tags: task.tags || []
        }));
        this.currentTaskId = currentTaskId;
    },

    /**
     * Set update callback
     */
    setUpdateCallback(callback) {
        this.onUpdate = callback;
    },

    /**
     * Generate unique ID
     */
    generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    },

    /**
     * Add a new task
     */
    add(text, estimatedPomodoros = 1) {
        const task = {
            id: this.generateId(),
            text: text.trim(),
            completed: false,
            pomodoros: 0,
            estimatedPomodoros,
            createdAt: Date.now(),
            completedAt: null,
            notes: '',
            tags: []
        };
        
        this.tasks.unshift(task);
        this.notifyUpdate();
        return task;
    },

    /**
     * Remove a task
     */
    remove(taskId) {
        const index = this.tasks.findIndex(t => t.id === taskId);
        if (index !== -1) {
            this.tasks.splice(index, 1);
            if (this.currentTaskId === taskId) {
                this.currentTaskId = null;
            }
            this.notifyUpdate();
            return true;
        }
        return false;
    },

    /**
     * Update a task
     */
    update(taskId, updates) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            Object.assign(task, updates);
            if (updates.completed && !task.completedAt) {
                task.completedAt = Date.now();
            }
            this.notifyUpdate();
            return task;
        }
        return null;
    },

    /**
     * Toggle task completion
     */
    toggleComplete(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? Date.now() : null;
            this.notifyUpdate();
            return task;
        }
        return null;
    },

    /**
     * Set current task
     */
    setCurrent(taskId) {
        if (taskId === null || this.tasks.find(t => t.id === taskId)) {
            this.currentTaskId = taskId;
            this.notifyUpdate();
            return true;
        }
        return false;
    },

    /**
     * Get current task
     */
    getCurrent() {
        if (!this.currentTaskId) return null;
        return this.tasks.find(t => t.id === this.currentTaskId) || null;
    },

    /**
     * Increment pomodoros for current task
     */
    incrementPomodoro() {
        const task = this.getCurrent();
        if (task) {
            task.pomodoros++;
            this.notifyUpdate();
            return task;
        }
        return null;
    },

    /**
     * Get all tasks
     */
    getAll() {
        return [...this.tasks];
    },

    /**
     * Get active (incomplete) tasks
     */
    getActive() {
        return this.tasks.filter(t => !t.completed);
    },

    /**
     * Get completed tasks
     */
    getCompleted() {
        return this.tasks.filter(t => t.completed);
    },

    /**
     * Reorder tasks
     */
    reorder(fromIndex, toIndex) {
        const [removed] = this.tasks.splice(fromIndex, 1);
        this.tasks.splice(toIndex, 0, removed);
        this.notifyUpdate();
    },

    /**
     * Clear completed tasks
     */
    clearCompleted() {
        this.tasks = this.tasks.filter(t => !t.completed);
        this.notifyUpdate();
    },

    /**
     * Clear all tasks
     */
    clearAll() {
        this.tasks = [];
        this.currentTaskId = null;
        this.notifyUpdate();
    },

    /**
     * Get task stats
     */
    getStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const totalPomodoros = this.tasks.reduce((sum, t) => sum + t.pomodoros, 0);
        const estimatedPomodoros = this.tasks.reduce((sum, t) => sum + t.estimatedPomodoros, 0);
        
        return {
            total,
            completed,
            pending: total - completed,
            completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
            totalPomodoros,
            estimatedPomodoros,
            accuracy: estimatedPomodoros > 0 
                ? Math.round((totalPomodoros / estimatedPomodoros) * 100) 
                : 0
        };
    },

    /**
     * Search tasks
     */
    search(query) {
        const lowerQuery = query.toLowerCase();
        return this.tasks.filter(t => 
            t.text.toLowerCase().includes(lowerQuery) ||
            t.notes.toLowerCase().includes(lowerQuery) ||
            t.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
        );
    },

    /**
     * Add tag to task
     */
    addTag(taskId, tag) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task && !task.tags.includes(tag)) {
            task.tags.push(tag);
            this.notifyUpdate();
            return task;
        }
        return null;
    },

    /**
     * Remove tag from task
     */
    removeTag(taskId, tag) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.tags = task.tags.filter(t => t !== tag);
            this.notifyUpdate();
            return task;
        }
        return null;
    },

    /**
     * Get tasks by tag
     */
    getByTag(tag) {
        return this.tasks.filter(t => t.tags.includes(tag));
    },

    /**
     * Get all unique tags
     */
    getAllTags() {
        const tags = new Set();
        this.tasks.forEach(t => t.tags.forEach(tag => tags.add(tag)));
        return [...tags];
    },

    /**
     * Export tasks as data
     */
    export() {
        return {
            tasks: this.tasks,
            currentTaskId: this.currentTaskId
        };
    },

    /**
     * Notify update
     */
    notifyUpdate() {
        if (this.onUpdate) {
            this.onUpdate({
                tasks: this.tasks,
                currentTaskId: this.currentTaskId
            });
        }
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Tasks;
}
