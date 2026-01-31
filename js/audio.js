/**
 * Audio Module
 * Handles all audio: notifications, ambient sounds, and noise generators
 * All sounds are generated programmatically using Web Audio API
 */

const Audio = {
    // Audio context
    context: null,
    
    // Ambient sound nodes
    ambientSources: {},
    ambientGains: {},
    ambientNodes: {},
    
    // Audio buffers cache
    buffers: {},
    
    // Master volume
    masterVolume: 0.5,
    
    // Ticking enabled
    tickingEnabled: false,
    tickingInterval: null,

    /**
     * Initialize audio context
     */
    init() {
        // Create audio context on user interaction
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        // Create master gain
        if (!this.masterGain) {
            this.masterGain = this.context.createGain();
            this.masterGain.connect(this.context.destination);
            this.masterGain.gain.value = this.masterVolume;
        }
    },

    /**
     * Resume audio context (needed for autoplay policy)
     */
    async resume() {
        if (this.context && this.context.state === 'suspended') {
            await this.context.resume();
        }
    },

    /**
     * Set master volume
     */
    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        if (this.masterGain) {
            this.masterGain.gain.value = this.masterVolume;
        }
    },

    /**
     * Play notification sound
     */
    playNotification(type = 'complete') {
        this.init();
        this.resume();
        
        if (type === 'complete') {
            this.playCompleteSound();
        } else if (type === 'tick') {
            this.playTickSound();
        }
    },

    /**
     * Play session complete sound
     */
    playCompleteSound() {
        const now = this.context.currentTime;
        
        // Play 3 ascending beeps
        const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5
        
        frequencies.forEach((freq, i) => {
            const oscillator = this.context.createOscillator();
            const gainNode = this.context.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.masterGain);
            
            oscillator.frequency.value = freq;
            oscillator.type = 'sine';
            
            const startTime = now + (i * 0.2);
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);
            
            oscillator.start(startTime);
            oscillator.stop(startTime + 0.5);
        });
    },

    /**
     * Play tick sound
     */
    playTickSound() {
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        oscillator.frequency.value = 1000;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.05);
        
        oscillator.start();
        oscillator.stop(this.context.currentTime + 0.05);
    },

    /**
     * Start ticking sound
     */
    startTicking() {
        if (this.tickingInterval) return;
        
        this.tickingEnabled = true;
        this.tickingInterval = setInterval(() => {
            if (this.tickingEnabled) {
                this.playNotification('tick');
            }
        }, 1000);
    },

    /**
     * Stop ticking sound
     */
    stopTicking() {
        this.tickingEnabled = false;
        if (this.tickingInterval) {
            clearInterval(this.tickingInterval);
            this.tickingInterval = null;
        }
    },

    // ========================================
    // NOISE GENERATORS
    // ========================================

    /**
     * Generate pure white noise buffer
     */
    generateWhiteNoise() {
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        }
        
        return buffer;
    },

    /**
     * Generate pink noise buffer (1/f noise - softer than white)
     */
    generatePinkNoise() {
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
                b6 = white * 0.115926;
            }
        }
        
        return buffer;
    },

    /**
     * Generate brown/red noise buffer (1/f² - deep, rumbling)
     */
    generateBrownNoise() {
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            let lastOut = 0;
            
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                data[i] = (lastOut + (0.02 * white)) / 1.02;
                lastOut = data[i];
                data[i] *= 3.5;
            }
        }
        
        return buffer;
    },

    /**
     * Generate blue noise buffer (high frequency emphasis)
     */
    generateBlueNoise() {
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            let lastValue = 0;
            
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                // Differentiate to emphasize high frequencies
                data[i] = white - lastValue;
                lastValue = white;
            }
        }
        
        return buffer;
    },

    /**
     * Generate violet/purple noise buffer (even more high frequency)
     */
    generateVioletNoise() {
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            let lastValue1 = 0;
            let lastValue2 = 0;
            
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                // Double differentiation
                const diff1 = white - lastValue1;
                data[i] = (diff1 - lastValue2) * 0.5;
                lastValue2 = diff1;
                lastValue1 = white;
            }
        }
        
        return buffer;
    },

    /**
     * Generate grey noise buffer (psychoacoustically flat)
     */
    generateGreyNoise() {
        const bufferSize = this.context.sampleRate * 2;
        const buffer = this.context.createBuffer(2, bufferSize, this.context.sampleRate);
        
        // Grey noise uses an inverted A-weighting curve
        // Simplified version using pink noise base with mid-frequency boost
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            let b0 = 0, b1 = 0, b2 = 0;
            
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                // Modified pink noise algorithm for grey-ish response
                b0 = 0.99765 * b0 + white * 0.0990460;
                b1 = 0.96300 * b1 + white * 0.2965164;
                b2 = 0.57000 * b2 + white * 1.0526913;
                data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.15;
            }
        }
        
        return buffer;
    },

    // ========================================
    // NOISE SOUND CREATORS
    // ========================================

    /**
     * Create white noise sound
     */
    createWhiteNoiseSound(volume) {
        const buffer = this.generateWhiteNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.2;
        
        source.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);
        
        return { source, gainNode, nodes: [] };
    },

    /**
     * Create pink noise sound
     */
    createPinkNoiseSound(volume) {
        const buffer = this.generatePinkNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.3;
        
        source.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);
        
        return { source, gainNode, nodes: [] };
    },

    /**
     * Create brown noise sound
     */
    createBrownNoiseSound(volume) {
        const buffer = this.generateBrownNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.4;
        
        source.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);
        
        return { source, gainNode, nodes: [] };
    },

    /**
     * Create blue noise sound
     */
    createBlueNoiseSound(volume) {
        const buffer = this.generateBlueNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        // Add slight low-pass to tame harshness
        const lowpass = this.context.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 8000;
        
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.15;
        
        source.connect(lowpass);
        lowpass.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);
        
        return { source, gainNode, nodes: [lowpass] };
    },

    /**
     * Create violet noise sound
     */
    createVioletNoiseSound(volume) {
        const buffer = this.generateVioletNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        // Low-pass to prevent harshness
        const lowpass = this.context.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 6000;
        
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.12;
        
        source.connect(lowpass);
        lowpass.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);
        
        return { source, gainNode, nodes: [lowpass] };
    },

    /**
     * Create grey noise sound
     */
    createGreyNoiseSound(volume) {
        const buffer = this.generateGreyNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.25;
        
        source.connect(gainNode);
        gainNode.connect(this.masterGain);
        source.start(0);
        
        return { source, gainNode, nodes: [] };
    },

    // ========================================
    // OCEAN WAVES (Realistic)
    // ========================================

    /**
     * Create realistic ocean waves sound
     */
    createWavesSound(volume) {
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.6;
        gainNode.connect(this.masterGain);
        
        // Create base ocean noise (pink noise filtered)
        const buffer = this.generatePinkNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        // Low-pass for that deep ocean sound
        const lowpass = this.context.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 800;
        lowpass.Q.value = 0.5;
        
        // High-pass to remove ultra-low rumble
        const highpass = this.context.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 60;
        
        // Main wave rhythm LFO (slow swell)
        const waveLfo = this.context.createOscillator();
        const waveLfoGain = this.context.createGain();
        waveLfo.type = 'sine';
        waveLfo.frequency.value = 0.08; // ~7.5 second wave cycle
        waveLfoGain.gain.value = 0.5;
        
        // Secondary faster wave variation
        const waveLfo2 = this.context.createOscillator();
        const waveLfo2Gain = this.context.createGain();
        waveLfo2.type = 'sine';
        waveLfo2.frequency.value = 0.15; // Faster ripples
        waveLfo2Gain.gain.value = 0.2;
        
        // Volume modulation gain
        const modGain = this.context.createGain();
        modGain.gain.value = 0.3;
        
        // Connect LFOs to volume
        waveLfo.connect(waveLfoGain);
        waveLfoGain.connect(modGain.gain);
        waveLfo2.connect(waveLfo2Gain);
        waveLfo2Gain.connect(modGain.gain);
        
        waveLfo.start(0);
        waveLfo2.start(0);
        
        // Create "crash" layer (higher frequency noise)
        const crashBuffer = this.generateWhiteNoise();
        const crashSource = this.context.createBufferSource();
        crashSource.buffer = crashBuffer;
        crashSource.loop = true;
        
        const crashFilter = this.context.createBiquadFilter();
        crashFilter.type = 'bandpass';
        crashFilter.frequency.value = 2000;
        crashFilter.Q.value = 0.3;
        
        const crashGain = this.context.createGain();
        crashGain.gain.value = 0.1;
        
        // Modulate crash with wave rhythm
        const crashLfo = this.context.createOscillator();
        const crashLfoGain = this.context.createGain();
        crashLfo.type = 'sine';
        crashLfo.frequency.value = 0.08;
        crashLfoGain.gain.value = 0.08;
        crashLfo.connect(crashLfoGain);
        crashLfoGain.connect(crashGain.gain);
        crashLfo.start(0);
        
        // Connect main chain
        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(modGain);
        modGain.connect(gainNode);
        
        // Connect crash layer
        crashSource.connect(crashFilter);
        crashFilter.connect(crashGain);
        crashGain.connect(gainNode);
        
        source.start(0);
        crashSource.start(0);
        
        return { 
            source, 
            gainNode, 
            nodes: [lowpass, highpass, waveLfo, waveLfoGain, waveLfo2, waveLfo2Gain, modGain, 
                    crashSource, crashFilter, crashGain, crashLfo, crashLfoGain] 
        };
    },

    // ========================================
    // RAIN SOUND
    // ========================================

    /**
     * Create rain sound
     */
    createRainSound(volume) {
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.5;
        gainNode.connect(this.masterGain);
        
        // Create base rain noise (pink noise filtered)
        const buffer = this.generatePinkNoise();
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        // Band-pass for rain character
        const bandpass = this.context.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 2500;
        bandpass.Q.value = 0.3;
        
        // High-pass to remove rumble
        const highpass = this.context.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 200;
        
        // Subtle modulation for variation
        const lfo = this.context.createOscillator();
        const lfoGain = this.context.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.05;
        lfoGain.gain.value = 0.15;
        
        const modGain = this.context.createGain();
        modGain.gain.value = 0.7;
        
        lfo.connect(lfoGain);
        lfoGain.connect(modGain.gain);
        lfo.start(0);
        
        // Create drip layer (higher frequency)
        const dripBuffer = this.generateWhiteNoise();
        const dripSource = this.context.createBufferSource();
        dripSource.buffer = dripBuffer;
        dripSource.loop = true;
        
        const dripFilter = this.context.createBiquadFilter();
        dripFilter.type = 'highpass';
        dripFilter.frequency.value = 4000;
        
        const dripGain = this.context.createGain();
        dripGain.gain.value = 0.08;
        
        // Connect main chain
        source.connect(highpass);
        highpass.connect(bandpass);
        bandpass.connect(modGain);
        modGain.connect(gainNode);
        
        // Connect drip layer
        dripSource.connect(dripFilter);
        dripFilter.connect(dripGain);
        dripGain.connect(gainNode);
        
        source.start(0);
        dripSource.start(0);
        
        return { 
            source, 
            gainNode, 
            nodes: [bandpass, highpass, lfo, lfoGain, modGain, dripSource, dripFilter, dripGain] 
        };
    },

    // ========================================
    // WATERFALL AMBIENT SOUND
    // ========================================

    /**
     * Create waterfall ambient sound
     */
    createWaterfallSound(volume) {
        const gainNode = this.context.createGain();
        gainNode.gain.value = volume * 0.6;
        gainNode.connect(this.masterGain);
        
        const allNodes = [];
        
        // === LAYER 1: Deep rumble (water mass) ===
        const rumbleBuffer = this.generateBrownNoise();
        const rumbleSource = this.context.createBufferSource();
        rumbleSource.buffer = rumbleBuffer;
        rumbleSource.loop = true;
        
        const rumbleLowpass = this.context.createBiquadFilter();
        rumbleLowpass.type = 'lowpass';
        rumbleLowpass.frequency.value = 200;
        
        const rumbleGain = this.context.createGain();
        rumbleGain.gain.value = 0.4;
        
        rumbleSource.connect(rumbleLowpass);
        rumbleLowpass.connect(rumbleGain);
        rumbleGain.connect(gainNode);
        rumbleSource.start(0);
        
        allNodes.push(rumbleLowpass, rumbleGain);
        
        // === LAYER 2: Main water rush ===
        const rushBuffer = this.generatePinkNoise();
        const rushSource = this.context.createBufferSource();
        rushSource.buffer = rushBuffer;
        rushSource.loop = true;
        
        const rushBand = this.context.createBiquadFilter();
        rushBand.type = 'bandpass';
        rushBand.frequency.value = 800;
        rushBand.Q.value = 0.5;
        
        const rushGain = this.context.createGain();
        rushGain.gain.value = 0.35;
        
        // Slow modulation for natural variation
        const rushLfo = this.context.createOscillator();
        rushLfo.type = 'sine';
        rushLfo.frequency.value = 0.08;
        const rushLfoGain = this.context.createGain();
        rushLfoGain.gain.value = 0.1;
        
        rushLfo.connect(rushLfoGain);
        rushLfoGain.connect(rushGain.gain);
        rushLfo.start(0);
        
        rushSource.connect(rushBand);
        rushBand.connect(rushGain);
        rushGain.connect(gainNode);
        rushSource.start(0);
        
        allNodes.push(rushSource, rushBand, rushGain, rushLfo, rushLfoGain);
        
        // === LAYER 3: High frequency splash/mist ===
        const splashBuffer = this.generateWhiteNoise();
        const splashSource = this.context.createBufferSource();
        splashSource.buffer = splashBuffer;
        splashSource.loop = true;
        
        const splashHighpass = this.context.createBiquadFilter();
        splashHighpass.type = 'highpass';
        splashHighpass.frequency.value = 2000;
        
        const splashGain = this.context.createGain();
        splashGain.gain.value = 0.15;
        
        splashSource.connect(splashHighpass);
        splashHighpass.connect(splashGain);
        splashGain.connect(gainNode);
        splashSource.start(0);
        
        allNodes.push(splashSource, splashHighpass, splashGain);
        
        return { 
            source: rumbleSource, 
            gainNode, 
            nodes: allNodes 
        };
    },

    /**
     * Start ambient sound
     */
    async startAmbient(type, volume = 0.5) {
        this.init();
        await this.resume();
        
        // Stop existing if playing
        this.stopAmbient(type);
        
        let result;
        
        switch (type) {
            case 'waves':
                result = this.createWavesSound(volume);
                break;
            case 'rain':
                result = this.createRainSound(volume);
                break;
            case 'waterfall':
                result = this.createWaterfallSound(volume);
                break;
            case 'whitenoise':
                result = this.createWhiteNoiseSound(volume);
                break;
            case 'pinknoise':
                result = this.createPinkNoiseSound(volume);
                break;
            case 'brownnoise':
                result = this.createBrownNoiseSound(volume);
                break;
            case 'bluenoise':
                result = this.createBlueNoiseSound(volume);
                break;
            case 'violetnoise':
                result = this.createVioletNoiseSound(volume);
                break;
            case 'greynoise':
                result = this.createGreyNoiseSound(volume);
                break;
            default:
                return;
        }
        
        if (!result) return;
        
        // Store references
        this.ambientSources[type] = result.source;
        this.ambientGains[type] = result.gainNode;
        this.ambientNodes[type] = result.nodes;
    },

    /**
     * Stop ambient sound
     */
    stopAmbient(type) {
        if (this.ambientSources[type]) {
            try {
                this.ambientSources[type].stop();
            } catch (e) {}
            delete this.ambientSources[type];
            delete this.ambientGains[type];
            
            // Disconnect extra nodes
            if (this.ambientNodes[type]) {
                this.ambientNodes[type].forEach(node => {
                    try {
                        if (node.stop) node.stop();
                        node.disconnect();
                    } catch (e) {}
                });
                delete this.ambientNodes[type];
            }
        }
    },

    /**
     * Set ambient volume
     */
    setAmbientVolume(type, volume) {
        if (this.ambientGains[type]) {
            this.ambientGains[type].gain.value = Math.max(0, Math.min(1, volume));
        }
        
        // If volume > 0 and not playing, start it
        if (volume > 0 && !this.ambientSources[type]) {
            this.startAmbient(type, volume);
        }
        
        // If volume is 0, stop it
        if (volume === 0) {
            this.stopAmbient(type);
        }
    },

    /**
     * Stop all ambient sounds
     */
    stopAllAmbient() {
        Object.keys(this.ambientSources).forEach(type => {
            this.stopAmbient(type);
        });
    },

    /**
     * Play achievement sound
     */
    playAchievement() {
        this.init();
        this.resume();
        
        const now = this.context.currentTime;
        
        // Fanfare sound
        const notes = [
            { freq: 523.25, time: 0, duration: 0.15 },
            { freq: 659.25, time: 0.1, duration: 0.15 },
            { freq: 783.99, time: 0.2, duration: 0.15 },
            { freq: 1046.50, time: 0.3, duration: 0.4 }
        ];
        
        notes.forEach(note => {
            const oscillator = this.context.createOscillator();
            const gainNode = this.context.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.masterGain);
            
            oscillator.frequency.value = note.freq;
            oscillator.type = 'triangle';
            
            const startTime = now + note.time;
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
            gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + note.duration);
            
            oscillator.start(startTime);
            oscillator.stop(startTime + note.duration + 0.1);
        });
    },

    /**
     * Play button click sound
     */
    playClick() {
        if (!this.context) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        oscillator.frequency.value = 400;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.05);
        
        oscillator.start();
        oscillator.stop(this.context.currentTime + 0.05);
    },

    /**
     * Destroy and cleanup
     */
    destroy() {
        this.stopTicking();
        this.stopAllAmbient();
        if (this.context) {
            this.context.close();
            this.context = null;
        }
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Audio;
}
