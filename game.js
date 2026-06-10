/* =========================================================================
   ANTIGRAVITY: AVENTURA ENTRE ZONAS - LÓGICA Y MOTOR DE JUEGO (VANILLA JS)
   ========================================================================= */

// =========================================================================
// 1. SINTETIZADOR DE AUDIO (WEB AUDIO API)
// =========================================================================
class AudioManager {
    constructor() {
        this.ctx = null;
        this.musicInterval = null;
        this.currentToneIndex = 0;
        this.isMusicPlaying = false;
        this.buffers = {};
    }

    init() {
        if (this.ctx) return;
        // Crear el AudioContext tras la primera interacción del usuario
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        
        // Cargar audios externos de forma asíncrona
        this.loadSound('click', 'assets/audio/click.mp3');
        this.loadSound('move', 'assets/audio/move.mp3');
        this.loadSound('hit', 'assets/audio/hit.mp3');
        this.loadSound('shield', 'assets/audio/shield.mp3');
        this.loadSound('heal', 'assets/audio/heal.mp3');
        this.loadSound('levelup', 'assets/audio/levelup.mp3');
        this.loadSound('death', 'assets/audio/death.mp3');
    }

    async loadSound(name, url) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer);
            this.buffers[name] = audioBuffer;
        } catch (e) {
            // Silencio de error para usar la síntesis procedimental por defecto
            console.log(`[Audio] Usando síntesis procedimental para '${name}' (sin archivo en ${url})`);
        }
    }

    playBuffer(name) {
        if (this.ctx && this.buffers && this.buffers[name]) {
            try {
                let source = this.ctx.createBufferSource();
                source.buffer = this.buffers[name];
                source.connect(this.ctx.destination);
                source.start(0);
                return true;
            } catch (err) {
                console.error(`Error al reproducir audio ${name}:`, err);
            }
        }
        return false;
    }

    // Efecto de sonido: Click / Hover
    playClick() {
        this.init();
        if (this.playBuffer('click')) return;
        if (!this.ctx) return;
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.08);
    }

    // Efecto de sonido: Movimiento de Ficha (Tirada)
    playMove() {
        this.init();
        if (this.playBuffer('move')) return;
        if (!this.ctx) return;
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.15);

        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
    }

    // Efecto de sonido: Ataque
    playHit() {
        this.init();
        if (this.playBuffer('hit')) return;
        if (!this.ctx) return;
        // Generar ruido para el golpe
        let bufferSize = this.ctx.sampleRate * 0.1; // 100ms
        let buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        let data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        let noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        let filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 600;

        let gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start();
        noise.stop(this.ctx.currentTime + 0.1);
    }

    // Efecto de sonido: Defenderse
    playShield() {
        this.init();
        if (this.playBuffer('shield')) return;
        if (!this.ctx) return;
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(450, this.ctx.currentTime + 0.25);

        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.25);
    }

    // Efecto de sonido: Curación / Compra
    playHeal() {
        this.init();
        if (this.playBuffer('heal')) return;
        if (!this.ctx) return;
        let now = this.ctx.currentTime;
        let notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Arpegio Mayor)

        notes.forEach((freq, idx) => {
            let osc = this.ctx.createOscillator();
            let gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);

            gain.gain.setValueAtTime(0.06, now + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.15);

            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.15);
        });
    }

    // Efecto de sonido: Subida de Nivel / Victoria
    playLevelUp() {
        this.init();
        if (this.playBuffer('levelup')) return;
        if (!this.ctx) return;
        let now = this.ctx.currentTime;
        let notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4 a C6

        notes.forEach((freq, idx) => {
            let osc = this.ctx.createOscillator();
            let gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);

            gain.gain.setValueAtTime(0.08, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.2);

            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.2);
        });
    }

    // Efecto de sonido: Muerte / Derrota
    playDeath() {
        this.init();
        if (this.playBuffer('death')) return;
        if (!this.ctx) return;
        let osc = this.ctx.createOscillator();
        let gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(55, this.ctx.currentTime + 0.8);

        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.8);
    }

    // Música ambiental procedimental continua
    startBackgroundMusic(level) {
        this.init();
        if (!this.ctx) return;
        this.stopBackgroundMusic();
        this.isMusicPlaying = true;

        const musicLevel = ((level - 1) % 5) + 1;

        // Escalas por zona
        let scale = [];
        let waveType = 'sine';
        let tempo = 1000; // ms por nota

        if (musicLevel === 1) {
            // Pentatónica Mayor de Do (Bosque: Tranquilo, natural)
            scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
            waveType = 'sine';
            tempo = 1200;
        } else if (musicLevel === 2) {
            // Pentatónica Menor de La (Cavernas: Misterioso, eco)
            scale = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00];
            waveType = 'triangle';
            tempo = 900;
        } else if (musicLevel === 3) {
            // Escala Locria o Tensiones (Volcán: Hostil, peligro)
            scale = [196.00, 207.65, 233.08, 261.63, 277.18, 311.13, 392.00];
            waveType = 'sawtooth';
            tempo = 700;
        } else if (musicLevel === 4) {
            // Pentatónica de Fa (Ciudadela: Místico, antiguo)
            scale = [174.61, 196.00, 220.00, 261.63, 293.66, 349.23];
            waveType = 'square';
            tempo = 1000;
        } else {
            // Escala Locria espacial (Singularidad: alta tensión)
            scale = [130.81, 138.59, 155.56, 174.61, 185.00, 207.65, 261.63];
            waveType = 'sawtooth';
            tempo = 600;
        }

        const playAmbientNote = () => {
            if (!this.isMusicPlaying || !this.ctx) return;

            // Elegir nota aleatoria de la escala
            let note = scale[Math.floor(Math.random() * scale.length)];
            
            let osc = this.ctx.createOscillator();
            let gain = this.ctx.createGain();
            let delay = this.ctx.createDelay();
            let feedback = this.ctx.createGain();

            osc.type = waveType;
            osc.frequency.setValueAtTime(note, this.ctx.currentTime);

            // Suavizar nota
            let noteVolume = 0.03;
            if (musicLevel === 3) noteVolume = 0.02;
            if (musicLevel === 4) noteVolume = 0.012; // Muy suave para la onda cuadrada
            if (musicLevel === 5 || musicLevel > 5) noteVolume = 0.015; // Suave para sawtooth espacial

            gain.gain.setValueAtTime(0, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(noteVolume, this.ctx.currentTime + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + (tempo / 1000) * 0.95);

            // Efecto de eco para cuevas/bosques
            delay.delayTime.value = 0.3;
            feedback.gain.value = 0.4;

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            // Conectar eco
            gain.connect(delay);
            delay.connect(feedback);
            feedback.connect(delay);
            delay.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + (tempo / 1000));
        };

        playAmbientNote();
        this.musicInterval = setInterval(playAmbientNote, tempo);
    }

    stopBackgroundMusic() {
        this.isMusicPlaying = false;
        if (this.musicInterval) {
            clearInterval(this.musicInterval);
            this.musicInterval = null;
        }
    }
}

const audio = new AudioManager();

// =========================================================================
// 2. CONFIGURACIÓN DE CLASES DE PERSONAJES
// =========================================================================
const CHARACTER_CLASSES = {
    guerrero: {
        id: 'guerrero',
        name: 'Guerrero',
        icon: '🛡️',
        description: 'Especialista defensivo. Cuenta con una gran cantidad de vida y una armadura de placas para mitigar daños.',
        maxHp: 100,
        atk: 10,
        def: 5,
        crit: 10,
        eva: 2,
        lck: 10,
        gold: 10,
        cost: 0,
        unlocked: true,
        bgClass: 'class-warrior'
    },
    ladron: {
        id: 'ladron',
        name: 'Ladrón',
        icon: '🗡️',
        description: 'Ágil y oportunista. Empieza con mayor cantidad de oro e inflige daño letal rápidamente, aunque su armadura es ligera.',
        maxHp: 80,
        atk: 12,
        def: 2,
        crit: 25,
        eva: 8,
        lck: 20,
        gold: 30,
        cost: 0,
        unlocked: true,
        bgClass: 'class-thief'
    },
    mago: {
        id: 'mago',
        name: 'Mago',
        icon: '🔮',
        description: 'Devastación arcana. Sus hechizos infligen un tremendo daño, pero su fragilidad física le hace vulnerable a golpes directos.',
        maxHp: 70,
        atk: 16,
        def: 1,
        crit: 20,
        eva: 4,
        lck: 12,
        gold: 15,
        cost: 60,
        unlocked: false,
        bgClass: 'class-mage'
    },
    elfo: {
        id: 'elfo',
        name: 'Elfo',
        icon: '🏹',
        description: 'Vigilante forestal. Habilidades equilibradas con una regeneración leve y gran destreza en combate a distancia.',
        maxHp: 85,
        atk: 11,
        def: 3,
        crit: 15,
        eva: 12,
        lck: 15,
        gold: 15,
        cost: 120,
        unlocked: false,
        bgClass: 'class-elf'
    },
    enano: {
        id: 'enano',
        name: 'Enano',
        icon: '🪓',
        description: 'Firmeza de la montaña. Posee el HP más elevado de todos los roles y alta resistencia a impactos brutales.',
        maxHp: 120,
        atk: 8,
        def: 6,
        crit: 5,
        eva: 2,
        lck: 8,
        gold: 10,
        cost: 180,
        unlocked: false,
        bgClass: 'class-dwarf'
    },
    bardo: {
        id: 'bardo',
        name: 'Bardo',
        icon: '🪕',
        description: 'Viajero carismático. Manipula el destino, consigue mejores precios en las tiendas y posee modificadores versátiles.',
        maxHp: 90,
        atk: 9,
        def: 3,
        crit: 15,
        eva: 6,
        lck: 30,
        gold: 25,
        cost: 240,
        unlocked: false,
        bgClass: 'class-bard'
    }
};

// =========================================================================
// 3. CONFIGURACIÓN DE MEJORAS DE CAMPAMENTO (META-PROGRESIÓN)
// =========================================================================
const CAMP_UPGRADES = {
    hp: {
        id: 'hp',
        name: 'Constitución Rúnica',
        icon: '❤️',
        desc: 'Aumenta permanentemente el HP máximo inicial de tus personajes en +5.',
        maxLevel: 5,
        baseCost: 30,
        costMultiplier: 1.6,
        effectPerLevel: 5
    },
    gold: {
        id: 'gold',
        name: 'Monedero del Vacío',
        icon: '🪙',
        desc: 'Comienza cada aventura (run) con +5 monedas de oro iniciales por nivel.',
        maxLevel: 5,
        baseCost: 25,
        costMultiplier: 1.5,
        effectPerLevel: 5
    },
    atk: {
        id: 'atk',
        name: 'Entrenamiento Militar',
        icon: '⚔️',
        desc: 'Aumenta el daño base inicial de ataque de todas las clases en +1.',
        maxLevel: 3,
        baseCost: 50,
        costMultiplier: 1.8,
        effectPerLevel: 1
    },
    crit: {
        id: 'crit',
        name: 'Foco Crítico',
        icon: '⚡',
        desc: 'Aumenta permanentemente la probabilidad de crítico inicial en +2% por nivel.',
        maxLevel: 5,
        baseCost: 40,
        costMultiplier: 1.5,
        effectPerLevel: 2
    },
    eva: {
        id: 'eva',
        name: 'Reflejos Gravitatorios',
        icon: '💨',
        desc: 'Aumenta permanentemente la probabilidad de evasión inicial en +1% por nivel.',
        maxLevel: 5,
        baseCost: 40,
        costMultiplier: 1.5,
        effectPerLevel: 1
    },
    lck: {
        id: 'lck',
        name: 'Suerte Celestial',
        icon: '🍀',
        desc: 'Aumenta permanentemente la suerte inicial de todas las clases en +2 por nivel.',
        maxLevel: 5,
        baseCost: 30,
        costMultiplier: 1.4,
        effectPerLevel: 2
    }
};

// =========================================================================
// 3.5 BASE DE DATOS DE EQUIPAMIENTO
// =========================================================================
const EQUIPMENT_DATABASE = {
    weapons: [
        // COMMON
        { id: 'espada_hierro', name: 'Espada de Hierro', type: 'weapon', rarity: 'common', allowedClasses: ['guerrero', 'enano'], stats: { atk: 4 }, icon: '🗡️' },
        { id: 'daga_cobre', name: 'Daga de Cobre', type: 'weapon', rarity: 'common', allowedClasses: ['ladron', 'elfo'], stats: { atk: 3, crit: 5 }, icon: '🔪' },
        { id: 'vara_aprendiz', name: 'Vara de Aprendiz', type: 'weapon', rarity: 'common', allowedClasses: ['mago', 'elfo'], stats: { atk: 5 }, icon: '🪄' },
        { id: 'arco_corto', name: 'Arco Corto', type: 'weapon', rarity: 'common', allowedClasses: ['elfo', 'ladron'], stats: { atk: 3, eva: 1 }, icon: '🏹' },
        { id: 'martillo_piedra', name: 'Martillo de Piedra', type: 'weapon', rarity: 'common', allowedClasses: ['enano', 'guerrero'], stats: { atk: 4 }, icon: '🔨' },
        { id: 'laud_madera', name: 'Laúd de Madera', type: 'weapon', rarity: 'common', allowedClasses: ['bardo', 'mago'], stats: { atk: 2, lck: 5 }, icon: '🪕' },
        { id: 'baculo_rustico', name: 'Báculo Rústico', type: 'weapon', rarity: 'common', allowedClasses: ['elfo', 'mago', 'bardo'], stats: { atk: 3, lck: 2 }, icon: '🦯' },
        { id: 'espada_corta', name: 'Espada Corta', type: 'weapon', rarity: 'common', allowedClasses: ['elfo', 'ladron', 'bardo', 'guerrero'], stats: { atk: 3, crit: 3 }, icon: '⚔️' },
        { id: 'lanza_caza', name: 'Lanza de Caza', type: 'weapon', rarity: 'common', allowedClasses: ['guerrero', 'elfo', 'enano'], stats: { atk: 3, lck: 3 }, icon: '🔱' },
        { id: 'maza_cobre', name: 'Maza de Cobre', type: 'weapon', rarity: 'common', allowedClasses: ['guerrero', 'enano'], stats: { atk: 4 }, icon: '🏏' },
        { id: 'arco_reforzado', name: 'Arco Reforzado', type: 'weapon', rarity: 'common', allowedClasses: ['elfo', 'ladron'], stats: { atk: 4, eva: 1 }, icon: '🏹' },

        // RARE
        { id: 'mandoble_acero', name: 'Mandoble de Acero', type: 'weapon', rarity: 'rare', allowedClasses: ['guerrero', 'enano'], stats: { atk: 8 }, icon: '⚔️' },
        { id: 'estilete_afilado', name: 'Estilete Afilado', type: 'weapon', rarity: 'rare', allowedClasses: ['ladron'], stats: { atk: 6, crit: 10 }, icon: '🗡️' },
        { id: 'cetro_runico', name: 'Cetro Rúnico', type: 'weapon', rarity: 'rare', allowedClasses: ['mago'], stats: { atk: 9 }, icon: '🔮' },
        { id: 'arco_compuesto', name: 'Arco Compuesto', type: 'weapon', rarity: 'rare', allowedClasses: ['elfo'], stats: { atk: 6, eva: 2 }, icon: '🏹' },
        { id: 'pico_montana', name: 'Pico de la Montaña', type: 'weapon', rarity: 'rare', allowedClasses: ['enano'], stats: { atk: 7, def: 2 }, icon: '⛏️' },
        { id: 'laud_armonico', name: 'Laúd Armónico', type: 'weapon', rarity: 'rare', allowedClasses: ['bardo'], stats: { atk: 5, lck: 10 }, icon: '🪕' },
        { id: 'baculo_sabio', name: 'Báculo de Sabio', type: 'weapon', rarity: 'rare', allowedClasses: ['elfo', 'mago', 'bardo'], stats: { atk: 7, lck: 5 }, icon: '🦯' },
        { id: 'sable_veloz', name: 'Sable Veloz', type: 'weapon', rarity: 'rare', allowedClasses: ['elfo', 'ladron', 'bardo'], stats: { atk: 6, crit: 6, eva: 1 }, icon: '⚔️' },
        { id: 'espada_cristal', name: 'Espada de Cristal', type: 'weapon', rarity: 'rare', allowedClasses: ['elfo', 'ladron', 'bardo', 'guerrero'], stats: { atk: 8, crit: 4 }, icon: '🔮' },
        { id: 'lanza_flamigera', name: 'Lanza Flamígera', type: 'weapon', rarity: 'rare', allowedClasses: ['guerrero', 'elfo', 'enano'], stats: { atk: 8, crit: 2 }, icon: '🔥' },

        // EPIC
        { id: 'filo_obsidiana', name: 'Filo de Obsidiana', type: 'weapon', rarity: 'epic', allowedClasses: ['guerrero', 'enano'], stats: { atk: 14, crit: 5 }, icon: '🖤' },
        { id: 'daga_venenosa', name: 'Daga Sombría Venenosa', type: 'weapon', rarity: 'epic', allowedClasses: ['ladron'], stats: { atk: 10, crit: 15, lck: 5 }, icon: '🧪' },
        { id: 'bastón_tempestad', name: 'Bastón de la Tempestad', type: 'weapon', rarity: 'epic', allowedClasses: ['mago'], stats: { atk: 16 }, icon: '⚡' },
        { id: 'arco_elven', name: 'Gran Arco de los Elfos', type: 'weapon', rarity: 'epic', allowedClasses: ['elfo'], stats: { atk: 11, eva: 5, crit: 5 }, icon: '🏹' },
        { id: 'martillo_runico', name: 'Martillo Rúnico Pesado', type: 'weapon', rarity: 'epic', allowedClasses: ['enano'], stats: { atk: 13, def: 4 }, icon: '🔨' },
        { id: 'laud_cristal', name: 'Laúd de Cristal Resonante', type: 'weapon', rarity: 'epic', allowedClasses: ['bardo'], stats: { atk: 9, lck: 18, crit: 5 }, icon: '🪕' },
        { id: 'baculo_elemental', name: 'Báculo Elemental Pulsante', type: 'weapon', rarity: 'epic', allowedClasses: ['elfo', 'mago', 'bardo'], stats: { atk: 12, lck: 8 }, icon: '🧙‍♂️' },
        { id: 'bracamarte_destierro', name: 'Bracamarte del Destierro', type: 'weapon', rarity: 'epic', allowedClasses: ['elfo', 'ladron', 'bardo'], stats: { atk: 11, crit: 10 }, icon: '⚔️' },
        { id: 'arpa_hechizada', name: 'Arpa de Canto Hechizado', type: 'weapon', rarity: 'epic', allowedClasses: ['bardo', 'mago'], stats: { atk: 12, lck: 15 }, icon: '🎵' },
        { id: 'hacha_runica', name: 'Hacha de Guerra Rúnica', type: 'weapon', rarity: 'epic', allowedClasses: ['enano', 'guerrero'], stats: { atk: 15, def: 2 }, icon: '🪓' },

        // LEGENDARY
        { id: 'antigravedad_espada', name: 'Cortadora de la Antigravedad', type: 'weapon', rarity: 'legendary', allowedClasses: ['guerrero', 'enano'], stats: { atk: 22, def: 5, crit: 10 }, icon: '🌀' },
        { id: 'colera_vacio', name: 'Daga Cólera del Vacío', type: 'weapon', rarity: 'legendary', allowedClasses: ['ladron'], stats: { atk: 18, crit: 25, eva: 5 }, icon: '🌌' },
        { id: 'infinito_baculo', name: 'Báculo de la Eternidad', type: 'weapon', rarity: 'legendary', allowedClasses: ['mago'], stats: { atk: 25, lck: 15, maxHp: 15 }, icon: '🌀' },
        { id: 'viento_arco', name: 'Arco del Viento Estelar', type: 'weapon', rarity: 'legendary', allowedClasses: ['elfo'], stats: { atk: 18, eva: 7, crit: 15 }, icon: '🏹' },
        { id: 'rompeforjas', name: 'Aplastador Rompeforjas', type: 'weapon', rarity: 'legendary', allowedClasses: ['enano'], stats: { atk: 20, def: 10, maxHp: 25 }, icon: '🪓' },
        { id: 'laud_divino', name: 'Laúd de la Armonía Divina', type: 'weapon', rarity: 'legendary', allowedClasses: ['bardo'], stats: { atk: 15, lck: 25, crit: 15 }, icon: '️' },
        { id: 'baculo_cosmos', name: 'Báculo de la Singularidad', type: 'weapon', rarity: 'legendary', allowedClasses: ['elfo', 'mago', 'bardo'], stats: { atk: 20, lck: 15, crit: 10 }, icon: '🌌' },
        { id: 'espada_cosmos', name: 'Hoja del Horizonte de Sucesos', type: 'weapon', rarity: 'legendary', allowedClasses: ['elfo', 'ladron', 'bardo'], stats: { atk: 18, crit: 15, eva: 5 }, icon: '☄️' },
        { id: 'hoja_tempestad', name: 'Hoja de la Tempestad', type: 'weapon', rarity: 'legendary', allowedClasses: ['elfo', 'ladron', 'guerrero'], stats: { atk: 22, crit: 18, eva: 4 }, icon: '⚡' },
        { id: 'cetro_nova', name: 'Cetro de Nova Estelar', type: 'weapon', rarity: 'legendary', allowedClasses: ['mago', 'bardo'], stats: { atk: 24, lck: 20 }, icon: '🌟' }
    ],
    armors: [
        // COMMON
        { id: 'armadura_cuero', name: 'Jubón de Cuero', type: 'armor', rarity: 'common', allowedClasses: ['ladron', 'bardo'], stats: { def: 2, eva: 1 }, icon: '🧥' },
        { id: 'cota_malla', name: 'Cota de Malla Simple', type: 'armor', rarity: 'common', allowedClasses: ['guerrero', 'enano'], stats: { def: 3 }, icon: '⛓️' },
        { id: 'toga_novicio', name: 'Toga de Novicio', type: 'armor', rarity: 'common', allowedClasses: ['mago'], stats: { def: 1, maxHp: 5 }, icon: '👘' },
        { id: 'armadura_hojas', name: 'Armadura de Hojas', type: 'armor', rarity: 'common', allowedClasses: ['elfo'], stats: { def: 2, eva: 1 }, icon: '🍂' },
        { id: 'placa_pesada', name: 'Placa Pesada de Guerrero', type: 'armor', rarity: 'common', allowedClasses: ['guerrero'], stats: { def: 4 }, icon: '🛡️' },
        { id: 'capa_sombras', name: 'Capa de Sombras del Ladrón', type: 'armor', rarity: 'common', allowedClasses: ['ladron'], stats: { def: 1, eva: 2 }, icon: '👤' },
        { id: 'toga_arcana', name: 'Toga Arcana de Mago', type: 'armor', rarity: 'common', allowedClasses: ['mago'], stats: { def: 1, maxHp: 10 }, icon: '🔮' },
        { id: 'coraza_monte', name: 'Coraza del Monte de Enano', type: 'armor', rarity: 'common', allowedClasses: ['enano'], stats: { def: 4, maxHp: 10 }, icon: '⛰️' },
        { id: 'jubon_trovador', name: 'Jubón de Trovador de Bardo', type: 'armor', rarity: 'common', allowedClasses: ['bardo'], stats: { def: 2, lck: 3 }, icon: '👚' },
        { id: 'manto_lana', name: 'Manto de Lana Cómoda', type: 'armor', rarity: 'common', allowedClasses: ['mago', 'bardo'], stats: { def: 1, maxHp: 8 }, icon: '🧥' },
        { id: 'capa_viajero', name: 'Capa de Viajero Silencioso', type: 'armor', rarity: 'common', allowedClasses: ['elfo', 'ladron'], stats: { def: 2, eva: 1 }, icon: '🧣' },

        // RARE
        { id: 'cota_escamas', name: 'Cota de Escamas Raras', type: 'armor', rarity: 'rare', allowedClasses: ['guerrero', 'enano'], stats: { def: 5, maxHp: 15 }, icon: '🛡️' },
        { id: 'cuero_reforzado', name: 'Cuero Reforzado de Ladrón', type: 'armor', rarity: 'rare', allowedClasses: ['ladron'], stats: { def: 3, eva: 3 }, icon: '🧥' },
        { id: 'toga_estelar', name: 'Toga Estelar de Mago', type: 'armor', rarity: 'rare', allowedClasses: ['mago'], stats: { def: 2, maxHp: 20 }, icon: '🧙' },
        { id: 'armadura_silvestre', name: 'Armadura Silvestre de Elfo', type: 'armor', rarity: 'rare', allowedClasses: ['elfo'], stats: { def: 3, eva: 3 }, icon: '🍃' },
        { id: 'placa_templaria', name: 'Placa Templaria de Guerrero', type: 'armor', rarity: 'rare', allowedClasses: ['guerrero'], stats: { def: 6, maxHp: 10 }, icon: '🛡️' },
        { id: 'coraza_granito', name: 'Coraza de Granito de Enano', type: 'armor', rarity: 'rare', allowedClasses: ['enano'], stats: { def: 6, maxHp: 20 }, icon: '🧱' },
        { id: 'capa_trovador', name: 'Capa Armónica de Bardo', type: 'armor', rarity: 'rare', allowedClasses: ['bardo'], stats: { def: 3, lck: 8 }, icon: '🧣' },
        { id: 'armadura_bronce', name: 'Armadura de Bronce Estriado', type: 'armor', rarity: 'rare', allowedClasses: ['guerrero', 'enano'], stats: { def: 5, maxHp: 10 }, icon: '🛡️' },
        { id: 'vestido_luz_estelar', name: 'Vestido de Luz Estelar', type: 'armor', rarity: 'rare', allowedClasses: ['mago', 'elfo', 'bardo'], stats: { def: 3, maxHp: 15, lck: 5 }, icon: '👗' },

        // EPIC
        { id: 'placa_mithril', name: 'Coraza de Mithril Brillante', type: 'armor', rarity: 'epic', allowedClasses: ['guerrero', 'enano'], stats: { def: 8, maxHp: 25, eva: 2 }, icon: '✨' },
        { id: 'capa_asesino', name: 'Capa del Asesino de Ladrón', type: 'armor', rarity: 'epic', allowedClasses: ['ladron'], stats: { def: 4, eva: 5, crit: 5 }, icon: '🦇' },
        { id: 'toga_sabio', name: 'Manto del Sabio de Mago', type: 'armor', rarity: 'epic', allowedClasses: ['mago'], stats: { def: 3, maxHp: 35, lck: 5 }, icon: '🎓' },
        { id: 'armadura_sauce', name: 'Vestidura del Sauce Sagrado de Elfo', type: 'armor', rarity: 'epic', allowedClasses: ['elfo'], stats: { def: 4, eva: 6, maxHp: 15 }, icon: '🪵' },
        { id: 'placa_bastion', name: 'Placa Bastión de Guerrero', type: 'armor', rarity: 'epic', allowedClasses: ['guerrero'], stats: { def: 9, maxHp: 20 }, icon: '🛡️' },
        { id: 'coraza_obsidiana', name: 'Coraza de Obsidiana de Enano', type: 'armor', rarity: 'epic', allowedClasses: ['enano'], stats: { def: 8, maxHp: 30 }, icon: '🌋' },
        { id: 'jubon_bufon', name: 'Jubón de Bufón del Destino de Bardo', type: 'armor', rarity: 'epic', allowedClasses: ['bardo'], stats: { def: 4, lck: 15, eva: 2 }, icon: '🎪' },
        { id: 'jubon_sombras', name: 'Jubón de Cuero de Sombras', type: 'armor', rarity: 'epic', allowedClasses: ['ladron', 'elfo'], stats: { def: 5, eva: 3, crit: 5 }, icon: '🖤' },
        { id: 'coraza_glaciar', name: 'Coraza de Placas Glaciares', type: 'armor', rarity: 'epic', allowedClasses: ['guerrero', 'enano'], stats: { def: 10, maxHp: 20 }, icon: '❄️' },

        // LEGENDARY
        { id: 'placa_antigravedad', name: 'Placa Singular de la Antigravedad', type: 'armor', rarity: 'legendary', allowedClasses: ['guerrero'], stats: { def: 12, maxHp: 40, crit: 5 }, icon: '🌀' },
        { id: 'manto_vacio', name: 'Manto de Sombras del Vacío', type: 'armor', rarity: 'legendary', allowedClasses: ['ladron'], stats: { def: 6, eva: 9, crit: 10 }, icon: '🌌' },
        { id: 'toga_infinito', name: 'Toga del Infinito Cósmico', type: 'armor', rarity: 'legendary', allowedClasses: ['mago'], stats: { def: 5, maxHp: 60, lck: 10 }, icon: '🌌' },
        { id: 'armadura_valkiria', name: 'Armadura Celeste del Viento', type: 'armor', rarity: 'legendary', allowedClasses: ['elfo'], stats: { def: 7, eva: 7, maxHp: 30 }, icon: '🕊️' },
        { id: 'cuirass_coloso', name: 'Coraza del Coloso de Enano', type: 'armor', rarity: 'legendary', allowedClasses: ['enano'], stats: { def: 12, maxHp: 65 }, icon: '⛰️' },
        { id: 'traje_leyenda', name: 'Traje de Leyenda Eterna de Bardo', type: 'armor', rarity: 'legendary', allowedClasses: ['bardo'], stats: { def: 6, lck: 25, eva: 5 }, icon: '🎭' },
        { id: 'manto_avatar', name: 'Manto del Avatar de la Tierra', type: 'armor', rarity: 'legendary', allowedClasses: ['mago', 'elfo', 'bardo'], stats: { def: 8, maxHp: 40, lck: 15 }, icon: '🌍' },
        { id: 'coraza_eternidad', name: 'Coraza de Placas de la Eternidad', type: 'armor', rarity: 'legendary', allowedClasses: ['guerrero', 'enano'], stats: { def: 14, maxHp: 50 }, icon: '🛡️' }
    ]
};

function getCompatibleEquipment(type, classId, rarity = null) {
    const pool = EQUIPMENT_DATABASE[type + 's'];
    let filtered = pool.filter(item => item.allowedClasses.includes(classId));
    if (rarity) {
        filtered = filtered.filter(item => item.rarity === rarity);
    }
    return filtered;
}

function equipItem(item) {
    const run = GameState.currentRun;
    if (!run || !run.active) return;

    const slot = item.type; // 'weapon' or 'armor'
    const oldItem = slot === 'weapon' ? run.equippedWeapon : run.equippedArmor;

    if (oldItem) {
        unequipItem(slot);
    }

    if (slot === 'weapon') {
        run.equippedWeapon = item;
    } else {
        run.equippedArmor = item;
    }

    if (item.stats) {
        if (item.stats.atk) run.atk += item.stats.atk;
        if (item.stats.def) run.def += item.stats.def;
        if (item.stats.crit) run.crit = (run.crit || 0) + item.stats.crit;
        if (item.stats.eva) run.eva = (run.eva || 0) + item.stats.eva;
        if (item.stats.lck) run.lck = (run.lck || 0) + item.stats.lck;
        if (item.stats.maxHp) {
            run.maxHp += item.stats.maxHp;
            run.hp += item.stats.maxHp;
        }
    }

    if (run.voidBet) {
        run.def = 0;
    }

    updateEquipmentSlotUI(slot);
    updateGameHUD();
}

function unequipItem(slot) {
    const run = GameState.currentRun;
    if (!run || !run.active) return;

    const item = slot === 'weapon' ? run.equippedWeapon : run.equippedArmor;
    if (!item) return;

    if (item.stats) {
        if (item.stats.atk) run.atk = Math.max(0, run.atk - item.stats.atk);
        if (item.stats.def) run.def = Math.max(0, run.def - item.stats.def);
        if (item.stats.crit) run.crit = Math.max(0, (run.crit || 0) - item.stats.crit);
        if (item.stats.eva) run.eva = Math.max(0, (run.eva || 0) - item.stats.eva);
        if (item.stats.lck) run.lck = Math.max(0, (run.lck || 0) - item.stats.lck);
        if (item.stats.maxHp) {
            run.maxHp = Math.max(1, run.maxHp - item.stats.maxHp);
            run.hp = Math.min(run.hp, run.maxHp);
        }
    }

    if (slot === 'weapon') {
        run.equippedWeapon = null;
    } else {
        run.equippedArmor = null;
    }

    if (run.voidBet) {
        run.def = 0;
    }

    updateEquipmentSlotUI(slot);
    updateGameHUD();
}

function updateEquipmentSlotUI(slot) {
    const run = GameState.currentRun;
    const item = slot === 'weapon' ? run.equippedWeapon : run.equippedArmor;
    
    const nameEl = document.getElementById(`${slot}-slot-name`);
    const statsEl = document.getElementById(`${slot}-slot-stats`);
    const slotEl = document.getElementById(`equip-slot-${slot}`);

    if (item) {
        nameEl.innerText = `${item.icon} ${item.name}`;
        nameEl.style.color = `var(--rarity-${item.rarity})`;
        nameEl.title = item.name;

        const statStrings = [];
        if (item.stats.atk) statStrings.push(`+${item.stats.atk} Atk`);
        if (item.stats.def) statStrings.push(`+${item.stats.def} Def`);
        if (item.stats.crit) statStrings.push(`+${item.stats.crit}% Crit`);
        if (item.stats.eva) statStrings.push(`+${item.stats.eva}% Eva`);
        if (item.stats.lck) statStrings.push(`+${item.stats.lck}% Lck`);
        if (item.stats.maxHp) statStrings.push(`+${item.stats.maxHp} HP`);
        statsEl.innerText = statStrings.join(', ');
        
        slotEl.style.borderColor = `var(--rarity-${item.rarity})`;
        slotEl.style.boxShadow = `0 0 10px var(--rarity-${item.rarity})`;
    } else {
        nameEl.innerText = slot === 'weapon' ? "Sin Arma" : "Sin Armadura";
        nameEl.style.color = "var(--text-muted)";
        statsEl.innerText = "-";
        slotEl.style.borderColor = "var(--border-color)";
        slotEl.style.boxShadow = "none";
    }
}

function openStarterWeaponModal() {
    const run = GameState.currentRun;
    const weaponsContainer = document.getElementById('starter-weapons-container');
    if (!weaponsContainer) return;

    weaponsContainer.innerHTML = '';

    const compatibles = getCompatibleEquipment('weapon', run.characterClass, 'common');
    
    let selected = [];
    const pool = [...compatibles];
    while (selected.length < 3 && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        selected.push(pool.splice(idx, 1)[0]);
    }

    selected.forEach(wpn => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.style.width = '100%';
        btn.style.padding = '1rem';
        btn.style.textAlign = 'left';
        btn.style.display = 'flex';
        btn.style.alignItems = 'center';
        btn.style.justifyContent = 'space-between';
        btn.style.border = '1px solid rgba(255, 255, 255, 0.1)';
        btn.style.borderRadius = '10px';
        btn.style.background = 'rgba(255, 255, 255, 0.02)';
        
        const statStrings = [];
        if (wpn.stats.atk) statStrings.push(`+${wpn.stats.atk} Atk`);
        if (wpn.stats.crit) statStrings.push(`+${wpn.stats.crit}% Crit`);
        if (wpn.stats.eva) statStrings.push(`+${wpn.stats.eva}% Eva`);
        if (wpn.stats.lck) statStrings.push(`+${wpn.stats.lck}% Lck`);

        btn.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="font-size: 1.5rem;">${wpn.icon}</span>
                <div style="display: flex; flex-direction: column;">
                    <strong style="color: #ffffff; font-size: 0.95rem;">${wpn.name}</strong>
                    <span style="font-size: 0.75rem; color: #10b981;">${statStrings.join(', ')}</span>
                </div>
            </div>
            <span style="font-size: 0.7rem; color: var(--text-muted); text-transform: uppercase;">Seleccionar</span>
        `;

        btn.onclick = () => {
            audio.playHeal();
            equipItem(wpn);
            document.getElementById('modal-starter-weapon').classList.remove('active');
            logMessage(`⚔️ Has equipado tu arma inicial: [${wpn.name}]. ¡Que comience la expedición!`, 'loot');
        };

        weaponsContainer.appendChild(btn);
    });

    document.getElementById('modal-starter-weapon').classList.add('active');
}

function getLootRarity(luck) {
    const run = GameState.currentRun;
    const level = (run && run.level) || 1;
    // Cada punto de suerte añade +0.006 al roll de loot
    const luckModifier = (luck || 0) * 0.006;
    // Cada nivel de zona añade +0.04 al roll
    const levelModifier = (level - 1) * 0.04;
    const roll = Math.random() + luckModifier + levelModifier;
    
    if (roll >= 0.96) return 'legendary';
    if (roll >= 0.82) return 'epic';
    if (roll >= 0.55) return 'rare';
    return 'common';
}

function rollRandomEquipment(rarity = null) {
    const run = GameState.currentRun;
    if (!run) return null;

    const actualRarity = rarity || getLootRarity(run.lck);
    const type = Math.random() < 0.5 ? 'weapon' : 'armor';

    let pool = getCompatibleEquipment(type, run.characterClass, actualRarity);

    if (pool.length === 0) {
        pool = getCompatibleEquipment(type, run.characterClass);
    }

    if (pool.length === 0) return null;

    return pool[Math.floor(Math.random() * pool.length)];
}

function triggerRandomEquipmentDrop(forcedRarity = null) {
    const item = rollRandomEquipment(forcedRarity);
    if (item) {
        triggerEquipmentLoot(item);
    }
}

function triggerEquipmentLoot(item) {
    pendingLootItem = item;
    const run = GameState.currentRun;
    
    const currentEquipped = item.type === 'weapon' ? run.equippedWeapon : run.equippedArmor;

    const currentIcon = document.getElementById('loot-current-icon');
    const currentName = document.getElementById('loot-current-name');
    const currentDesc = document.getElementById('loot-current-desc');

    if (currentEquipped) {
        currentIcon.innerText = currentEquipped.icon;
        currentName.innerText = currentEquipped.name;
        currentName.style.color = `var(--rarity-${currentEquipped.rarity})`;
        
        const stats = [];
        for (const [stat, val] of Object.entries(currentEquipped.stats)) {
            stats.push(`+${val} ${stat.toUpperCase()}`);
        }
        currentDesc.innerText = stats.join(', ');
    } else {
        currentIcon.innerText = '❌';
        currentName.innerText = 'Vacío';
        currentName.style.color = 'var(--text-muted)';
        currentDesc.innerText = '-';
    }

    const newCard = document.getElementById('loot-new-card');
    const newIcon = document.getElementById('loot-new-icon');
    const newName = document.getElementById('loot-new-name');
    const newDesc = document.getElementById('loot-new-desc');

    newIcon.innerText = item.icon;
    newName.innerText = item.name;
    newCard.style.borderColor = `var(--rarity-${item.rarity})`;
    newCard.style.boxShadow = `0 0 15px var(--rarity-${item.rarity})`;
    newName.style.color = `var(--rarity-${item.rarity})`;

    const newStats = [];
    for (const [stat, val] of Object.entries(item.stats)) {
        newStats.push(`+${val} ${stat.toUpperCase()}`);
    }
    newDesc.innerText = newStats.join(', ');

    document.getElementById('modal-loot-equip').classList.add('active');
}

// =========================================================================
// 4. POOL DE CARTAS DE DRAFT (MEJORAS EN PARTIDA)
// =========================================================================
const DRAFT_CARDS = [
    // --- COMUNES ---
    { id: 'piel_piedra', name: 'Piel de Piedra', icon: '🪨', rarity: 'common', desc: 'Aumenta tu Defensa base en +2 permanentemente en esta run.', effect: (s) => s.def += 2 },
    { id: 'fuerza_bruta', name: 'Fuerza Bruta', icon: '💪', rarity: 'common', desc: 'Aumenta tu Daño base de ataque en +2 en esta run.', effect: (s) => s.atk += 2 },
    { id: 'botiquin_rapido', name: 'Botiquín Rápido', icon: '🩹', rarity: 'common', desc: 'Aumenta tu HP Máximo en +10 y te cura 25 HP inmediatamente.', effect: (s) => { s.maxHp += 10; s.hp = Math.min(s.maxHp, s.hp + 25); } },
    { id: 'paso_fugaz', name: 'Paso Fugaz', icon: '💨', rarity: 'common', desc: 'Aumenta tu Evasión en +4% en esta run.', effect: (s) => s.eva = (s.eva || 0) + 4 },
    { id: 'precision_optica', name: 'Precisión Óptica', icon: '⚡', rarity: 'common', desc: 'Aumenta tu Probabilidad de Crítico en +8% en esta run.', effect: (s) => s.crit = (s.crit || 0) + 8 },
    { id: 'amuleto_trebol', name: 'Amuleto de Trébol', icon: '🍀', rarity: 'common', desc: 'Aumenta tu Suerte en +8% en esta run.', effect: (s) => s.lck = (s.lck || 0) + 8 },
    
    // --- RARAS ---
    { id: 'espinas_afiladas', name: 'Espinas Afiladas', icon: '🌵', rarity: 'rare', desc: 'Inflige 4 de daño directo al enemigo cada vez que te ataque en combate.', effect: (s) => s.thorns = (s.thorns || 0) + 4 },
    { id: 'meditacion', name: 'Meditación', icon: '🧘', rarity: 'rare', desc: 'Recuperas 4 HP al final de cada turno del combate.', effect: (s) => s.regen = (s.regen || 0) + 4 },
    { id: 'sinergia_robo', name: 'Sinergia de Robo', icon: '💰', rarity: 'rare', desc: 'Ganas +3 monedas de oro extra cada vez que derrotas a un enemigo.', effect: (s) => s.goldBonus = (s.goldBonus || 0) + 3 },
    { id: 'fortuna_vacio', name: 'Fortuna del Vacío', icon: '🍀', rarity: 'rare', desc: 'Aumenta tu Suerte en +15% y consigues +15 monedas de oro instantáneamente.', effect: (s) => { s.lck = (s.lck || 0) + 15; s.gold += 15; } },
    
    // --- ÉPICAS ---
    { id: 'drenaje_vital', name: 'Drenaje Vital', icon: '🧛', rarity: 'epic', desc: 'Te curas un HP equivalente al 20% del daño infligido por tus ataques.', effect: (s) => s.lifesteal = (s.lifesteal || 0) + 0.20 },
    { id: 'furia_salvaje', name: 'Furia Salvaje', icon: '⚡', rarity: 'epic', desc: 'Tus ataques infligen +1 de daño extra por cada 10 de vida que te falte.', effect: (s) => s.rage = true },
    { id: 'escudo_magnetico', name: 'Escudo Magnético', icon: '🧲', rarity: 'epic', desc: 'Comienzas cada combate con un Escudo inicial de 15 puntos.', effect: (s) => s.startShield = (s.startShield || 0) + 15 },
    { id: 'paso_fantasma', name: 'Paso Fantasma', icon: '💨', rarity: 'epic', desc: 'Aumenta tu Evasión en +8% en esta run.', effect: (s) => s.eva = (s.eva || 0) + 8 },
    { id: 'foco_batalla', name: 'Foco de Batalla', icon: '⚡', rarity: 'epic', desc: 'Aumenta tu Probabilidad de Crítico en +15% en esta run.', effect: (s) => s.crit = (s.crit || 0) + 15 },
    
    // --- LEGENDARIAS ---
    { id: 'ataque_igneo', name: 'Ataque Ígneo', icon: '🔥', rarity: 'legendary', desc: 'Tus ataques queman al enemigo, causándole 6 de daño al inicio de sus turnos.', effect: (s) => s.burn = true },
    { id: 'resurreccion_fenix', name: 'Resurrección Fénix', icon: '🐦', rarity: 'legendary', desc: 'Si tu salud llega a 0 en combate, resucitas una vez por run con 40% HP.', effect: (s) => s.revives = (s.revives || 0) + 1 },
    { id: 'toque_midas', name: 'Toque de Midas', icon: '👑', rarity: 'legendary', desc: 'Duplica todo el oro que obtengas en los cofres y combates en esta run.', effect: (s) => s.midas = true },
    
    // --- NUEVAS ADICIONES ---
    { id: 'escudo_espinas', name: 'Escudo de Espinas', icon: '🛡️', rarity: 'rare', desc: 'Cuando te defiendes en combate, infliges 8 de daño directo al enemigo.', effect: (s) => s.defendDamage = (s.defendDamage || 0) + 8 },
    { id: 'crit_explosivo', name: 'Crítico Explosivo', icon: '💥', rarity: 'epic', desc: 'Tus golpes críticos infligen 2.5x de daño en lugar de 2x.', effect: (s) => s.critMult = (s.critMult || 2.0) + 0.5 },
    { id: 'iniciativa_relampago', name: 'Iniciativa Relámpago', icon: '⚡', rarity: 'rare', desc: 'Comienzas cada combate infligiendo 12 de daño directo al enemigo.', effect: (s) => s.startDamage = (s.startDamage || 0) + 12 },
    { id: 'soberano_oro', name: 'Soberano del Oro', icon: '🪙', rarity: 'common', desc: 'Tus ataques infligen +1 de daño extra por cada 15 monedas de oro que poseas.', effect: (s) => s.goldStatScale = true },
    { id: 'sed_sangre', name: 'Sed de Sangre', icon: '🩸', rarity: 'epic', desc: 'Derrotar enemigos aumenta permanentemente tu HP Máximo en +4 y te cura +8 HP.', effect: (s) => s.bloodthirst = true },
    { id: 'especialista_tactico', name: 'Especialista Táctico', icon: '🧠', rarity: 'rare', desc: 'Esquivar un ataque te otorga +10 de Escudo inmediatamente.', effect: (s) => s.evadeShield = true },
    { id: 'monedas_suerte', name: 'Monedas de la Suerte', icon: '🪙', rarity: 'common', desc: 'Aumentas tu probabilidad de crítico en +1% por cada 2 puntos de Suerte que tengas.', effect: (s) => s.luckToCrit = true },
    { id: 'apuesta_vacio', name: 'Apuesta del Vacío', icon: '🃏', rarity: 'legendary', desc: 'Ganas +15 de Ataque y +10% Evasión, pero tu Defensa se reduce a 0 permanentemente.', effect: (s) => { s.atk += 15; s.eva = (s.eva || 0) + 10; s.def = 0; s.voidBet = true; } },

    // --- CARTAS ÚNICAS POR ZONA (Raras y Legendarias) ---
    // Zona 1: Bosque
    { id: 'raices_maderafirme', name: 'Raíces de Maderafirme', icon: '🌳', rarity: 'rare', allowedZones: [1], desc: 'Ganas +4 Defensa base. Además, al inicio de cada combate obtienes +15 de Escudo.', effect: (s) => { s.def += 4; s.startShield = (s.startShield || 0) + 15; } },
    { id: 'furia_naturaleza', name: 'Furia de la Naturaleza', icon: '🍃', rarity: 'legendary', allowedZones: [1], desc: 'Ganas +8 de Daño de ataque base y +15% de Drenaje Vital (Lifesteal) permanentemente.', effect: (s) => { s.atk += 8; s.lifesteal = (s.lifesteal || 0) + 0.15; } },

    // Zona 2: Cavernas
    { id: 'eco_geoda', name: 'Eco de la Geoda', icon: '💎', rarity: 'rare', allowedZones: [2], desc: 'Ganas +3 Defensa y +6% de Evasión permanentemente en esta run.', effect: (s) => { s.def += 3; s.eva = (s.eva || 0) + 6; } },
    { id: 'resonancia_diamante', name: 'Resonancia de Diamante', icon: '💎', rarity: 'legendary', allowedZones: [2], desc: 'Ganas +25% de Probabilidad de Crítico y reduce a la mitad el daño que recibes cuando tu salud baja del 40%.', effect: (s) => { s.crit = (s.crit || 0) + 25; s.diamondResonance = true; } },

    // Zona 3: Volcán
    { id: 'piel_ceniza', name: 'Piel de Ceniza', icon: '🌋', rarity: 'rare', allowedZones: [3], desc: 'Aumenta +30 tu HP Máximo. Además, los enemigos que te ataquen sufren 5 de daño de espinas.', effect: (s) => { s.maxHp += 30; s.hp += 30; s.thorns = (s.thorns || 0) + 5; } },
    { id: 'avatar_igneo', name: 'Avatar del Núcleo Ígneo', icon: '🔥', rarity: 'legendary', allowedZones: [3], desc: 'Tus ataques queman al enemigo (6 daño/turno) y tus golpes críticos infligen +40% de daño adicional (2.4x o 2.9x).', effect: (s) => { s.burn = true; s.critMult = (s.critMult || 2.0) + 0.4; s.atk += 5; } },

    // Zona 4: Ciudadela
    { id: 'sobrecarga_red', name: 'Sobrecarga de Red', icon: '⚡', rarity: 'rare', allowedZones: [4], desc: 'Comienzas cada combate con un Escudo inicial extra de +25 puntos.', effect: (s) => { s.startShield = (s.startShield || 0) + 25; } },
    { id: 'protocolo_centinela', name: 'Protocolo del Centinela', icon: '🤖', rarity: 'legendary', allowedZones: [4], desc: 'Ganas +8 Defensa base. Al iniciar el combate, infliges 20 de daño directo al enemigo.', effect: (s) => { s.def += 8; s.startDamage = (s.startDamage || 0) + 20; } },

    // Zona 5: Singularidad
    { id: 'desplazamiento_cuantico', name: 'Desplazamiento Cuántico', icon: '🌀', rarity: 'rare', allowedZones: [5], desc: 'Ganas +10% de Evasión permanentemente en esta run.', effect: (s) => { s.eva = (s.eva || 0) + 10; } },
    { id: 'genesis_singularidad', name: 'Génesis de Singularidad', icon: '🌌', rarity: 'legendary', allowedZones: [5], desc: 'Ganas +15% de Suerte y +15% de Evasión. Además, resucitas con 50% HP al morir (una vez por run).', effect: (s) => { s.lck = (s.lck || 0) + 15; s.eva = (s.eva || 0) + 15; s.revives = (s.revives || 0) + 1; } }
];

// =========================================================================
// 5. ESTADO GLOBAL DEL JUEGO (GAMESTATE)
// =========================================================================
const GameState = {
    // --- Persistente en Campamento ---
    playerName: "",
    permanentCoins: 0,
    unlockedClasses: ['guerrero', 'ladron'],
    upgrades: { hp: 0, gold: 0, atk: 0, crit: 0, eva: 0, lck: 0 },
    highScores: [],

    // --- Estado de la partida actual (In-Run) ---
    currentRun: {
        active: false,
        characterClass: null,
        level: 1, // 1: Bosque, 2: Cavernas, 3: Volcán
        currentNode: 1, // 1 a 100
        hp: 100,
        maxHp: 100,
        atk: 10,
        def: 5,
        gold: 0,
        xp: 0,
        nextLevelXp: 100,
        levelInRun: 1,
        potions: 1,
        activeCards: [],
        kills: 0,
        nodes: [], // Lista de nodos del mapa activo
        
        // Modificadores de cartas
        thorns: 0,
        regen: 0,
        goldBonus: 0,
        lifesteal: 0,
        rage: false,
        startShield: 0,
        burn: false,
        revives: 0,
        usedRevives: 0,
        midas: false
    },

    // --- Métodos de guardado / carga con LocalStorage ---
    save() {
        const data = {
            playerName: this.playerName,
            permanentCoins: this.permanentCoins,
            unlockedClasses: this.unlockedClasses,
            upgrades: this.upgrades,
            highScores: this.highScores
        };
        localStorage.setItem('antigravity_save_data', JSON.stringify(data));
    },

    load() {
        const raw = localStorage.getItem('antigravity_save_data');
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                this.playerName = parsed.playerName ?? "";
                this.permanentCoins = parsed.permanentCoins ?? 0;
                this.unlockedClasses = parsed.unlockedClasses ?? ['guerrero', 'ladron'];
                this.upgrades = Object.assign({ hp: 0, gold: 0, atk: 0, crit: 0, eva: 0, lck: 0 }, parsed.upgrades);
                this.highScores = parsed.highScores ?? [];
            } catch (e) {
                console.error("Error cargando datos de localStorage:", e);
            }
        }
    }
};

// Calcular posición Y absoluta en base a yFraction y altura del viewport
function getNodeY(node, viewportHeight) {
    const centerY = viewportHeight / 2;
    const maxOffset = Math.max(50, centerY - 45); // 45px de margen
    const rawY = centerY + node.yFraction * maxOffset;
    // Clampear para no tocar los bordes del visor
    return Math.round(Math.max(30, Math.min(viewportHeight - 30, rawY)));
}

// =========================================================================
// 6. GENERADOR DE CAMINOS PROCEDURALES
// =========================================================================
function generateNodesForLevel(level) {
    const nodes = [];
    const seed = Date.now() + level * 100;
    
    // Función de aleatoriedad determinista/sembrada para Y orgánico
    let randomCount = seed;
    function seededRandom() {
        let x = Math.sin(randomCount++) * 10000;
        return x - Math.floor(x);
    }

    const levelIndex = ((level - 1) % 5) + 1;

    for (let i = 1; i <= 100; i++) {
        // Calcular coordenada X de forma lineal con espaciado constante
        const x = 80 + (i - 1) * 41.5;
        let yFraction = 0;

        // Calcular Y fraccional (entre -1 y 1) para escalarse dinámicamente según la altura de la pantalla
        if (levelIndex === 1) {
            // Nivel 1: Bosque -> Ondas sinusoidales suaves ("S" curve)
            yFraction = Math.sin((i - 1) * 0.25) * 0.8 + Math.cos((i - 1) * 0.1) * 0.2;
        } else if (levelIndex === 2) {
            // Nivel 2: Cavernas -> Loops y espirales (bucles dinámicos)
            yFraction = Math.sin((i - 1) * 0.6) * 0.65 + Math.cos((i - 1) * 0.35) * 0.35;
        } else if (levelIndex === 3) {
            // Nivel 3: Volcán -> Jagged/Zig-Zag agresivo (grietas y picos escarpados)
            const baseWave = Math.sin((i - 1) * 0.4) * 0.5;
            const jitter = (seededRandom() - 0.5) * 0.95;
            yFraction = Math.max(-1, Math.min(1, baseWave + jitter));
        } else if (levelIndex === 4) {
            // Nivel 4: Ciudadela -> Pasos de escalera
            const steps = Math.floor((i - 1) / 8);
            yFraction = Math.sin(steps * 1.5) * 0.7;
        } else {
            // Nivel 5: Singularidad -> Órbita colapsando en espiral
            const decay = (100 - i) / 100;
            yFraction = Math.sin((i - 1) * 0.8) * 0.85 * decay;
        }

        // Asignar el tipo de Nodo aleatoriamente
        let type = 'path'; // Blanco
        let tooltip = 'Camino Seguro';

        if (i === 1) {
            type = 'start';
            tooltip = 'Punto de Inicio';
        } else if (i === 100) {
            type = 'boss';
            const isLastLevel = (selectedGameMode === 'classic' && level === 3) || (selectedGameMode === 'full' && level === 5);
            const isInfiniteBoss = (selectedGameMode === 'infinite' && level % 3 === 0);
            tooltip = isLastLevel ? '¡JEFE FINAL: NÉMESIS!' : (isInfiniteBoss ? '¡JEFE: CUSTODIO DEL PORTAL!' : 'Portal de Zona');
        } else {
            const rand = seededRandom();
            if (rand < 0.50) {
                type = 'path';
                tooltip = 'Sendero Tranquilo';
            } else if (rand < 0.75) {
                type = 'combat'; // Rojo
                tooltip = '¡Peligro: Combate!';
            } else if (rand < 0.90) {
                type = 'event'; // Amarillo
                tooltip = 'Anomalía Extraña';
            } else {
                type = 'shop'; // Verde
                tooltip = 'Tienda del Mercader';
            }
        }

        nodes.push({ id: i, x: Math.round(x), yFraction, type, tooltip });
    }
    return nodes;
}

// Dibujar las líneas SVG dinámicas de unión (ajustando Y dinámicamente)
function drawPathConnections(nodes, level) {
    const svg = document.getElementById('map-svg');
    svg.innerHTML = ''; // Limpiar SVG anterior

    const viewport = document.getElementById('map-viewport');
    const viewportHeight = viewport && viewport.clientHeight > 100 ? viewport.clientHeight : 450;

    const pathElement = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const pathVisited = document.createElementNS('http://www.w3.org/2000/svg', 'path');

    let dString = '';
    let dVisitedString = '';

    const activeNode = GameState.currentRun.currentNode;

    nodes.forEach((node, index) => {
        const nodeY = getNodeY(node, viewportHeight);
        const cmd = index === 0 ? 'M' : 'L';
        dString += `${cmd} ${node.x} ${nodeY} `;
        
        if (node.id <= activeNode) {
            dVisitedString += `${cmd} ${node.x} ${nodeY} `;
        }
    });

    // Línea base del camino entero
    pathElement.setAttribute('d', dString);
    pathElement.setAttribute('class', 'route-line');
    svg.appendChild(pathElement);

    // Línea de camino visitado (brillante con neón)
    if (dVisitedString !== '') {
        pathVisited.setAttribute('d', dVisitedString);
        pathVisited.setAttribute('class', 'route-line-visited');
        svg.appendChild(pathVisited);
    }
}

// Renderizar nodos como divs absolutos (ajustando Y dinámicamente)
function renderNodesOnMap(nodes) {
    const container = document.getElementById('nodes-layer');
    container.innerHTML = '';

    const viewport = document.getElementById('map-viewport');
    const viewportHeight = viewport && viewport.clientHeight > 100 ? viewport.clientHeight : 450;
    const currentNode = GameState.currentRun.currentNode;

    nodes.forEach((node) => {
        const nodeY = getNodeY(node, viewportHeight);
        const div = document.createElement('div');
        div.className = `node node-type-${node.type}`;
        div.style.left = `${node.x}px`;
        div.style.top = `${nodeY}px`;
        div.innerHTML = node.id;
        div.setAttribute('data-tooltip', `${node.id}. ${node.tooltip}`);

        // Determinar estado de revelado (Niebla de guerra)
        // Se revelan el nodo actual y los 5 nodos siguientes
        if (node.id <= currentNode + 5) {
            div.classList.add('revealed');
        } else {
            div.classList.add('locked');
        }

        // Marcar nodos ya superados
        if (node.id < currentNode) {
            div.classList.add('visited');
        }

        container.appendChild(div);
    });
}

// =========================================================================
// 7. FLUJO DE PANTALLAS Y MENÚS
// =========================================================================
// Mostrar notificación Toast
function showToast(message) {
    let toast = document.getElementById('custom-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'custom-toast';
        toast.className = 'toast-notification';
        document.getElementById('app-container').appendChild(toast);
    }
    toast.innerHTML = `<span>🔔</span> <span>${message}</span>`;
    toast.classList.remove('show');
    // Forzar reflow para reiniciar la animación
    void toast.offsetWidth;
    toast.classList.add('show');
    
    // Sonido de click suave
    audio.playClick();

    if (window.toastTimeout) {
        clearTimeout(window.toastTimeout);
    }
    window.toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function showScreen(screenId) {
    const targetScreen = document.getElementById(screenId);
    if (!targetScreen) {
        console.error(`La pantalla con ID '${screenId}' no existe en el DOM.`);
        return;
    }

    document.querySelectorAll('.screen').forEach(scr => scr.classList.remove('active'));
    targetScreen.classList.add('active');
    
    // Gestión del audio
    if (screenId === 'screen-game') {
        audio.startBackgroundMusic(GameState.currentRun.level);
    } else {
        audio.stopBackgroundMusic();
    }

    // Actualizar datos según la pantalla
    if (screenId === 'screen-camp') {
        renderCamp();
    } else if (screenId === 'screen-upgrades') {
        renderUpgradesShop();
    } else if (screenId === 'screen-leaderboard') {
        renderLeaderboard();
        startLeaderboardTimer();
    } else if (screenId === 'screen-hero-select') {
        renderHeroSelection();
    }

    if (screenId !== 'screen-leaderboard') {
        stopLeaderboardTimer();
    }
}

// Renderizar campamento base (Menu principal)
function renderCamp() {
    // Mostrar nombre del jugador y monedas permanentes
    document.getElementById('camp-player-name').innerText = GameState.playerName || "Viajero";
    document.getElementById('camp-permanent-coins').innerText = GameState.permanentCoins;
}

// Renderizar la tienda y reclutamiento del campamento
function renderUpgradesShop() {
    // Monedas en la tienda
    const shopCoins = document.getElementById('shop-permanent-coins');
    if (shopCoins) shopCoins.innerText = GameState.permanentCoins;

    // Renderizar clases para desbloquear
    const classesContainer = document.getElementById('classes-list');
    classesContainer.innerHTML = '';

    let defaultSelect = null;

    Object.values(CHARACTER_CLASSES).forEach(cls => {
        const isUnlocked = GameState.unlockedClasses.includes(cls.id);
        const div = document.createElement('div');
        div.className = `class-item ${isUnlocked ? '' : 'locked'}`;
        
        if (isUnlocked && !defaultSelect) {
            defaultSelect = cls.id;
        }

        div.innerHTML = `
            <div class="class-icon">${cls.icon}</div>
            <div class="class-name">${cls.name}</div>
            <div class="class-status-badge">${isUnlocked ? 'Disponible' : 'Bloqueado'}</div>
        `;

        div.onclick = () => {
            audio.playClick();
            classesContainer.querySelectorAll('.class-item').forEach(el => el.classList.remove('selected'));
            div.classList.add('selected');
            selectClass(cls.id);
        };

        classesContainer.appendChild(div);
    });

    if (defaultSelect) {
        selectClass(defaultSelect);
        setTimeout(() => {
            const firstAvailable = classesContainer.querySelector('.class-item:not(.locked)');
            if (firstAvailable) firstAvailable.classList.add('selected');
        }, 50);
    }

    // Renderizar Mejoras del campamento
    const upgradesContainer = document.getElementById('upgrades-list');
    upgradesContainer.innerHTML = '';

    Object.values(CAMP_UPGRADES).forEach(up => {
        const currentLvl = GameState.upgrades[up.id] || 0;
        const isMax = currentLvl >= up.maxLevel;
        const cost = isMax ? 0 : Math.round(up.baseCost * Math.pow(up.costMultiplier, currentLvl));
        
        const div = document.createElement('div');
        div.className = 'upgrade-item';
        div.innerHTML = `
            <div class="upgrade-info">
                <div class="upgrade-title">
                    <span>${up.icon} ${up.name}</span>
                    <span class="upgrade-level">Lvl ${currentLvl}/${up.maxLevel}</span>
                </div>
                <div class="upgrade-desc">${up.desc}</div>
            </div>
            <div class="upgrade-action">
                ${isMax 
                    ? `<button class="btn btn-secondary btn-small" disabled>MÁXIMO</button>` 
                    : `<button class="btn btn-unlock btn-small" onclick="buyCampUpgrade('${up.id}', ${cost})" ${GameState.permanentCoins >= cost ? '' : 'disabled'}>
                        ${cost} ✨ Desbloquear
                       </button>`
                }
            </div>
        `;
        upgradesContainer.appendChild(div);
    });
}

// Seleccionar clase en la tienda
let selectedClassId = 'guerrero';
let selectedGameMode = 'classic';
let pendingLootItem = null;
let shopEquipmentItems = [];

// =========================================================================
// CONFIGURACIÓN DE BASE DE DATOS Y API GLOBAL
// =========================================================================
// Reemplaza esta URL ficticia con tu endpoint de backend real (API REST, Cloud Functions, etc.)
const GLOBAL_API_URL = "https://mi-base-de-datos.com/api/scores";

// INSTRUCCIONES PARA INTEGRAR FIREBASE FIRESTORE EN EL FUTURO:
// 1. Agrega los scripts de Firebase en index.html antes de game.js:
//    <script src="https://www.gstatic.com/firebasejs/9.x.x/firebase-app-compat.js"></script>
//    <script src="https://www.gstatic.com/firebasejs/9.x.x/firebase-firestore-compat.js"></script>
// 2. Inicializa Firebase descomentando el siguiente bloque:
//    const firebaseConfig = {
//        apiKey: "TU_API_KEY",
//        authDomain: "TU_AUTH_DOMAIN",
//        projectId: "TU_PROJECT_ID",
//        storageBucket: "TU_STORAGE_BUCKET",
//        messagingSenderId: "TU_MESSAGING_SENDER_ID",
//        appId: "TU_APP_ID"
//    };
//    firebase.initializeApp(firebaseConfig);
//    const db = firebase.firestore();

/**
 * Envía una puntuación al servidor de base de datos global.
 * @param {string} nombre - Nombre del explorador
 * @param {number} puntos - Puntuación acumulada
 * @param {string} modo - Modo de juego ('classic', 'full', 'infinite')
 */
async function enviarPuntuacionGlobal(nombre, puntos, modo) {
    try {
        console.log(`[API Global] Enviando puntuación: ${nombre} -> ${puntos} pts (${modo})`);
        
        // Petición POST asíncrona al endpoint
        const response = await fetch(GLOBAL_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name: nombre,
                score: puntos,
                mode: modo,
                timestamp: Date.now()
            })
        });

        if (!response.ok) {
            throw new Error(`Respuesta HTTP no válida: ${response.status}`);
        }

        const data = await response.json();
        console.log('[API Global] Puntuación guardada correctamente:', data);
        return data;

        /*
        // INTEGRACIÓN DIRECTA CON FIREBASE FIRESTORE:
        // Si configuras el SDK de Firebase, puedes usar este código para enviar a una colección "scores":
        await db.collection("scores").add({
            name: nombre,
            score: puntos,
            mode: modo,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        console.log('[Firebase] Puntuación guardada en Firestore');
        */
    } catch (error) {
        console.warn('[API Global] Error al enviar puntuación. Se usará el modo local de fallback.', error);
        return { success: false, error: error.message };
    }
}

/**
 * Recupera el Top 10 de puntuaciones globales para un modo específico.
 * @param {string} modo - Modo de juego ('classic', 'full', 'infinite')
 */
async function obtenerClasificacionesGlobales(modo) {
    try {
        console.log(`[API Global] Pidiendo Top 10 para modo: ${modo}`);
        
        // Petición GET al endpoint con query params
        const response = await fetch(`${GLOBAL_API_URL}?mode=${modo}&limit=10`);
        if (!response.ok) {
            throw new Error(`Respuesta HTTP no válida: ${response.status}`);
        }
        
        const data = await response.json();
        return data.sort((a, b) => b.score - a.score).slice(0, 10);

        /*
        // INTEGRACIÓN DIRECTA CON FIREBASE FIRESTORE:
        // Si configuras el SDK de Firebase, puedes usar este código para consultar el Top 10:
        const snapshot = await db.collection("scores")
            .where("mode", "==", modo)
            .orderBy("score", "desc")
            .limit(10)
            .get();
        let scores = [];
        snapshot.forEach(doc => {
            scores.push(doc.data());
        });
        return scores;
        */
    } catch (error) {
        console.warn('[API Global] Falló la conexión al endpoint. Cargando datos locales de fallback.', error);
        
        // Simular latencia de red (400ms)
        await new Promise(resolve => setTimeout(resolve, 400));
        
        // Agregar puntuaciones locales del jugador para este modo específico si existen
        const localPlayerScores = GameState.highScores
            .filter(entry => {
                if (entry.mode) return entry.mode === modo;
                // Retrocompatibilidad basada en puntuación
                if (modo === 'classic') return entry.score <= 300;
                if (modo === 'full') return entry.score <= 500 && entry.score > 300;
                return entry.score > 500;
            })
            .map(entry => ({ name: entry.name, score: entry.score, isPlayer: true }));

        // Tomar el Top 10 ordenado
        return localPlayerScores.sort((a, b) => b.score - a.score).slice(0, 10);
    }
}

// Variables para el estado de la tabla de clasificaciones
let currentLeaderboardTab = 'classic';
let countdownInterval = null;

/**
 * Inicia la cuenta regresiva para el reinicio semanal (próximo domingo 23:59:59)
 */
function startLeaderboardTimer() {
    if (countdownInterval) clearInterval(countdownInterval);
    const timerElement = document.getElementById('leaderboard-timer');
    if (!timerElement) return;

    function update() {
        const now = new Date();
        const nextSunday = new Date(now);
        const dayOfWeek = now.getDay(); // 0 es domingo
        
        let daysToAdd = 7 - dayOfWeek;
        if (dayOfWeek === 0) {
            const endOfToday = new Date(now);
            endOfToday.setHours(23, 59, 59, 999);
            if (now.getTime() >= endOfToday.getTime()) {
                daysToAdd = 7;
            } else {
                daysToAdd = 0;
            }
        }
        
        nextSunday.setDate(now.getDate() + daysToAdd);
        nextSunday.setHours(23, 59, 59, 999);
        
        const diffMs = nextSunday.getTime() - now.getTime();
        if (diffMs <= 0) {
            timerElement.innerText = "Reinicio en: 0d 0h 0m 0s";
            return;
        }

        const totalSeconds = Math.floor(diffMs / 1000);
        const days = Math.floor(totalSeconds / (3600 * 24));
        const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        timerElement.innerText = `Reinicio en: ${days}d ${hours}h ${minutes}m ${seconds}s`;
    }

    update();
    countdownInterval = setInterval(update, 1000);
}

/**
 * Detiene la cuenta regresiva del reinicio semanal
 */
function stopLeaderboardTimer() {
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }
}
function selectClass(classId) {
    selectedClassId = classId;
    const cls = CHARACTER_CLASSES[classId];
    const isUnlocked = GameState.unlockedClasses.includes(classId);
    
    const extraHp = GameState.upgrades.hp * CAMP_UPGRADES.hp.effectPerLevel;
    const extraAtk = GameState.upgrades.atk * CAMP_UPGRADES.atk.effectPerLevel;
    const extraGold = GameState.upgrades.gold * CAMP_UPGRADES.gold.effectPerLevel;
    const extraCrit = (GameState.upgrades.crit || 0) * CAMP_UPGRADES.crit.effectPerLevel;
    const extraEva = (GameState.upgrades.eva || 0) * CAMP_UPGRADES.eva.effectPerLevel;
    const extraLck = (GameState.upgrades.lck || 0) * CAMP_UPGRADES.lck.effectPerLevel;

    const detailsContainer = document.getElementById('selected-class-details');
    if (!detailsContainer) return;
    
    if (isUnlocked) {
        detailsContainer.innerHTML = `
            <h3>${cls.icon} ${cls.name} (Desbloqueado)</h3>
            <p>${cls.description}</p>
            <div class="class-stats-row" style="flex-wrap: wrap; gap: 0.25rem 0.5rem;">
                <span>❤️ HP: ${cls.maxHp + extraHp}</span>
                <span>⚔️ Daño: ${cls.atk + extraAtk}</span>
                <span>🛡️ Def: ${cls.def}</span>
                <span>🪙 Oro: ${cls.gold + extraGold}</span>
            </div>
            <div class="class-stats-row" style="color: #a1a1aa; font-size: 0.8rem; margin-top: 0.25rem;">
                <span>⚡ Crit: ${(cls.crit || 0) + extraCrit}%</span>
                <span>💨 Eva: ${(cls.eva || 0) + extraEva}%</span>
                <span>🍀 Lck: ${(cls.lck || 0) + extraLck}%</span>
            </div>
        `;
    } else {
        const canBuy = GameState.permanentCoins >= cls.cost;
        detailsContainer.innerHTML = `
            <div class="class-unlock-panel">
                <h3>${cls.icon} ${cls.name}</h3>
                <p>${cls.description}</p>
                <p style="color: #fef08a">Reclutar a este héroe cuesta <strong>${cls.cost}</strong> monedas permanentes.</p>
                <button class="btn btn-unlock" onclick="unlockClass('${cls.id}', ${cls.cost})" ${canBuy ? '' : 'disabled'}>
                    Comprar Clase (${cls.cost} ✨)
                </button>
            </div>
        `;
    }
}

// Renderizar la selección de héroe para iniciar partida
function renderHeroSelection() {
    const grid = document.getElementById('hero-select-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const detailsContainer = document.getElementById('selected-hero-details-container');
    if (detailsContainer) {
        detailsContainer.innerHTML = `<div class="select-hero-prompt" style="text-align: center; color: var(--text-secondary); padding: 2rem;">👈 Selecciona una clase para ver sus detalles e iniciar la expedición</div>`;
    }

    Object.values(CHARACTER_CLASSES).forEach(cls => {
        const isUnlocked = GameState.unlockedClasses.includes(cls.id);
        const div = document.createElement('div');
        div.className = `class-item ${isUnlocked ? '' : 'locked'}`;
        
        div.innerHTML = `
            <div class="class-icon">${cls.icon}</div>
            <div class="class-name">${cls.name}</div>
            <div class="class-status-badge">${isUnlocked ? 'Disponible' : '🔒 Bloqueado'}</div>
        `;

        div.onclick = () => {
            audio.playClick();
            grid.querySelectorAll('.class-item').forEach(el => el.classList.remove('selected'));
            div.classList.add('selected');
            selectHeroForRun(cls.id);
        };

        grid.appendChild(div);
    });

    // Auto-seleccionar primer elemento desbloqueado si existe
    const firstUnlocked = GameState.unlockedClasses[0];
    if (firstUnlocked) {
        selectHeroForRun(firstUnlocked);
        setTimeout(() => {
            const items = grid.querySelectorAll('.class-item');
            Object.values(CHARACTER_CLASSES).forEach((cls, idx) => {
                if (cls.id === firstUnlocked && items[idx]) {
                    items[idx].classList.add('selected');
                }
            });
        }, 50);
    }
}

// Mostrar detalles del héroe seleccionado para la partida
function selectHeroForRun(classId) {
    selectedClassId = classId;
    const cls = CHARACTER_CLASSES[classId];
    const isUnlocked = GameState.unlockedClasses.includes(classId);
    
    const extraHp = GameState.upgrades.hp * CAMP_UPGRADES.hp.effectPerLevel;
    const extraAtk = GameState.upgrades.atk * CAMP_UPGRADES.atk.effectPerLevel;
    const extraGold = GameState.upgrades.gold * CAMP_UPGRADES.gold.effectPerLevel;
    const extraCrit = (GameState.upgrades.crit || 0) * CAMP_UPGRADES.crit.effectPerLevel;
    const extraEva = (GameState.upgrades.eva || 0) * CAMP_UPGRADES.eva.effectPerLevel;
    const extraLck = (GameState.upgrades.lck || 0) * CAMP_UPGRADES.lck.effectPerLevel;

    const detailsContainer = document.getElementById('selected-hero-details-container');
    if (!detailsContainer) return;
    
    if (isUnlocked) {
        detailsContainer.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 0.75rem; width: 100%;">
                <h3 style="color: #60a5fa; font-size: 1.25rem; display: flex; align-items: center; gap: 0.5rem;">
                    <span>${cls.icon}</span> <span>${cls.name}</span>
                </h3>
                <p style="color: var(--text-secondary); font-size: 0.85rem; line-height: 1.4; margin-bottom: 0.5rem;">${cls.description}</p>
                <div class="class-stats-row" style="margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem 1rem;">
                    <span>❤️ HP: ${cls.maxHp + extraHp}</span>
                    <span>⚔️ Daño: ${cls.atk + extraAtk}</span>
                    <span>🛡️ Def: ${cls.def}</span>
                    <span>🪙 Oro: ${cls.gold + extraGold}</span>
                </div>
                <div class="class-stats-row" style="margin-bottom: 1rem; color: #a1a1aa; font-size: 0.8rem; justify-content: flex-start; gap: 1.5rem;">
                    <span>⚡ Crítico: ${(cls.crit || 0) + extraCrit}%</span>
                    <span>💨 Evasión: ${(cls.eva || 0) + extraEva}%</span>
                    <span>🍀 Suerte: ${(cls.lck || 0) + extraLck}%</span>
                </div>
                <button id="btn-start-run" class="btn btn-action btn-large" style="width: 100%; font-size: 1.1rem; padding: 0.85rem;">
                    🚀 Iniciar Expedición
                </button>
            </div>
        `;
        
        // Vincular el botón generado dinámicamente
        document.getElementById('btn-start-run').onclick = () => {
            initNewRun();
        };
    } else {
        detailsContainer.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 0.75rem; width: 100%; opacity: 0.8;">
                <h3 style="color: #ef4444; font-size: 1.25rem; display: flex; align-items: center; gap: 0.5rem;">
                    <span>🔒</span> <span>${cls.name} (Bloqueado)</span>
                </h3>
                <p style="color: var(--text-secondary); font-size: 0.85rem; line-height: 1.4; margin-bottom: 0.5rem;">${cls.description}</p>
                <p style="color: #eab308; font-size: 0.85rem; font-weight: 600; margin-bottom: 1rem;">
                    Debes desbloquear esta clase en la Tienda del Campamento por <strong>${cls.cost}</strong> ✨.
                </p>
                <button class="btn btn-secondary btn-large" disabled style="width: 100%; cursor: not-allowed; opacity: 0.5;">
                    ❌ Clase Bloqueada
                </button>
            </div>
        `;
    }
}

// Desbloquear clase en campamento
window.unlockClass = function(classId, cost) {
    if (GameState.permanentCoins >= cost) {
        GameState.permanentCoins -= cost;
        GameState.unlockedClasses.push(classId);
        GameState.save();
        audio.playHeal();
        renderCamp();
        selectClass(classId);
    }
};

// Comprar mejora pasiva en campamento
window.buyCampUpgrade = function(upgradeId, cost) {
    if (GameState.permanentCoins >= cost) {
        GameState.permanentCoins -= cost;
        GameState.upgrades[upgradeId]++;
        GameState.save();
        audio.playHeal();
        renderCamp();
        renderUpgradesShop();
        selectClass(selectedClassId);
    }
};

// Renderizar tabla de clasificaciones
async function renderLeaderboard() {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;

    // Mostrar estado de cargando
    tbody.innerHTML = `
        <tr>
            <td colspan="3" style="text-align: center; color: var(--text-secondary); padding: 2rem;">
                ⏳ Cargando aventureros...
            </td>
        </tr>
    `;

    // Consultar puntuaciones globales para el modo seleccionado de forma asíncrona
    const scores = await obtenerClasificacionesGlobales(currentLeaderboardTab);
    
    tbody.innerHTML = '';

    if (scores.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; color: var(--text-muted); padding: 2rem;">
                    No hay puntuaciones registradas en este modo.
                </td>
            </tr>
        `;
        return;
    }

    scores.forEach((row, idx) => {
        const tr = document.createElement('tr');
        if (row.isPlayer) {
            tr.className = 'player-row';
        }

        // Estilos e iconos para el Top 1
        const isTop1 = idx === 0;
        let posText = `#${idx + 1}`;
        if (isTop1) {
            tr.classList.add('top1-row');
            posText = `👑 #1`;
        }

        tr.innerHTML = `
            <td class="${isTop1 ? 'gold-highlight' : ''}">${posText}</td>
            <td>${row.isPlayer ? '👤 ' : ''}${row.name}</td>
            <td style="font-family: 'Space Mono', monospace; font-weight: bold; ${isTop1 ? 'color: #f59e0b;' : ''}">${row.score} pts</td>
        `;
        tbody.appendChild(tr);
    });
}

// =========================================================================
// 8. INICIAR Y GESTIONAR RUN (PARTIDA EN CURSO)
// =========================================================================
function initNewRun() {
    const cls = CHARACTER_CLASSES[selectedClassId];
    
    // Aplicar mejoras pasivas permanentes del campamento
    const extraHp = GameState.upgrades.hp * CAMP_UPGRADES.hp.effectPerLevel;
    const extraAtk = GameState.upgrades.atk * CAMP_UPGRADES.atk.effectPerLevel;
    const extraGold = GameState.upgrades.gold * CAMP_UPGRADES.gold.effectPerLevel;
    const extraCrit = (GameState.upgrades.crit || 0) * CAMP_UPGRADES.crit.effectPerLevel;
    const extraEva = (GameState.upgrades.eva || 0) * CAMP_UPGRADES.eva.effectPerLevel;
    const extraLck = (GameState.upgrades.lck || 0) * CAMP_UPGRADES.lck.effectPerLevel;

    // Resetear estructura de la Run
    GameState.currentRun = {
        active: true,
        characterClass: cls.id,
        level: 1, // Empezar en Bosque
        currentNode: 1,
        hp: cls.maxHp + extraHp,
        maxHp: cls.maxHp + extraHp,
        atk: cls.atk + extraAtk,
        def: cls.def,
        gold: cls.gold + extraGold,
        crit: (cls.crit || 0) + extraCrit,
        eva: (cls.eva || 0) + extraEva,
        lck: (cls.lck || 0) + extraLck,
        xp: 0,
        nextLevelXp: 100,
        levelInRun: 1,
        potions: 1,
        activeCards: [],
        kills: 0,
        nodes: generateNodesForLevel(1),
        
        // Modificadores de cartas en run
        thorns: 0,
        regen: 0,
        goldBonus: 0,
        lifesteal: 0,
        rage: false,
        startShield: 0,
        burn: false,
        revives: 0,
        usedRevives: 0,
        midas: false
    };

    // Aplicar estilo de cuerpo
    document.body.className = 'theme-level-1';

    // Resetear equipamiento
    GameState.currentRun.equippedWeapon = null;
    GameState.currentRun.equippedArmor = null;

    // Configurar panel de equipamiento en UI
    const equippedPanel = document.getElementById('equipped-panel');
    if (equippedPanel) {
        equippedPanel.style.display = selectedGameMode === 'full' ? 'block' : 'none';
    }
    updateEquipmentSlotUI('weapon');
    updateEquipmentSlotUI('armor');

    // HUD y Bitácora
    updateGameHUD();
    document.getElementById('game-log').innerHTML = `
        <div class="log-entry system">¡La aventura con ${cls.name} en el Bosque Sagrado ha comenzado!</div>
        <div class="log-entry system">Tira el dado (1d6) para avanzar. ¡Llegar a la casilla 100 te llevará a la siguiente zona!</div>
    `;

    // Map Drawing
    drawPathConnections(GameState.currentRun.nodes, 1);
    renderNodesOnMap(GameState.currentRun.nodes);
    updatePlayerTokenPosition(false);

    showScreen('screen-game');
    audio.playHeal();

    // Si es modo full, gatillar elección de arma inicial
    if (selectedGameMode === 'full') {
        openStarterWeaponModal();
    }
}

// Actualizar HUD superior del juego activo
function updateGameHUD() {
    const run = GameState.currentRun;
    const cls = CHARACTER_CLASSES[run.characterClass];
    
    document.getElementById('hud-class-icon').innerText = cls.icon;
    document.getElementById('hud-class-name').innerText = cls.name;
    
    // XP
    const xpPercent = (run.xp / run.nextLevelXp) * 100;
    document.getElementById('hud-xp-fill').style.width = `${xpPercent}%`;
    document.getElementById('hud-xp-text').innerText = `Nivel ${run.levelInRun} (${run.xp}/${run.nextLevelXp} XP)`;

    // HP
    const hpPercent = (run.hp / run.maxHp) * 100;
    document.getElementById('hud-hp-fill').style.width = `${hpPercent}%`;
    document.getElementById('hud-hp-text').innerText = `${run.hp}/${run.maxHp} HP`;

    document.getElementById('hud-gold').innerText = run.gold;
    document.getElementById('hud-current-node').innerText = run.currentNode;

    let zoneName = "Nivel 1: Bosque Sagrado";
    if (selectedGameMode === 'infinite') {
        const names = ["Bosque Sagrado", "Cavernas de Cristal", "Volcán del Vacío", "Ciudadela Olvidada", "Núcleo de la Singuralidad"];
        const index = (run.level - 1) % 5;
        const cycle = Math.floor((run.level - 1) / 5) + 1;
        zoneName = `Nivel ${run.level}: ${names[index]}${cycle > 1 ? ` (Ciclo ${cycle})` : ''}`;
    } else {
        if (run.level === 2) zoneName = "Nivel 2: Cavernas de Cristal";
        if (run.level === 3) zoneName = "Nivel 3: Volcán del Vacío";
        if (run.level === 4) zoneName = "Nivel 4: Ciudadela Olvidada";
        if (run.level === 5) zoneName = "Nivel 5: Núcleo de la Singuralidad";
    }
    
    document.getElementById('hud-zone-name').innerText = zoneName;

    // Actualizar cartas activas
    const cardsGrid = document.getElementById('active-cards-list');
    cardsGrid.innerHTML = '';
    if (run.activeCards.length === 0) {
        cardsGrid.innerHTML = '<span class="no-cards-msg">No tienes mejoras activas. ¡Sube de nivel para elegir cartas!</span>';
    } else {
        run.activeCards.forEach(card => {
            const cardBadge = document.createElement('span');
            cardBadge.className = 'mini-card';
            cardBadge.style.setProperty('--rarity-color', `var(--rarity-${card.rarity})`);
            cardBadge.style.setProperty('--rarity-glow', `var(--rarity-${card.rarity})`);
            cardBadge.innerHTML = `${card.icon} ${card.name}`;
            cardBadge.title = card.desc;
            cardsGrid.appendChild(cardBadge);
        });
    }
}

// Loguear mensajes en la bitácora
function logMessage(text, type = 'system') {
    const logContainer = document.getElementById('game-log');
    const div = document.createElement('div');
    div.className = `log-entry ${type}`;
    div.innerText = text;
    logContainer.appendChild(div);
    logContainer.scrollTop = logContainer.scrollHeight;
}

// =========================================================================
// 9. MOVIMIENTO Y DADOS
// =========================================================================
let isMoving = false;

function rollDiceAndMove() {
    if (isMoving) return;
    isMoving = true;
    audio.playClick();

    const rollBtn = document.getElementById('btn-roll-dice');
    const diceVisual = document.getElementById('dice-visual');
    
    rollBtn.disabled = true;
    diceVisual.classList.add('rolling');

    let roll = 0;
    let cycles = 0;
    
    // Animación del dado
    const interval = setInterval(() => {
        diceVisual.innerText = Math.floor(Math.random() * 6) + 1;
        cycles++;
        if (cycles > 10) {
            clearInterval(interval);
            roll = Math.floor(Math.random() * 6) + 1;
            diceVisual.innerText = roll;
            diceVisual.classList.remove('rolling');
            
            logMessage(`🎲 Tirada de dado: ¡Sacaste un ${roll}!`, 'roll');
            executeMovement(roll);
        }
    }, 60);
}

// Mover al jugador paso por paso
function executeMovement(steps) {
    let currentStep = 0;
    const run = GameState.currentRun;
    
    const moveTimer = setInterval(() => {
        if (run.currentNode >= 100) {
            // Llegó al portal final del nivel
            clearInterval(moveTimer);
            handleLanding();
            isMoving = false;
            document.getElementById('btn-roll-dice').disabled = false;
            return;
        }

        run.currentNode++;
        currentStep++;
        
        audio.playMove();
        updatePlayerTokenPosition(true);
        updateGameHUD();

        if (currentStep >= steps) {
            clearInterval(moveTimer);
            // Ejecutar la acción del nodo en el que cayó
            setTimeout(() => {
                handleLanding();
                isMoving = false;
                document.getElementById('btn-roll-dice').disabled = false;
            }, 600);
        }
    }, 450);
}

// Desplazamiento suave y lento de la cámara
let activeScrollAnimation = null;
function smoothScrollTo(element, target, duration = 1000) {
    if (activeScrollAnimation) {
        cancelAnimationFrame(activeScrollAnimation);
    }

    const start = element.scrollLeft;
    const change = target - start;
    const startTime = performance.now();

    function animateScroll(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing: Ease Out Cubic (desaceleración sumamente suave)
        const ease = 1 - Math.pow(1 - progress, 3);
        
        element.scrollLeft = start + change * ease;

        if (progress < 1) {
            activeScrollAnimation = requestAnimationFrame(animateScroll);
        } else {
            activeScrollAnimation = null;
        }
    }

    activeScrollAnimation = requestAnimationFrame(animateScroll);
}

// Actualizar posición de la ficha (calculando Y dinámicamente según viewport)
function updatePlayerTokenPosition(smooth = true) {
    const run = GameState.currentRun;
    const activeNodeData = run.nodes[run.currentNode - 1];
    const token = document.getElementById('player-token');
    const viewport = document.getElementById('map-viewport');
    const viewportHeight = viewport && viewport.clientHeight > 100 ? viewport.clientHeight : 450;

    if (!activeNodeData) return;

    const nodeY = getNodeY(activeNodeData, viewportHeight);
    token.style.left = `${activeNodeData.x}px`;
    token.style.top = `${nodeY}px`;

    // Centrar la cámara suavemente en la ficha
    if (viewport) {
        const scrollTarget = activeNodeData.x - viewport.clientWidth / 2;
        if (smooth) {
            // Usar nuestra animación personalizada de desplazamiento lento y fluido
            smoothScrollTo(viewport, scrollTarget, 1100); // 1100ms de duración
        } else {
            // Scroll instantáneo al reaparecer o cambiar de nivel
            if (activeScrollAnimation) {
                cancelAnimationFrame(activeScrollAnimation);
                activeScrollAnimation = null;
            }
            viewport.scrollLeft = scrollTarget;
        }
    }

    // Actualizar nodos marcados en el mapa
    renderNodesOnMap(run.nodes);
}

// Manejar aterrizaje en nodo
function handleLanding() {
    const run = GameState.currentRun;
    const node = run.nodes[run.currentNode - 1];

    if (run.currentNode === 100) {
        // Portal o jefe final
        const isLastLevel = (selectedGameMode === 'classic' && run.level === 3) || (selectedGameMode === 'full' && run.level === 5);
        const isInfiniteBoss = (selectedGameMode === 'infinite' && run.level % 3 === 0);
        if (isLastLevel || isInfiniteBoss) {
            const bossName = selectedGameMode === 'infinite' ? 'Custodio del Portal' : (selectedGameMode === 'full' ? 'NÉMESIS DE LA SINGULARIDAD' : 'NÉMESIS DE ANTIGRAVEDAD');
            logMessage(`👿 ¡Te enfrentas al ${bossName} del portal!`, 'combat');
            startCombat(true); // Cargar jefe final
        } else {
            logMessage(`👿 ¡El portal del Nivel ${run.level} está bloqueado por un poderoso guardián!`, 'combat');
            startCombat(false, true); // Cargar mini-jefe (isMiniBoss = true)
        }
        return;
    }

    switch (node.type) {
        case 'combat':
            logMessage(`⚔️ Casilla ${run.currentNode}: ¡Te ataca un enemigo hostil!`, 'combat');
            startCombat(false);
            break;
        case 'event':
            logMessage(`❓ Casilla ${run.currentNode}: Sientes una alteración gravitatoria...`, 'system');
            triggerEvent();
            break;
        case 'shop':
            logMessage(`🛒 Casilla ${run.currentNode}: Ves la caravana de un comerciante dimensional.`, 'system');
            openShop();
            break;
        default:
            // Blanco
            const messages = [
                "Caminas por un sendero tranquilo...",
                "El paisaje cambia suavemente a tu alrededor.",
                "Tomas un respiro y sigues adelante.",
                "Todo parece extrañamente tranquilo por aquí."
            ];
            logMessage(`📍 Casilla ${run.currentNode}: ${messages[Math.floor(Math.random() * messages.length)]}`, 'system');
            
            // Cofre aleatorio en modo full
            if (selectedGameMode === 'full') {
                if (Math.random() < 0.12) {
                    triggerRandomEquipmentDrop();
                }
            }
            break;
    }
}

// =========================================================================
// 10. MOTOR DE COMBATE POR TURNOS
// =========================================================================
let currentEnemy = null;
let playerShield = 0;
let enemyShield = 0;
let combatRound = 1;

const ENEMIES_POOL = {
    1: [
        { name: 'Limo de Bosque', icon: '🟢', hp: 35, maxHp: 35, atk: 8, def: 1, xp: 25, gold: 6 },
        { name: 'Avispa Espina', icon: '🐝', hp: 30, maxHp: 30, atk: 10, def: 0, xp: 20, gold: 8 },
        { name: 'Lobo Aullador', icon: '🐺', hp: 45, maxHp: 45, atk: 9, def: 2, xp: 30, gold: 9 }
    ],
    2: [
        { name: 'Murciélago Sombra', icon: '🦇', hp: 60, maxHp: 60, atk: 14, def: 2, xp: 35, gold: 11 },
        { name: 'Golem de Cristal', icon: '💎', hp: 90, maxHp: 90, atk: 12, def: 6, xp: 45, gold: 13 },
        { name: 'Araña Tejedora', icon: '🕷️', hp: 70, maxHp: 70, atk: 16, def: 3, xp: 40, gold: 12 }
    ],
    3: [
        { name: 'Elemental de Fuego', icon: '🔥', hp: 100, maxHp: 100, atk: 22, def: 4, xp: 55, gold: 18 },
        { name: 'Wyrm de Lava', icon: '🐉', hp: 130, maxHp: 130, atk: 20, def: 6, xp: 60, gold: 20 },
        { name: 'Señor de la Ceniza', icon: '💀', hp: 110, maxHp: 110, atk: 25, def: 3, xp: 50, gold: 16 }
    ],
    4: [
        { name: 'Centinela Mecánico', icon: '🤖', hp: 140, maxHp: 140, atk: 28, def: 8, xp: 75, gold: 24 },
        { name: 'Gárgola Rúnica', icon: '🗿', hp: 160, maxHp: 160, atk: 26, def: 10, xp: 80, gold: 22 },
        { name: 'Constructor de Bronce', icon: '🧱', hp: 180, maxHp: 180, atk: 24, def: 12, xp: 90, gold: 25 }
    ],
    5: [
        { name: 'Espectro del Vacío', icon: '👻', hp: 200, maxHp: 200, atk: 35, def: 6, xp: 110, gold: 30 },
        { name: 'Devorador de Estrellas', icon: '👾', hp: 220, maxHp: 220, atk: 33, def: 8, xp: 120, gold: 35 },
        { name: 'Horror Singular', icon: '👁️', hp: 250, maxHp: 250, atk: 38, def: 5, xp: 130, gold: 40 }
    ],
    miniBosses: {
        1: { name: 'Guardián del Bosque', icon: '🌳', hp: 120, maxHp: 120, atk: 15, def: 3, xp: 80, gold: 20 },
        2: { name: 'Coloso de Cristal', icon: '💎', hp: 180, maxHp: 180, atk: 22, def: 6, xp: 120, gold: 35 },
        3: { name: 'Centinela Ígneo', icon: '🔥', hp: 220, maxHp: 220, atk: 26, def: 5, xp: 160, gold: 50 },
        4: { name: 'Constructor Supremo', icon: '🤖', hp: 280, maxHp: 280, atk: 30, def: 10, xp: 220, gold: 70 },
        5: { name: 'Avatar del Vacío', icon: '🌌', hp: 350, maxHp: 350, atk: 35, def: 8, xp: 300, gold: 100 }
    },
    boss: {
        name: 'NÉMESIS DE ANTIGRAVEDAD',
        icon: '🔱',
        hp: 300,
        maxHp: 300,
        atk: 32,
        def: 8,
        xp: 0,
        gold: 50
    },
    finalBoss: {
        name: 'NÉMESIS DE LA SINGULARIDAD',
        icon: '🌌',
        hp: 500,
        maxHp: 500,
        atk: 45,
        def: 15,
        xp: 0,
        gold: 150
    }
};

function startCombat(isFinalBoss = false, isMiniBoss = false) {
    const run = GameState.currentRun;
    
    // Generar enemigo
    if (isFinalBoss) {
        const bossTemplate = (selectedGameMode === 'full') ? ENEMIES_POOL.finalBoss : ENEMIES_POOL.boss;
        currentEnemy = JSON.parse(JSON.stringify(bossTemplate));
        if (selectedGameMode === 'infinite') {
            currentEnemy.name = 'Custodio del Portal';
            const difficultyScale = Math.pow(1.15, run.level - 1);
            currentEnemy.hp = Math.round(currentEnemy.hp * difficultyScale);
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.atk = Math.round(currentEnemy.atk * difficultyScale);
        }
    } else if (isMiniBoss) {
        const levelIndex = ((run.level - 1) % 5) + 1;
        const miniBossTemplate = ENEMIES_POOL.miniBosses[levelIndex];
        currentEnemy = JSON.parse(JSON.stringify(miniBossTemplate));
        currentEnemy.name = `Mini-Jefe: ${currentEnemy.name}`;
        
        if (selectedGameMode === 'infinite') {
            const difficultyScale = Math.pow(1.15, run.level - 1);
            currentEnemy.hp = Math.round(currentEnemy.hp * difficultyScale);
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.atk = Math.round(currentEnemy.atk * difficultyScale);
            currentEnemy.xp = Math.round(currentEnemy.xp * difficultyScale);
            currentEnemy.gold = Math.round(currentEnemy.gold * difficultyScale);
        }
    } else {
        const poolIndex = (selectedGameMode === 'infinite') ? (((run.level - 1) % 5) + 1) : run.level;
        const pool = ENEMIES_POOL[poolIndex];
        const randomBase = pool[Math.floor(Math.random() * pool.length)];
        currentEnemy = JSON.parse(JSON.stringify(randomBase));
        
        // Escalar stats del enemigo un poco aleatorio
        currentEnemy.hp += Math.floor(Math.random() * 10) - 5;
        currentEnemy.maxHp = currentEnemy.hp;
        currentEnemy.atk += Math.floor(Math.random() * 3) - 1;

        if (selectedGameMode === 'infinite') {
            const difficultyScale = Math.pow(1.15, run.level - 1);
            currentEnemy.hp = Math.round(currentEnemy.hp * difficultyScale);
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.atk = Math.round(currentEnemy.atk * difficultyScale);
            currentEnemy.xp = Math.round(currentEnemy.xp * difficultyScale);
            currentEnemy.gold = Math.round(currentEnemy.gold * difficultyScale);
        }
    }

    combatRound = 1;
    playerShield = run.startShield || 0;
    enemyShield = 0;

    // Actualizar nombres y sprites en interfaz de combate
    document.getElementById('combat-player-name').innerText = CHARACTER_CLASSES[run.characterClass].name;
    document.getElementById('combat-player-sprite').innerText = CHARACTER_CLASSES[run.characterClass].icon;
    document.getElementById('combat-enemy-name').innerText = currentEnemy.name;
    document.getElementById('combat-enemy-sprite').innerText = currentEnemy.icon;
    document.getElementById('combat-potion-count').innerText = run.potions;

    let levelLabel = `Nivel ${run.level}: `;
    const levelIndex = ((run.level - 1) % 5) + 1;
    if (levelIndex === 1) levelLabel += "Bosque";
    else if (levelIndex === 2) levelLabel += "Cavernas";
    else if (levelIndex === 3) levelLabel += "Volcán";
    else if (levelIndex === 4) levelLabel += "Ciudadela";
    else levelLabel += "Singularidad";
    
    if (isFinalBoss) {
        levelLabel = (selectedGameMode === 'infinite') ? "🌀 CUSTODIO DEL PORTAL" : "🔥 GUARDA DEL NÚCLEO";
    } else if (isMiniBoss) {
        levelLabel = "👿 MINI-JEFE DE ZONA";
    }

    document.getElementById('combat-zone-badge').innerText = levelLabel;

    // Log de Combate
    const cLog = document.getElementById('combat-log');
    cLog.innerHTML = `<div>🛡️ Inicia combate contra <strong>${currentEnemy.name}</strong>.</div>`;
    if (playerShield > 0) {
        cLog.innerHTML += `<div>✨ Escudo Magnético activo: +${playerShield} de Escudo inicial.</div>`;
    }

    // Iniciativa Relámpago (Carta Rara)
    if (run.startDamage > 0) {
        currentEnemy.hp = Math.max(1, currentEnemy.hp - run.startDamage);
        cLog.innerHTML += `<div>⚡ Iniciativa Relámpago inflige ${run.startDamage} de daño inicial a ${currentEnemy.name}.</div>`;
        setTimeout(() => {
            triggerSpriteVisualEffect('combat-enemy-sprite', 'attack-slash', `⚡ -${run.startDamage}`);
        }, 300);
    }

    updateCombatUI();
    calculateEnemyIntent();
    toggleCombatButtons(true); // Asegurar que los botones estén activos al iniciar un nuevo combate

    // Mostrar modal
    document.getElementById('modal-combat').classList.add('active');
}

// Actualizar barras de HP en combate
function updateCombatUI() {
    const run = GameState.currentRun;
    
    // Player HP y Escudo
    const playerHpPct = (run.hp / run.maxHp) * 100;
    const pFill = document.getElementById('combat-player-hp-fill');
    pFill.style.width = `${playerHpPct}%`;
    document.getElementById('combat-player-hp-text').innerText = `${run.hp}/${run.maxHp} HP ${playerShield > 0 ? `(+${playerShield}🛡️)` : ''}`;
    
    // Stats de combate
    document.getElementById('combat-player-atk').innerText = run.atk;
    document.getElementById('combat-player-def').innerText = run.def;
    document.getElementById('combat-player-crit').innerText = `${run.crit || 0}%`;
    document.getElementById('combat-player-eva').innerText = `${run.eva || 0}%`;
    document.getElementById('combat-player-lck').innerText = `${run.lck || 0}%`;

    // Enemy HP
    const enemyHpPct = (currentEnemy.hp / currentEnemy.maxHp) * 100;
    const eFill = document.getElementById('combat-enemy-hp-fill');
    eFill.style.width = `${enemyHpPct}%`;
    document.getElementById('combat-enemy-hp-text').innerText = `${currentEnemy.hp}/${currentEnemy.maxHp} HP ${enemyShield > 0 ? `(+${enemyShield}🛡️)` : ''}`;
}

// Calcular qué va a hacer el enemigo en el siguiente turno
let enemyAction = { type: 'attack', value: 0 };
function calculateEnemyIntent() {
    const roll = Math.random();
    if (roll < 0.65) {
        // Atacar
        const dmg = Math.round(currentEnemy.atk * (0.85 + Math.random() * 0.3));
        enemyAction = { type: 'attack', value: dmg };
        document.getElementById('combat-enemy-intent').innerHTML = `💥 Planea: Atacar (${dmg} daño)`;
    } else if (roll < 0.85) {
        // Escudarse
        const shd = Math.round(currentEnemy.atk * 0.6 + currentEnemy.def);
        enemyAction = { type: 'shield', value: shd };
        document.getElementById('combat-enemy-intent').innerHTML = `🛡️ Planea: Protegerse (+${shd} escudo)`;
    } else {
        // Cargar ataque / Bufo
        enemyAction = { type: 'buff', value: 4 };
        document.getElementById('combat-enemy-intent').innerHTML = `⚡ Planea: Concentrar Energía (+4 Daño permanente)`;
    }
}

// Registrar en el log de combate interno
function logCombat(text) {
    const cLog = document.getElementById('combat-log');
    cLog.innerHTML += `<div>${text}</div>`;
    cLog.scrollTop = cLog.scrollHeight;
}

// Efecto visual de sacudida o flash
function triggerSpriteEffect(target, effectClass) {
    const sprite = document.getElementById(target);
    if (!sprite) return;
    sprite.classList.add(effectClass);
    setTimeout(() => {
        sprite.classList.remove(effectClass);
    }, 300);
}

// Efectos de superposición de combate (tajos, escudos, curación) y números flotantes
function triggerSpriteVisualEffect(targetId, type, text = "") {
    const sprite = document.getElementById(targetId);
    if (!sprite) return;

    // Si hay tipo de efecto, crear el overlay
    if (type) {
        const overlay = document.createElement('div');
        overlay.className = 'combat-effect-overlay';

        if (type === 'attack-slash') {
            const slash = document.createElement('div');
            slash.className = 'effect-slash';
            slash.innerText = '💥';
            overlay.appendChild(slash);
        } else if (type === 'shield-block') {
            const shield = document.createElement('div');
            shield.className = 'effect-shield-aura';
            overlay.appendChild(shield);
        } else if (type === 'potion-heal') {
            const heal = document.createElement('div');
            heal.className = 'effect-heal-pulse';
            overlay.appendChild(heal);
        }

        sprite.appendChild(overlay);
        setTimeout(() => {
            overlay.remove();
        }, 500);
    }

    // Si hay texto flotante (ej. daño, crítico, esquivado, curación)
    if (text) {
        const num = document.createElement('div');
        let classSuffix = 'damage';

        if (type === 'potion-heal') {
            classSuffix = 'heal';
        } else if (type === 'shield-block') {
            classSuffix = 'shield';
        } else if (text.includes('CRÍTICO') || text.includes('⚡')) {
            classSuffix = 'crit';
        } else if (text.includes('ESQUIVADO') || text.includes('💨')) {
            classSuffix = 'evade';
        }

        num.className = `floating-number ${classSuffix}`;
        num.innerText = text;
        sprite.appendChild(num);

        setTimeout(() => {
            num.remove();
        }, 850);
    }
}

// Lógica de turnos
function combatAction(actionType) {
    const run = GameState.currentRun;
    
    // Deshabilitar botones temporalmente
    toggleCombatButtons(false);

    // --- TURNO JUGADOR ---
    let playerDefending = false;

    if (actionType === 'attack') {
        audio.playHit();
        triggerSpriteEffect('combat-player-sprite', 'attacking');
        
        let dmg = run.atk;

        // Soberano del Oro (Carta Común)
        if (run.goldStatScale) {
            const goldBonus = Math.floor(run.gold / 15);
            if (goldBonus > 0) {
                dmg += goldBonus;
                logCombat(`🪙 Soberano del Oro te otorga +${goldBonus} de daño.`);
            }
        }

        // Furia Salvaje (Carta Épica)
        if (run.rage) {
            const missingHp = run.maxHp - run.hp;
            const bonus = Math.floor(missingHp / 10);
            if (bonus > 0) {
                dmg += bonus;
                logCombat(`⚡ Furia Salvaje otorga +${bonus} de daño.`);
            }
        }

        // --- CÁLCULO GOLPE CRÍTICO ---
        const rollCrit = Math.random() * 100;
        const critChance = (run.crit || 0) + (run.luckToCrit ? Math.floor((run.lck || 0) / 2) : 0);
        const isCrit = rollCrit < critChance;
        if (isCrit) {
            const mult = run.critMult || 2.0;
            dmg = Math.round(dmg * mult);
        }

        // Aplicar daño
        let actualDamage = dmg - currentEnemy.def;
        if (enemyShield > 0) {
            if (actualDamage <= enemyShield) {
                enemyShield -= actualDamage;
                actualDamage = 0;
                logCombat(`🛡️ El escudo del enemigo absorbió todo el ataque.`);
                triggerSpriteVisualEffect('combat-enemy-sprite', 'shield-block', `🛡️ -${dmg - currentEnemy.def}`);
            } else {
                actualDamage -= enemyShield;
                enemyShield = 0;
                logCombat(`🛡️ Rompiste el escudo enemigo.`);
                triggerSpriteVisualEffect('combat-enemy-sprite', 'shield-block', `💔 Escudo Roto`);
            }
        }

        actualDamage = Math.max(1, actualDamage);
        currentEnemy.hp = Math.max(0, currentEnemy.hp - actualDamage);
        
        triggerSpriteEffect('combat-enemy-sprite', 'damaged');
        
        if (isCrit) {
            audio.playLevelUp(); // Sonido especial para el crítico
            triggerSpriteEffect('combat-player-sprite', 'attacking');
            logCombat(`⚡ ¡GOLPE CRÍTICO! Atacas a ${currentEnemy.name} por ${actualDamage} de daño.`);
            triggerSpriteVisualEffect('combat-enemy-sprite', 'attack-slash', `⚡ CRÍTICO -${actualDamage}`);
        } else {
            logCombat(`💥 Atacas a ${currentEnemy.name} por ${actualDamage} de daño.`);
            triggerSpriteVisualEffect('combat-enemy-sprite', 'attack-slash', `-${actualDamage}`);
        }

        // Drenaje Vital (Carta Épica Lifesteal)
        if (run.lifesteal > 0 && actualDamage > 0) {
            const healAmount = Math.round(actualDamage * run.lifesteal);
            if (healAmount > 0) {
                run.hp = Math.min(run.maxHp, run.hp + healAmount);
                logCombat(`🧛 Robo de Vida te cura +${healAmount} HP.`);
                triggerSpriteVisualEffect('combat-player-sprite', 'potion-heal', `+${healAmount} HP`);
            }
        }

    } else if (actionType === 'defend') {
        audio.playShield();
        playerDefending = true;
        // Escudo temporal para el turno
        const shieldGained = Math.round(run.def * 1.5 + 4);
        playerShield += shieldGained;
        logCombat(`🛡️ Te preparas para defenderte. Ganas +${shieldGained} de Escudo.`);
        triggerSpriteVisualEffect('combat-player-sprite', 'shield-block', `+${shieldGained} 🛡️`);

        // Escudo de Espinas (Carta Rara)
        if (run.defendDamage > 0) {
            currentEnemy.hp = Math.max(0, currentEnemy.hp - run.defendDamage);
            logCombat(`🌵 Escudo de Espinas devuelve ${run.defendDamage} de daño al enemigo.`);
            triggerSpriteVisualEffect('combat-enemy-sprite', 'attack-slash', `🌵 -${run.defendDamage}`);
        }
        
    } else if (actionType === 'potion') {
        if (run.potions > 0) {
            audio.playHeal();
            run.potions--;
            document.getElementById('combat-potion-count').innerText = run.potions;
            
            const healAmount = Math.round(run.maxHp * 0.45); // Sana 45% del max
            run.hp = Math.min(run.maxHp, run.hp + healAmount);
            logCombat(`🧪 Bebes una poción y te curas +${healAmount} HP.`);
            triggerSpriteVisualEffect('combat-player-sprite', 'potion-heal', `+${healAmount} HP`);
        } else {
            toggleCombatButtons(true);
            return; // No hay pociones
        }
    }

    updateCombatUI();

    // Comprobar si murió el enemigo
    if (currentEnemy.hp <= 0) {
        setTimeout(() => {
            handleCombatVictory();
        }, 800);
        return;
    }

    // --- TURNO ENEMIGO ---
    setTimeout(() => {
        // Habilidades pasivas de cartas al inicio del turno enemigo
        // Quemar enemigo (Ataque Ígneo - Carta Legendaria)
        if (run.burn && combatRound > 0) {
            currentEnemy.hp = Math.max(0, currentEnemy.hp - 6);
            logCombat(`🔥 Quemadura inflige 6 de daño al enemigo.`);
            triggerSpriteVisualEffect('combat-enemy-sprite', 'attack-slash', '🔥 -6');
            updateCombatUI();
            
            if (currentEnemy.hp <= 0) {
                setTimeout(() => {
                    handleCombatVictory();
                }, 800);
                return;
            }
        }

        triggerSpriteEffect('combat-enemy-sprite', 'attacking');

        if (enemyAction.type === 'attack') {
            // --- CÁLCULO EVASIÓN ---
            const rollEva = Math.random() * 100;
            const isDodged = rollEva < (run.eva || 0);

            if (isDodged) {
                audio.playShield(); // Sonido especial evasión
                triggerSpriteEffect('combat-player-sprite', 'damaged');
                logCombat(`💨 ¡ESQUIVADO! Evades con éxito el ataque de ${currentEnemy.name}.`);
                triggerSpriteVisualEffect('combat-player-sprite', '', '💨 ESQUIVADO');

                // Especialista Táctico (Carta Rara)
                if (run.evadeShield) {
                    playerShield += 10;
                    logCombat(`🧠 Especialista Táctico otorga +10 de Escudo por esquivar.`);
                    triggerSpriteVisualEffect('combat-player-sprite', 'shield-block', `+10 🛡️`);
                }
            } else {
                audio.playHit();
                let rawDmg = enemyAction.value;
                // Mitigación por defensa y escudo
                let mit = playerDefending ? run.def * 2 : run.def;
                let finalDmg = Math.max(1, rawDmg - mit);

                // Resonancia de Diamante (Carta Legendaria de Zona 2)
                if (run.diamondResonance && (run.hp < run.maxHp * 0.40)) {
                    finalDmg = Math.max(1, Math.round(finalDmg / 2));
                    logCombat(`💎 Resonancia de Diamante reduce a la mitad el daño recibido (${finalDmg}).`);
                }

                // Absorción por escudo del jugador
                if (playerShield > 0) {
                    if (finalDmg <= playerShield) {
                        playerShield -= finalDmg;
                        logCombat(`🛡️ Tu escudo absorbió ${finalDmg} de daño.`);
                        triggerSpriteVisualEffect('combat-player-sprite', 'shield-block', `🛡️ -${finalDmg}`);
                        finalDmg = 0;
                    } else {
                        finalDmg -= playerShield;
                        logCombat(`🛡️ Tu escudo absorbió ${playerShield} de daño y se rompió.`);
                        triggerSpriteVisualEffect('combat-player-sprite', 'shield-block', `💔 Escudo Roto`);
                        playerShield = 0;
                    }
                }

                if (finalDmg > 0) {
                    run.hp = Math.max(0, run.hp - finalDmg);
                    triggerSpriteEffect('combat-player-sprite', 'damaged');
                    logCombat(`💥 ${currentEnemy.name} te inflige ${finalDmg} de daño.`);
                    triggerSpriteVisualEffect('combat-player-sprite', 'attack-slash', `-${finalDmg}`);
                }

                // Espinas Afiladas (Carta Rara - Daño reflejado)
                if (run.thorns > 0 && finalDmg > 0) {
                    currentEnemy.hp = Math.max(0, currentEnemy.hp - run.thorns);
                    logCombat(`🌵 Espinas devuelven ${run.thorns} de daño al enemigo.`);
                    triggerSpriteVisualEffect('combat-enemy-sprite', 'attack-slash', `🌵 -${run.thorns}`);
                    updateCombatUI();
                }
            }

        } else if (enemyAction.type === 'shield') {
            audio.playShield();
            enemyShield += enemyAction.value;
            logCombat(`🛡️ ${currentEnemy.name} genera +${enemyAction.value} de escudo.`);
            triggerSpriteVisualEffect('combat-enemy-sprite', 'shield-block', `+${enemyAction.value} 🛡️`);
        } else if (enemyAction.type === 'buff') {
            currentEnemy.atk += enemyAction.value;
            logCombat(`⚡ ${currentEnemy.name} se enfurece. ¡Su daño aumenta permanentemente!`);
            triggerSpriteVisualEffect('combat-enemy-sprite', '', `⚡ +${enemyAction.value} ATK`);
        }

        // Meditación (Carta Rara - Regeneración al final del turno)
        if (run.regen > 0 && run.hp > 0) {
            run.hp = Math.min(run.maxHp, run.hp + run.regen);
            logCombat(`🧘 Meditación te cura +${run.regen} HP.`);
            triggerSpriteVisualEffect('combat-player-sprite', 'potion-heal', `+${run.regen} HP`);
        }

        // Reset de Escudo de defensa temporal del turno
        if (playerDefending) {
            playerShield = Math.max(0, playerShield - (run.def * 1.5 + 4));
        }

        updateCombatUI();
        combatRound++;

        // Comprobar si murió el jugador
        if (run.hp <= 0) {
            // Comprobar si tiene Resurrección Fénix (Carta Legendaria)
            if (run.revives > 0 && run.usedRevives < run.revives) {
                run.usedRevives++;
                const reviveHp = Math.round(run.maxHp * 0.40);
                run.hp = reviveHp;
                logCombat(`🐦 ¡RESURRECCIÓN FÉNIX! Revives con ${reviveHp} HP.`);
                triggerSpriteVisualEffect('combat-player-sprite', 'potion-heal', `🐦 +${reviveHp} HP`);
                updateCombatUI();
                
                // Continuar combate
                calculateEnemyIntent();
                toggleCombatButtons(true);
            } else {
                setTimeout(() => {
                    handleCombatDefeat();
                }, 800);
            }
        } else {
            // Siguiente turno
            calculateEnemyIntent();
            toggleCombatButtons(true);
        }

    }, 800);
}

// Activar o desactivar botones de acción en combate
function toggleCombatButtons(enable) {
    document.getElementById('btn-combat-attack').disabled = !enable;
    document.getElementById('btn-combat-defend').disabled = !enable;
    
    const potBtn = document.getElementById('btn-combat-potion');
    potBtn.disabled = !enable || GameState.currentRun.potions === 0;
}

// Fin de combate: Victoria
function handleCombatVictory() {
    audio.playLevelUp();
    document.getElementById('modal-combat').classList.remove('active');
    
    const run = GameState.currentRun;
    
    // Obtener recompensas
    let xpGained = currentEnemy.xp;
    let goldGained = currentEnemy.gold;
    
    // Aplicar mejoras de cartas
    if (run.goldBonus > 0) {
        goldGained += run.goldBonus;
    }
    if (run.midas) {
        goldGained *= 2;
    }

    run.xp += xpGained;
    run.gold += goldGained;
    run.kills++;

    // Sed de Sangre (Carta Épica)
    if (run.bloodthirst) {
        run.maxHp += 4;
        run.hp = Math.min(run.maxHp, run.hp + 8);
        logMessage(`🩸 Sed de Sangre aumenta tu HP Máximo en +4 y te cura +8 HP.`, 'loot');
    }

    logMessage(`⚔️ ¡Victoria! Derrotaste a ${currentEnemy.name}. Ganas +${xpGained} XP y +${goldGained} Oro.`, 'loot');

    // Comprobar subida de nivel
    if (run.xp >= run.nextLevelXp) {
        triggerLevelUp();
    } else {
        updateGameHUD();
    }

    // Si derrotamos al jefe final, victoria absoluta de la run
    const isFinalBoss = (selectedGameMode === 'full') ? (currentEnemy.name === ENEMIES_POOL.finalBoss.name) : (currentEnemy.name === ENEMIES_POOL.boss.name);
    const isInfiniteBoss = (selectedGameMode === 'infinite' && currentEnemy.name === 'Custodio del Portal');
    const isMiniBoss = currentEnemy.name.startsWith("Mini-Jefe: ");

    if (isFinalBoss || isInfiniteBoss) {
        if (selectedGameMode === 'infinite') {
            logMessage(`🌀 ¡Has derrotado al Custodio del Portal! El portal interdimensional se activa.`, 'system');
            setTimeout(() => {
                transitionToNextLevel();
            }, 1000);
        } else {
            handleAbsoluteVictory();
        }
    } else if (isMiniBoss) {
        logMessage(`🌀 ¡Has derrotado al guardián! El portal del Nivel ${run.level} se abre ante ti.`, 'system');
        if (selectedGameMode === 'full') {
            setTimeout(() => {
                triggerRandomEquipmentDrop('epic');
            }, 1000);
        }
        setTimeout(() => {
            transitionToNextLevel();
        }, 2500);
    } else {
        if (selectedGameMode === 'full') {
            if (Math.random() < 0.15) {
                setTimeout(() => {
                    triggerRandomEquipmentDrop();
                }, 1000);
            }
        }
    }

    currentEnemy = null;
}

// Fin de combate: Derrota (Permadeath)
function handleCombatDefeat() {
    audio.playDeath();
    document.getElementById('modal-combat').classList.remove('active');
    
    const run = GameState.currentRun;
    
    // Calcular monedas permanentes obtenidas (moderadas para balance de progresión)
    // 0.4 monedas por casilla + 2 por muerte
    let permanentEarned = Math.round(run.currentNode * 0.4 + run.kills * 2);
    
    // Bonus por nivel
    if (selectedGameMode === 'infinite') {
        permanentEarned += (run.level - 1) * 15;
    } else {
        if (run.level === 2) permanentEarned += 10;
        if (run.level === 3) permanentEarned += 25;
        if (run.level === 4) permanentEarned += 45;
        if (run.level === 5) permanentEarned += 75;
    }

    GameState.permanentCoins += permanentEarned;

    // Actualizar Récord de clasificaciones si aplica
    const score = (run.level - 1) * 100 + run.currentNode;
    let levelName = "Bosque";
    if (selectedGameMode === 'infinite') {
        const names = ["Bosque", "Cavernas", "Volcán", "Ciudadela", "Singularidad"];
        const index = (run.level - 1) % 5;
        const cycle = Math.floor((run.level - 1) / 5) + 1;
        levelName = `${names[index]}${cycle > 1 ? ` (C${cycle})` : ''}`;
    } else {
        if (run.level === 2) levelName = "Cavernas";
        if (run.level === 3) levelName = "Volcán";
        if (run.level === 4) levelName = "Ciudadela";
        if (run.level === 5) levelName = "Singularidad";
    }

    // Registrar en leaderboard
    const newEntry = {
        name: `${GameState.playerName} (${CHARACTER_CLASSES[run.characterClass].name})`,
        levelName,
        node: run.currentNode,
        score,
        mode: selectedGameMode,
        isPlayer: true
    };
    GameState.highScores.push(newEntry);
    GameState.save();

    // Enviar puntuación al servidor global en línea de forma asíncrona
    enviarPuntuacionGlobal(newEntry.name, score, selectedGameMode);

    // Renderizar modal GameOver
    document.getElementById('gameover-title-icon').innerText = '💀';
    document.getElementById('gameover-title').innerText = 'Héroe Caído';
    document.getElementById('gameover-summary').innerText = 'Tus estadísticas se perdieron en el abismo gravitatorio.';
    
    document.getElementById('summary-run-zone').innerText = `Nivel ${run.level} (${levelName})`;
    document.getElementById('summary-run-node').innerText = `Casilla ${run.currentNode}`;
    document.getElementById('summary-run-kills').innerText = `${run.kills} enemigos`;
    document.getElementById('summary-run-coins').innerText = `${run.gold} Oro`;
    document.getElementById('summary-permanent-earned').innerText = permanentEarned;

    document.getElementById('modal-gameover').classList.add('active');
}

// Victoria total del juego
function handleAbsoluteVictory() {
    audio.playLevelUp();
    const run = GameState.currentRun;

    let permanentEarned = (selectedGameMode === 'full') ? 250 : 100;
    GameState.permanentCoins += permanentEarned;

    const maxScore = (selectedGameMode === 'full') ? 500 : 300;
    const finalLevelName = (selectedGameMode === 'full') ? 'Singularidad' : 'Volcán';

    // Registrar en el Leaderboard
    const newEntry = {
        name: `${GameState.playerName} (${CHARACTER_CLASSES[run.characterClass].name})`,
        levelName: '¡Completado!',
        node: 100,
        score: maxScore,
        mode: selectedGameMode,
        isPlayer: true
    };
    GameState.highScores.push(newEntry);
    GameState.save();

    // Enviar puntuación al servidor global en línea de forma asíncrona
    enviarPuntuacionGlobal(newEntry.name, maxScore, selectedGameMode);

    // Renderizar modal como Victoria
    document.getElementById('gameover-title-icon').innerText = '🏆';
    document.getElementById('gameover-title').innerText = '¡Victoria Absoluta!';
    document.getElementById('gameover-summary').innerText = 'Has conquistado todas las zonas gravitatorias y derrotado al Némesis.';
    
    document.getElementById('summary-run-zone').innerText = 'Completado';
    document.getElementById('summary-run-node').innerText = `Casilla 100 (${finalLevelName})`;
    document.getElementById('summary-run-kills').innerText = `${run.kills} enemigos`;
    document.getElementById('summary-run-coins').innerText = `${run.gold} Oro`;
    document.getElementById('summary-permanent-earned').innerText = permanentEarned;

    document.getElementById('modal-gameover').classList.add('active');
}

// =========================================================================
// 11. SISTEMA DE DRAFTING (LEVEL UP)
// =========================================================================
function triggerLevelUp() {
    audio.playLevelUp();
    const run = GameState.currentRun;
    
    run.levelInRun++;
    run.xp -= run.nextLevelXp;
    run.nextLevelXp = Math.round(run.nextLevelXp * 1.25); // Escalar XP requerida

    logMessage(`⭐ ¡Subiste de Nivel! Ahora eres Nivel ${run.levelInRun}.`, 'system');

    // Seleccionar 3 cartas aleatorias únicas de DRAFT_CARDS (filtradas por zona)
    const selectedCards = [];
    const levelIndex = ((run.level - 1) % 5) + 1;
    const poolCopy = DRAFT_CARDS.filter(card => {
        if (card.allowedZones && !card.allowedZones.includes(levelIndex)) {
            return false;
        }
        return true;
    });

    // Lógica de rarezas ponderada: probabilidad inicial de cartas buenas baja, escala con nivel y suerte
    function getWeightedRarity() {
        const luckModifier = (run.lck || 0) * 0.003;
        const levelModifier = (run.levelInRun - 1) * 0.01;
        const rollModifier = luckModifier + levelModifier;
        const roll = Math.random() + rollModifier;
        
        if (roll >= 0.99) return 'legendary';
        if (roll >= 0.94) return 'epic';
        if (roll >= 0.79) return 'rare';
        return 'common';
    }

    while (selectedCards.length < 3 && poolCopy.length > 0) {
        const targetRarity = getWeightedRarity();
        // Filtrar pool por rareza
        let matched = poolCopy.filter(c => c.rarity === targetRarity);
        
        // Si no hay de esa rareza en el pool, tomar lo que sea
        if (matched.length === 0) matched = poolCopy;

        const randomIndex = Math.floor(Math.random() * matched.length);
        const selectedCard = matched[randomIndex];

        // Añadir a seleccionados y borrar del pool de copia temporal
        selectedCards.push(selectedCard);
        const indexInCopy = poolCopy.findIndex(c => c.id === selectedCard.id);
        if (indexInCopy !== -1) poolCopy.splice(indexInCopy, 1);
    }

    // Renderizar cartas en el modal
    const draftContainer = document.getElementById('draft-cards-container');
    draftContainer.innerHTML = '';

    selectedCards.forEach(card => {
        const cardDiv = document.createElement('div');
        cardDiv.className = 'draft-card';
        if (card.allowedZones) {
            cardDiv.classList.add('zone-card');
            cardDiv.classList.add('zone-card-level-' + levelIndex);
            cardDiv.classList.add('zone-card-rarity-' + card.rarity);
        }
        cardDiv.style.setProperty('--rarity-color', `var(--rarity-${card.rarity})`);
        cardDiv.style.setProperty('--rarity-glow', `var(--rarity-${card.rarity}-glow, rgba(255,255,255,0.05))`);
        
        // Colores de glow CSS específicos
        let glowColor = 'rgba(255,255,255,0.1)';
        if (card.rarity === 'rare') glowColor = 'rgba(59, 130, 246, 0.4)';
        else if (card.rarity === 'epic') glowColor = 'rgba(168, 85, 247, 0.4)';
        else if (card.rarity === 'legendary') glowColor = 'rgba(234, 179, 8, 0.5)';
        
        cardDiv.style.setProperty('--rarity-glow', glowColor);

        cardDiv.innerHTML = `
            <div class="draft-card-rarity">${translateRarity(card.rarity)}</div>
            <div class="draft-card-icon">${card.icon}</div>
            <h3 class="draft-card-title">${card.name}</h3>
            <p class="draft-card-desc">${card.desc}</p>
        `;

        cardDiv.onclick = () => {
            selectDraftCard(card);
        };

        draftContainer.appendChild(cardDiv);
    });

    // Abrir modal
    document.getElementById('modal-draft').classList.add('active');
}

function translateRarity(rarity) {
    if (rarity === 'common') return 'Común';
    if (rarity === 'rare') return 'Raro';
    if (rarity === 'epic') return 'Épico';
    return 'Legendario';
}

function selectDraftCard(card) {
    audio.playHeal();
    const run = GameState.currentRun;
    
    // Aplicar efecto de la carta
    card.effect(run);
    
    // Registrar en run
    run.activeCards.push(card);
    
    logMessage(`⭐ Elegiste la mejora: [${card.name}].`, 'loot');

    // Cerrar modal
    document.getElementById('modal-draft').classList.remove('active');

    // Comprobar si sube de nivel nuevamente por XP restante acumulada
    if (run.xp >= run.nextLevelXp) {
        setTimeout(() => {
            triggerLevelUp();
        }, 300);
    } else {
        updateGameHUD();
    }
}

// =========================================================================
// 12. TRANSICIÓN DE NIVELES (CAMBIO DE BIOMA)
// =========================================================================
function transitionToNextLevel() {
    const run = GameState.currentRun;
    
    run.level++;
    run.currentNode = 1;
    
    // Cambiar clases de tema
    const themeIndex = ((run.level - 1) % 5) + 1;
    document.body.className = `theme-level-${themeIndex}`;

    // Generar nuevos nodos
    run.nodes = generateNodesForLevel(run.level);

    // Dibujar y renderizar
    drawPathConnections(run.nodes, run.level);
    renderNodesOnMap(run.nodes);
    updatePlayerTokenPosition(false);
    updateGameHUD();

    let levelName = "Las Cavernas de Cristal";
    if (selectedGameMode === 'infinite') {
        const names = ["Bosque Sagrado", "Cavernas de Cristal", "Volcán del Vacío", "Ciudadela Olvidada", "Núcleo de la Singuralidad"];
        const index = (run.level - 1) % 5;
        const cycle = Math.floor((run.level - 1) / 5) + 1;
        levelName = `${names[index]}${cycle > 1 ? ` (Ciclo ${cycle})` : ''}`;
    } else {
        if (run.level === 2) levelName = "Las Cavernas de Cristal";
        if (run.level === 3) levelName = "El Volcán del Vacío";
        if (run.level === 4) levelName = "La Ciudadela Olvidada";
        if (run.level === 5) levelName = "El Núcleo de la Singuralidad";
    }

    logMessage(`🌀 ¡Portal cruzado con éxito! Has entrado en la Zona ${run.level}: ${levelName}.`, 'system');

    // Actualizar audio ambiental
    audio.startBackgroundMusic(run.level);
}

// =========================================================================
// 13. EVENTOS DE ANOMALÍAS
// =========================================================================
const EVENTS_POOL = [
    {
        title: "Altar Brillante",
        icon: "🌟",
        desc: "Te encuentras con un altar de piedra flotante cubierto de líquenes brillantes. Un zumbido eléctrico en tu cabeza te susurra secretos a cambio de tu fuerza vital.",
        choices: [
            {
                text: "Ofrendar sangre (Pierdes 18 HP, Ganas +50 XP)",
                req: (r) => r.hp > 20,
                act: (r) => { r.hp -= 18; r.xp += 50; return "Derramas sangre sobre las runas. La energía arcana asciende llenándote de sabiduría."; }
            },
            {
                text: "Ofrendar oro (Entregas 20 Oro, Ganas +3 permanentemente de Ataque)",
                req: (r) => r.gold >= 20,
                act: (r) => { r.gold -= 20; r.atk += 3; return "Tiras las monedas al pozo del altar. Sientes que tu espada se envuelve en un fulgor de poder."; }
            },
            {
                text: "Ignorar el altar y continuar tu viaje",
                req: (r) => true,
                act: (r) => "Prefieres no arriesgarte con reliquias extrañas y sigues tu sendero."
            }
        ]
    },
    {
        title: "Mercader Herido",
        icon: "🩹",
        desc: "Un comerciante de una zona lejana se encuentra recostado contra una roca, quejándose. Su pierna está atrapada por una piedra magnética.",
        choices: [
            {
                text: "Ayudarle y curarle (Gastas una poción, te premia con +30 Oro)",
                req: (r) => r.potions >= 1,
                act: (r) => { r.potions--; r.gold += 30; return "Le ofreces tu poción y le liberas. En agradecimiento, te entrega una bolsa con algunas monedas de oro."; }
            },
            {
                text: "Robarle descaradamente (Suerte afecta la probabilidad de éxito)",
                req: (r) => true,
                act: (r) => {
                    // La suerte base del personaje aumenta la probabilidad de robo (50% base + lck) hasta un tope de 90%
                    const successChance = Math.min(0.90, 0.50 + (r.lck || 0) * 0.01);
                    if (Math.random() < successChance) {
                        r.gold += 20;
                        return `Hurgas sigilosamente en sus sacos y logras sustraer 20 de oro. (Éxito del ${Math.round(successChance * 100)}% por tu Suerte).`;
                    } else {
                        setTimeout(() => { startCombat(false); }, 1500);
                        return `¡Te atrapa con las manos en la masa! Saca una daga y te ataca furioso. (Fallo con probabilidad del ${Math.round((1 - successChance) * 100)}%).`;
                    }
                }
            },
            {
                text: "Seguir de largo sin interferir",
                req: (r) => true,
                act: (r) => "Ignoras sus lamentos y prosigues tu camino."
            }
        ]
    },
    {
        title: "Anomalía Temporal",
        icon: "⏳",
        desc: "Una grieta brillante en el tejido temporal se abre ante ti. Muestra destellos de tu pasado y futuro alternativos.",
        choices: [
            {
                text: "Cruzar el portal temporal (Ganas +10 Max HP y te cura, pero pierdes 25 XP)",
                req: (r) => true,
                act: (r) => { r.maxHp += 10; r.hp = Math.min(r.maxHp, r.hp + 30); r.xp = Math.max(0, r.xp - 25); return "Alteras tu línea temporal. Te sientes más robusto pero olvidas conocimientos valiosos."; }
            },
            {
                text: "Estabilizar la anomalía (Ganas 1 Poción de salud y +8 de Oro)",
                req: (r) => true,
                act: (r) => { r.potions++; r.gold += 8; return "Usas tu equipamiento para cerrar la grieta. La energía condensada se materializa en suministros útiles."; }
            }
        ]
    },
    // Zona 1: Bosque
    {
        title: "Ninfas del Claro",
        icon: "🧚‍♀️",
        allowedLevels: [1],
        desc: "Encuentras un claro lleno de ninfas que danzan y te invitan a unirte a su coro sagrado.",
        choices: [
            {
                text: "Cantar con ellas (Ganas +15 XP y recuperas 15 HP)",
                req: (r) => true,
                act: (r) => { r.xp += 15; r.hp = Math.min(r.maxHp, r.hp + 15); return "Cantas una antigua melodía. El claro resplandece y te sientes revitalizado."; }
            },
            {
                text: "Robar sus flores mágicas (Ganas +15 Oro, pero te maldicen perdiendo 2 de Defensa permanentemente)",
                req: (r) => r.def >= 2,
                act: (r) => { r.gold += 15; r.def -= 2; return "Tomas las flores a la fuerza. Una brisa gélida recorre tu cuerpo debilitando tu resistencia."; }
            }
        ]
    },
    {
        title: "Espinas Susurrantes",
        icon: "🌳",
        allowedLevels: [1],
        desc: "Un denso muro de zarzas espinosas bloquea tu camino. Sientes que vibran con energía mágica y parecen susurrar palabras de advertencia.",
        choices: [
            {
                text: "Abrir camino por la fuerza (Pierdes 10 HP, pero encuentras un arma común)",
                req: (r) => r.hp > 12,
                act: (r) => { r.hp -= 10; triggerRandomEquipmentDrop('common'); return "Cortas las zarzas espinosas sufriendo algunos arañazos, pero en el centro hallas un arma abandonada."; }
            },
            {
                text: "Rodear el muro pacientemente (Consumes tiempo, pierdes 1 Poción pero ganas +25 XP)",
                req: (r) => r.potions >= 1,
                act: (r) => { r.potions--; r.xp += 25; return "Usas una poción para curar el cansancio de una ruta mucho más larga, adquiriendo valiosa experiencia del terreno."; }
            }
        ]
    },
    // Zona 2: Cavernas
    {
        title: "Geoda Resonante",
        icon: "💎",
        allowedLevels: [2],
        desc: "Encuentras una geoda gigante de cristal vibrando a una frecuencia inaudible. Una distorsión de suerte altera tu destino.",
        choices: [
            {
                text: "Canalizar la energía del cristal (Ganas +15% de Suerte y +10 de Oro)",
                req: (r) => true,
                act: (r) => { r.lck = (r.lck || 0) + 15; r.gold += 10; return "Tocas el cristal resonante. Una vibración afortunada recorre tus venas y materializa unas monedas."; }
            },
            {
                text: "Romper la geoda (Pierdes 10% de Crítico permanentemente, pero ganas un cofre de equipo Raro)",
                req: (r) => (r.crit || 0) >= 10,
                act: (r) => { r.crit -= 10; triggerRandomEquipmentDrop('rare'); return "Golpeas con fuerza la geoda. El estallido rompe parte de tu concentración crítica, pero revela un equipamiento valioso."; }
            }
        ]
    },
    {
        title: "Eco de la Mina",
        icon: "🛒",
        allowedLevels: [2],
        desc: "Una vagoneta de mina descarrilada contiene restos de excavaciones antiguas. El eco de los mineros caídos resuena en las paredes.",
        choices: [
            {
                text: "Buscar tesoros ocultos (Ganas +25 Oro, pero activa un combate sorpresa)",
                req: (r) => true,
                act: (r) => { r.gold += 25; setTimeout(() => { startCombat(false); }, 1500); return "Hurgas en la vagoneta y encuentras pepitas de oro antiguas, ¡pero el eco de la mina despierta a un espíritu hostil!"; }
            },
            {
                text: "Rezar por los mineros (Ganas +10 de HP máximo y te cura +10 HP)",
                req: (r) => true,
                act: (r) => { r.maxHp += 10; r.hp += 10; return "Haces una pausa solemne. Las almas de los mineros descansan en paz y te otorgan una bendición de salud."; }
            }
        ]
    },
    // Zona 3: Volcán
    {
        title: "Altar de Lava",
        icon: "🔥",
        allowedLevels: [3],
        desc: "Te topas con una grieta de lava fundida que brota de un altar pétreo. La energía calórica es ideal para templar y purificar el acero.",
        choices: [
            {
                text: "Templar tu arma en la lava (Ganas +4 de Ataque permanentemente, pero pierdes 15 HP)",
                req: (r) => r.hp > 18,
                act: (r) => { r.atk += 4; r.hp -= 15; return "Sumerges tu arma y la expones a las llamas del Vacío. El calor abrasador te hiere las manos, pero el filo del arma ahora es temible."; }
            },
            {
                text: "Ofrecer oro para calmar las llamas (Pierdes 20 Oro, Ganas +2 Pociones)",
                req: (r) => r.gold >= 20,
                act: (r) => { r.gold -= 20; r.potions += 2; return "Arrojas oro al pozo de fuego. Un vapor curativo brota y consigues condensar dos valiosas pociones de salud."; }
            }
        ]
    },
    {
        title: "Vientos de Ceniza",
        icon: "💨",
        allowedLevels: [3],
        desc: "Una densa cortina de humo y ceniza sulfurosa sopla con violencia. Apenas puedes respirar y tus ojos arden.",
        choices: [
            {
                text: "Avanzar a ciegas (Pierdes 12 HP y 10 de Oro)",
                req: (r) => r.hp > 15,
                act: (r) => { r.hp -= 12; r.gold = Math.max(0, r.gold - 10); return "Cruzas tosiendo la nube tóxica. Pierdes salud y algunas monedas se caen de tu zurrón entre las cenizas."; }
            },
            {
                text: "Usas corrientes gravitatorias para disipar el gas (Ganas +30 XP)",
                req: (r) => true,
                act: (r) => { r.xp += 30; return "Manipulas las corrientes gravitatorias para desviar el humo a tu alrededor. Cruzas seguro y aprendes del flujo del viento."; }
            }
        ]
    },
    // Zona 4: Ciudadela
    {
        title: "Mecanismo Oxidado",
        icon: "⚙️",
        allowedLevels: [4],
        desc: "Un complejo rompecabezas de engranajes arcanos y latón oxidado bloquea una compuerta metálica de la ciudadela.",
        choices: [
            {
                text: "Resolver el rompecabezas (Ganas +40 XP e incrementas tu Crítico en +5% permanentemente)",
                req: (r) => true,
                act: (r) => { r.xp += 40; r.crit = (r.crit || 0) + 5; return "Alineas los engranajes con cuidado. El mecanismo se activa con un chasquido, agudizando tus reflejos analíticos."; }
            },
            {
                text: "Forzar la compuerta (Pierdes 15 HP, pero consigues un equipamiento Raro)",
                req: (r) => r.hp > 18,
                act: (r) => { r.hp -= 15; triggerRandomEquipmentDrop('rare'); return "Usas tu cuerpo para palanquear la puerta. Te lesionas un hombro, pero logras extraer una reliquia guardada dentro."; }
            }
        ]
    },
    {
        title: "Batería Arcana",
        icon: "🔋",
        allowedLevels: [4],
        desc: "Un generador de energía magnética y relámpagos flotantes zumba en silencio. Su núcleo brilla con electricidad condensada.",
        choices: [
            {
                text: "Sobrecargar la batería (Ganas +30 Oro y +20 XP, pero pierdes 8 HP)",
                req: (r) => r.hp > 10,
                act: (r) => { r.gold += 30; r.xp += 20; r.hp -= 8; return "Provocas un cortocircuito. La explosión te descarga energía dañina, pero expulsa valiosos residuos arcanos y oro."; }
            },
            {
                text: "Drenar energía defensiva (Ganas +4 Defensa permanentemente, pero pierdes 20 XP)",
                req: (r) => r.xp >= 20,
                act: (r) => { r.def += 4; r.xp -= 20; return "Absorbes el campo estático de la batería para reforzar tu blindaje. La energía altera temporalmente tu memoria de combate."; }
            }
        ]
    },
    // Zona 5: Singularidad
    {
        title: "Horizonte Gravitatorio",
        icon: "🌌",
        allowedLevels: [5],
        desc: "Te aproximas al borde de un mini-agujero negro. La gravedad distorsiona el espacio y el tiempo a tu alrededor.",
        choices: [
            {
                text: "Someterse a la gravedad (Ganas +50 XP y curas todo tu HP, pero pierdes 30 Oro)",
                req: (r) => r.gold >= 30,
                act: (r) => { r.xp += 50; r.hp = r.maxHp; r.gold -= 30; return "Dejas que la marea de gravedad realinee tus átomos. Curas tus heridas por completo, aunque algunas monedas son succionadas al infinito."; }
            },
            {
                text: "Estudiar la singularidad (Ganas +20% de Suerte y +10% de Crítico permanentemente)",
                req: (r) => true,
                act: (r) => { r.lck = (r.lck || 0) + 20; r.crit = (r.crit || 0) + 10; return "Observas fijamente la curvatura de la luz. Tu mente se expande, mejorando drásticamente tu percepción y fortuna."; }
            }
        ]
    },
    {
        title: "Espejo de Antimateria",
        icon: "🪞",
        allowedLevels: [5],
        desc: "Una superficie cristalina de antimateria pura flota en el vacío. Al tocarla, se materializa una copia exacta de tu reflejo con intenciones hostiles.",
        choices: [
            {
                text: "Luchar contra tu reflejo (Ganas una recompensa de equipamiento Épico, pero te cuesta 20 HP)",
                req: (r) => r.hp > 25,
                act: (r) => { r.hp -= 20; triggerRandomEquipmentDrop('epic'); return "Combates contra tu propia sombra. Vences tras un extenuante duelo mental y el espejo se quiebra soltando una reliquia épica."; }
            },
            {
                text: "Romper el espejo desde lejos (Pierdes 15 Oro por la onda expansiva, pero ganas +30 XP)",
                req: (r) => r.gold >= 15,
                act: (r) => { r.gold -= 15; r.xp += 30; return "Lanzas un proyectil para romper el espejo. La pequeña explosión aniquila algunas monedas de tu inventario, pero ganas experiencia."; }
            }
        ]
    },
    // Eventos Generales nuevos
    {
        title: "Mercader de Dados",
        icon: "🎲",
        desc: "Un bardo errante te ofrece jugar un juego de dados gravitatorios. Apuesta algo de oro y deja que el destino decida.",
        choices: [
            {
                text: "Apostar fuerte (Gastas 15 Oro, tienes probabilidad de ganar +40 Oro)",
                req: (r) => r.gold >= 15,
                act: (r) => {
                    r.gold -= 15;
                    const successChance = Math.min(0.90, 0.50 + (r.lck || 0) * 0.01);
                    if (Math.random() < successChance) {
                        r.gold += 40;
                        return `¡Lanzas un doble seis! Ganas el premio de 40 de Oro. (Éxito influenciado por tu Suerte).`;
                    } else {
                        return `Lanzas un uno y un dos. El mercader recoge tu oro con una sonrisa burlona.`;
                    }
                }
            },
            {
                text: "Rehusar jugar",
                req: (r) => true,
                act: (r) => "Prefieres no tentar a la suerte en este momento y continúas caminando."
            }
        ]
    },
    {
        title: "Manantial Gravitatorio",
        icon: "⛲",
        desc: "Una fuente de agua pura desafía la gravedad, flotando en esferas líquidas en medio del sendero.",
        choices: [
            {
                text: "Beber del manantial (Curas 25 HP y ganas +15 XP)",
                req: (r) => true,
                act: (r) => { r.hp = Math.min(r.maxHp, r.hp + 25); r.xp += 15; return "Bebes las esferas de agua flotantes. Un sabor fresco y rejuvenecedor te llena de energía y vigor."; }
            },
            {
                text: "Embotellar el agua (Consigues +1 Poción, gastas 5 Oro por el frasco)",
                req: (r) => r.gold >= 5,
                act: (r) => { r.gold -= 5; r.potions++; return "Utilizas un frasco de tu equipo para capturar una esfera líquida, creando una poción de salud instantánea."; }
            }
        ]
    }
];

function triggerEvent() {
    const run = GameState.currentRun;
    // Filtrar eventos por zona actual (levelIndex)
    const levelIndex = ((run.level - 1) % 5) + 1;
    const eligibleEvents = EVENTS_POOL.filter(e => !e.allowedLevels || e.allowedLevels.includes(levelIndex));
    // Elegir evento aleatorio de los elegibles
    const event = eligibleEvents[Math.floor(Math.random() * eligibleEvents.length)];

    document.getElementById('event-icon').innerText = event.icon;
    document.getElementById('event-title').innerText = event.title;
    document.getElementById('event-description').innerText = event.desc;

    const choicesContainer = document.getElementById('event-choices');
    choicesContainer.innerHTML = '';

    event.choices.forEach(ch => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        
        const isAllowed = ch.req(run);
        btn.disabled = !isAllowed;
        
        btn.innerHTML = `
            <span>${ch.text}</span>
            <span class="choice-outcome-text">${isAllowed ? '' : '🔒 No cumples requisitos'}</span>
        `;

        btn.onclick = () => {
            audio.playClick();
            const outcome = ch.act(run);
            logMessage(`❓ Evento [${event.title}]: ${outcome}`, 'system');
            
            // Cerrar modal
            document.getElementById('modal-event').classList.remove('active');
            
            // Comprobar subida de nivel por si ganó XP
            if (run.xp >= run.nextLevelXp) {
                triggerLevelUp();
            } else {
                updateGameHUD();
            }
        };

        choicesContainer.appendChild(btn);
    });

    document.getElementById('modal-event').classList.add('active');
}

// =========================================================================
// 14. TIENDA DE RUN
// =========================================================================
function openShop() {
    const run = GameState.currentRun;
    document.getElementById('shop-player-gold').innerText = run.gold;

    const grid = document.getElementById('shop-items-grid');
    grid.innerHTML = '';

    const contentEl = document.querySelector('#modal-shop .modal-content');
    const levelIndex = ((run.level - 1) % 5) + 1;
    if (contentEl) {
        contentEl.className = 'modal-content shop-content glass shop-theme-level-' + levelIndex;
    }

    const shopTitle = document.querySelector('#modal-shop .shop-header h2');
    const shopWelcome = document.querySelector('#modal-shop .shop-welcome');

    const shopThemes = {
        1: { title: '🍃 Silvano, el Druida Errante', welcome: '"El bosque nos provee a todos, viajero... pero estas pociones requieren de monedas."' },
        2: { title: '💎 Kaelen, Excavador de Cristal', welcome: '"Cristales relucientes y gemas puras... ¿Listo para comerciar?"' },
        3: { title: '🔥 Vulcano, el Herrero del Núcleo', welcome: '"¡Forjado a fuego y magma! El mejor equipamiento para aguantar el calor."' },
        4: { title: '⚙️ Mecanismo-X, Arqueólogo Autómata', welcome: '"Bip... Iniciando protocolo de comercio. Analizando piezas de repuesto tácticas."' },
        5: { title: '🌀 El Observador Interdimensional', welcome: '"El tiempo y el espacio convergen aquí... Consigue lo que necesites antes de que desaparezca."' }
    };

    if (shopTitle && shopThemes[levelIndex]) {
        shopTitle.innerText = shopThemes[levelIndex].title;
    }
    if (shopWelcome && shopThemes[levelIndex]) {
        shopWelcome.innerText = shopThemes[levelIndex].welcome;
    }

    const basicItems = [
        { id: 'pot', name: 'Poción de Salud', icon: '🧪', desc: 'Sana 40 HP inmediatamente al usarse en combate.', cost: 15, buy: (r) => r.potions++ },
        { id: 'elixir', name: 'Elixir de Experiencia', icon: '🧪', desc: 'Te concede +40 de XP instantáneos.', cost: 20, buy: (r) => r.xp += 40 }
    ];

    const exclusiveItems = {
        1: { id: 'exclusive_z1', name: 'Baya de Vida Silvestre', icon: '🍒', desc: 'Consumible silvestre. Aumenta permanentemente +2 HP Máx y cura 12 HP.', cost: 12, buy: (r) => { r.maxHp += 2; r.hp = Math.min(r.maxHp, r.hp + 12); } },
        2: { id: 'exclusive_z2', name: 'Polvo de Cristal Estelar', icon: '✨', desc: 'Cristal molido. Aumenta permanentemente +3% Crítico y otorga +5 XP.', cost: 15, buy: (r) => { r.crit = (r.crit || 0) + 3; r.xp += 5; } },
        3: { id: 'exclusive_z3', name: 'Magma Templado', icon: '🌋', desc: 'Esencia volcánica. Aumenta permanentemente +2 de Daño de ataque base.', cost: 18, buy: (r) => { r.atk += 2; } },
        4: { id: 'exclusive_z4', name: 'Engranaje de Refuerzo', icon: '⚙️', desc: 'Pieza de repuesto. Aumenta permanentemente +2 de Defensa base.', cost: 18, buy: (r) => { r.def += 2; } },
        5: { id: 'exclusive_z5', name: 'Núcleo Singular', icon: '🌌', desc: 'Núcleo interdimensional. Aumenta permanentemente +5% Suerte y cura 10 HP.', cost: 22, buy: (r) => { r.lck = (r.lck || 0) + 5; r.hp = Math.min(r.maxHp, r.hp + 10); } }
    };

    let itemsToDisplay = [...basicItems];
    const exclusive = exclusiveItems[levelIndex];
    if (exclusive) {
        const purchases = (run.exclusivePurchases && run.exclusivePurchases[exclusive.id]) || 0;
        if (purchases < 2) {
            itemsToDisplay.push(exclusive);
        }
    }

    if (selectedGameMode === 'classic' || selectedGameMode === 'infinite') {
        itemsToDisplay.push(
            { id: 'sharp', name: 'Afilado Rúnico', icon: '⚔️', desc: 'Mejora tu espada. Aumenta permanentemente +2 de Daño base.', cost: 25, buy: (r) => r.atk += 2 },
            { id: 'plate', name: 'Placa Gravitatoria', icon: '🛡️', desc: 'Refuerza tu armadura. Aumenta permanentemente +2 de Defensa base.', cost: 25, buy: (r) => r.def += 2 }
        );
    } else {
        if (shopEquipmentItems.length === 0) {
            const wpn = rollRandomEquipment();
            const arm = rollRandomEquipment();
            
            shopEquipmentItems = [];
            if (wpn) shopEquipmentItems.push(wpn);
            if (arm) shopEquipmentItems.push(arm);
        }

        shopEquipmentItems.forEach(eq => {
            let cost = 30;
            if (eq.rarity === 'rare') cost = 50;
            if (eq.rarity === 'epic') cost = 80;
            if (eq.rarity === 'legendary') cost = 120;

            const statStrings = [];
            for (const [s, v] of Object.entries(eq.stats)) {
                statStrings.push(`+${v} ${s.toUpperCase()}`);
            }

            itemsToDisplay.push({
                id: eq.id,
                name: eq.name,
                icon: eq.icon,
                desc: `Equipo (${translateRarity(eq.rarity)}): ${statStrings.join(', ')}`,
                cost: cost,
                isEquipment: true,
                itemData: eq
            });
        });
    }

    itemsToDisplay.forEach(item => {
        const actualCost = run.characterClass === 'bardo' ? Math.max(5, item.cost - 2) : item.cost;
        const canBuy = run.gold >= actualCost;

        const div = document.createElement('div');
        div.className = 'shop-item';
        
        if (item.isEquipment) {
            div.style.borderColor = `var(--rarity-${item.itemData.rarity})`;
            div.style.boxShadow = `inset 0 0 5px var(--rarity-${item.itemData.rarity}-glow, rgba(0,0,0,0))`;
        }

        div.innerHTML = `
            <div class="shop-item-info">
                <span class="shop-item-icon">${item.icon}</span>
                <div>
                    <span class="shop-item-name" style="${item.isEquipment ? `color: var(--rarity-${item.itemData.rarity}); font-weight: bold;` : ''}">${item.name}</span>
                    <span class="shop-item-desc">${item.desc}</span>
                </div>
            </div>
            <div class="shop-buy-action">
                <span class="shop-item-price">${actualCost} 🪙</span>
                <button class="btn btn-unlock btn-small" id="buy-btn-${item.id}" ${canBuy ? '' : 'disabled'}>
                    Comprar
                </button>
            </div>
        `;
        grid.appendChild(div);

        document.getElementById(`buy-btn-${item.id}`).onclick = () => {
            buyShopItemNew(item, actualCost);
        };
    });

    document.getElementById('modal-shop').classList.add('active');
}

function buyShopItemNew(item, cost) {
    const run = GameState.currentRun;
    if (run.gold >= cost) {
        audio.playHeal();
        run.gold -= cost;

        if (item.isEquipment) {
            equipItem(item.itemData);
            logMessage(`🛒 Compraste y equipaste: [${item.name}].`, 'loot');
            shopEquipmentItems = shopEquipmentItems.filter(eq => eq.id !== item.id);
        } else {
            if (item.id && item.id.startsWith('exclusive_z')) {
                run.exclusivePurchases = run.exclusivePurchases || {};
                run.exclusivePurchases[item.id] = (run.exclusivePurchases[item.id] || 0) + 1;
            }
            if (item.buy) {
                item.buy(run);
            } else {
                if (item.id === 'pot') {
                    run.potions++;
                } else if (item.id === 'elixir') {
                    run.xp += 40;
                }
            }
            logMessage(`🛒 Compraste un artículo: [${item.name}].`, 'loot');
        }

        if (run.voidBet) {
            run.def = 0;
        }

        document.getElementById('shop-player-gold').innerText = run.gold;
        updateGameHUD();
        openShop();
        
        if (run.xp >= run.nextLevelXp) {
            document.getElementById('modal-shop').classList.remove('active');
            triggerLevelUp();
        }
    }
}

// =========================================================================
// 15. INICIALIZACIÓN DE COMPORTAMIENTOS DOM
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Cargar datos desde LocalStorage
    GameState.load();

    // 2. Vincular formulario de registro
    const registerBtn = document.getElementById('btn-register-submit');
    const inputName = document.getElementById('input-player-name');
    const registerError = document.getElementById('register-error');

    if (registerBtn && inputName) {
        registerBtn.onclick = () => {
            const name = inputName.value.trim();
            if (name.length > 0 && name.length <= 14) {
                GameState.playerName = name;
                GameState.save();
                audio.playHeal();
                showScreen('screen-camp');
            } else {
                audio.playDeath();
                if (registerError) registerError.classList.remove('hidden');
            }
        };

        inputName.oninput = () => {
            if (registerError) registerError.classList.add('hidden');
        };
        
        // Soporte para Enter key
        inputName.onkeydown = (e) => {
            if (e.key === 'Enter') registerBtn.click();
        };
    }

    // 3. Vincular navegación del Campamento Base
    const btnGotoModes = document.getElementById('btn-goto-modes');
    if (btnGotoModes) {
        btnGotoModes.onclick = () => {
            audio.playClick();
            showScreen('screen-modes');
        };
    }

    const btnGotoUpgrades = document.getElementById('btn-goto-upgrades');
    if (btnGotoUpgrades) {
        btnGotoUpgrades.onclick = () => {
            audio.playClick();
            showScreen('screen-upgrades');
        };
    }

    const btnGotoLeaderboard = document.getElementById('btn-goto-leaderboard');
    if (btnGotoLeaderboard) {
        btnGotoLeaderboard.onclick = () => {
            audio.playClick();
            showScreen('screen-leaderboard');
        };
    }

    const btnChangeName = document.getElementById('btn-change-name');
    if (btnChangeName) {
        btnChangeName.onclick = () => {
            audio.playClick();
            GameState.playerName = "";
            GameState.save();
            if (inputName) inputName.value = "";
            showScreen('screen-register');
        };
    }

    // 4. Vincular navegación de Selección de Modo
    const modeCardClassic = document.getElementById('mode-card-classic');
    if (modeCardClassic) {
        modeCardClassic.onclick = () => {
            audio.playClick();
            selectedGameMode = 'classic';
            showScreen('screen-hero-select');
        };
    }

    const modeCardFull = document.getElementById('mode-card-full');
    if (modeCardFull) {
        modeCardFull.onclick = () => {
            audio.playClick();
            selectedGameMode = 'full';
            showScreen('screen-hero-select');
        };
    }

    const modeCardInfinite = document.getElementById('mode-card-infinite');
    if (modeCardInfinite) {
        modeCardInfinite.onclick = () => {
            audio.playClick();
            selectedGameMode = 'infinite';
            showScreen('screen-hero-select');
        };
    }

    const btnLootEquip = document.getElementById('btn-loot-equip');
    if (btnLootEquip) {
        btnLootEquip.onclick = () => {
            audio.playHeal();
            if (pendingLootItem) {
                equipItem(pendingLootItem);
                logMessage(`🎁 Has equipado: [${pendingLootItem.name}].`, 'loot');
                pendingLootItem = null;
            }
            document.getElementById('modal-loot-equip').classList.remove('active');
        };
    }

    const btnLootDiscard = document.getElementById('btn-loot-discard');
    if (btnLootDiscard) {
        btnLootDiscard.onclick = () => {
            audio.playClick();
            if (pendingLootItem) {
                logMessage(`🗑️ Descartaste: [${pendingLootItem.name}].`, 'system');
                pendingLootItem = null;
            }
            document.getElementById('modal-loot-equip').classList.remove('active');
        };
    }

    const btnModesBack = document.getElementById('btn-modes-back');
    if (btnModesBack) {
        btnModesBack.onclick = () => {
            audio.playClick();
            showScreen('screen-camp');
        };
    }

    // 5. Vincular navegación de Selección de Héroe
    const btnHeroSelectBack = document.getElementById('btn-hero-select-back');
    if (btnHeroSelectBack) {
        btnHeroSelectBack.onclick = () => {
            audio.playClick();
            showScreen('screen-modes');
        };
    }

    // 6. Botones dentro de la tienda (Mejoras en el bioma/in-run) back button
    const btnUpgradesBack = document.getElementById('btn-upgrades-back');
    if (btnUpgradesBack) {
        btnUpgradesBack.onclick = () => {
            audio.playClick();
            showScreen('screen-camp');
        };
    }

    const btnLeaderboardBack = document.getElementById('btn-leaderboard-back');
    if (btnLeaderboardBack) {
        btnLeaderboardBack.onclick = () => {
            audio.playClick();
            showScreen('screen-camp');
        };
    }

    // Vincular botones de pestañas en Clasificaciones
    const tabButtons = document.querySelectorAll('.leaderboard-tab-btn');
    tabButtons.forEach(btn => {
        btn.onclick = () => {
            audio.playClick();
            
            // Remover clase active de todos y añadir al actual
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Cambiar modo y recargar tabla
            currentLeaderboardTab = btn.getAttribute('data-mode');
            renderLeaderboard();
        };
    });

    // 7. Botones dentro de la partida (Run activa)
    const btnReturnCamp = document.getElementById('btn-return-camp');
    if (btnReturnCamp) {
        btnReturnCamp.onclick = () => {
            audio.playClick();
            if (confirm("¿Seguro que deseas abandonar la aventura? Perderás todo el progreso temporal de esta partida.")) {
                GameState.currentRun.active = false;
                showScreen('screen-camp');
            }
        };
    }

    const btnRollDice = document.getElementById('btn-roll-dice');
    if (btnRollDice) {
        btnRollDice.onclick = () => {
            rollDiceAndMove();
        };
    }

    const btnCloseShop = document.getElementById('btn-close-shop');
    if (btnCloseShop) {
        btnCloseShop.onclick = () => {
            audio.playClick();
            document.getElementById('modal-shop').classList.remove('active');
        };
    }

    const btnGameoverExit = document.getElementById('btn-gameover-exit');
    if (btnGameoverExit) {
        btnGameoverExit.onclick = () => {
            audio.playClick();
            document.getElementById('modal-gameover').classList.remove('active');
            showScreen('screen-camp');
        };
    }

    // Vincular botones de combate
    const btnAttack = document.getElementById('btn-combat-attack');
    if (btnAttack) btnAttack.onclick = () => combatAction('attack');

    const btnDefend = document.getElementById('btn-combat-defend');
    if (btnDefend) btnDefend.onclick = () => combatAction('defend');

    const btnPotion = document.getElementById('btn-combat-potion');
    if (btnPotion) btnPotion.onclick = () => combatAction('potion');

    // Redibujar el mapa adaptativamente en resize de pantalla
    window.addEventListener('resize', () => {
        if (GameState.currentRun.active) {
            drawPathConnections(GameState.currentRun.nodes, GameState.currentRun.level);
            updatePlayerTokenPosition(false);
        }
    });

    // 8. Inicialización: comprobar si el nombre ya está registrado
    if (GameState.playerName && GameState.playerName.trim() !== "") {
        showScreen('screen-camp');
    } else {
        showScreen('screen-register');
    }
});
