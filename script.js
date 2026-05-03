class ArtistManager {
    constructor() {
        this.artists = [];
        this.currentArtist = null;
        this.currentTrackIndex = 0;
        this.isPlaying = false;
        this.audioPlayer = document.getElementById('audioPlayer');
        this.initializeAudio();
    }

async fetchArtists() {
    try {
        console.log('fetching artists from sheets...');

        const sheetId = '1yGbQDRr-L_K4Wm2QRp8iE3bBK5CoOo868CLDPwvvBJw';
        const gid = '783542516';

        const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;

        console.log('using gviz endpoint:', url);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`http error! status: ${response.status}`);
        }

        const csvText = await response.text();

        console.log('CSV received');
        console.log(csvText.slice(0, 200));

        this.parseCSV(csvText);

        if (this.artists.length === 0) {
            throw new Error('no artists parsed');
        }

        console.log(`Loaded ${this.artists.length} artists`);

        this.selectRandomArtist();
        this.updateUI();

    } catch (error) {
        console.error('sheets fetch failed:', error);
    }
}

    parseCSV(csvText) {
        const rows = csvText.split('\n')
            .map(r => r.trim())
            .filter(r => r.length > 0);

        if (rows.length < 2) {
            console.error('csv has no data rows');
            return;
        }

        const headers = this.parseCSVLine(rows[0]);
        console.log('headers found:', headers);

        this.artists = [];

        for (let i = 1; i < rows.length; i++) {
            const values = this.parseCSVLine(rows[i]);
            const artist = {};
            
            headers.forEach((header, idx) => {
                artist[header] = values[idx] || '';
            });

            if (artist['Artist Name'] && artist['Artist Name'].trim()) {
                this.artists.push(artist);
                console.log(`Added: ${artist['Artist Name']}`);
            }
        }

        console.log(`parsed ${this.artists.length} artists from CSV`);
    }

    parseCSVLine(line) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];

            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current.trim());
        return result;
    }

    selectRandomArtist() {
        if (this.artists.length === 0) {
            console.error('No artists available!');
            return;
        }
        
        this.currentArtist = this.artists[Math.floor(Math.random() * this.artists.length)];
        console.log(`🎤 Selected: ${this.currentArtist['Artist Name']} (${this.currentArtist['Real Name']})`);
        
        this.loadPlaylistTracks();
    }

    loadPlaylistTracks() {
        this.currentTrackIndex = 0;
        this.loadRandomTrack();
    }

    loadRandomTrack() {
        if (!this.currentArtist) return 'No track';
        
        const sampleTracks = [
            `${this.currentArtist['Artist Name']} - song name here`,
        ];
        
        this.currentTrackIndex = Math.floor(Math.random() * sampleTracks.length);
        return sampleTracks[this.currentTrackIndex];
    }

    initializeAudio() {
        this.audioPlayer.addEventListener('ended', () => {
            this.playNextTrack();
        });
        
        this.audioPlayer.addEventListener('timeupdate', () => {
            this.updateProgressBar();
        });

        this.audioPlayer.crossOrigin = 'anonymous';
    }

    updateProgressBar() {
        if (this.audioPlayer.duration) {
            const progress = (this.audioPlayer.currentTime / this.audioPlayer.duration) * 100;
            document.getElementById('progressFill').style.width = progress + '%';
        }
    }

    playNextTrack() {
        this.loadRandomTrack();
        this.updateUI();
        this.play();
    }

    play() {
        if (!this.currentArtist) {
            console.warn('No artist selected');
            return;
        }

        this.isPlaying = true;
        document.getElementById('playBtn').textContent = '⏸';
        
        const audioUrl = this.currentArtist['Audio URL'];
        if (audioUrl) {
            this.audioPlayer.src = audioUrl;
            this.audioPlayer.play()
                .catch(err => console.error('Playback error:', err));
            console.log('▶ Playing:', audioUrl);
        } else {
            console.warn('No audio URL for this artist');
        }
    }

    pause() {
        this.isPlaying = false;
        document.getElementById('playBtn').textContent = '▶';
        this.audioPlayer.pause();
        console.log('⏸ Paused');
    }

    togglePlayback() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    updateUI() {
        const artistName = document.getElementById('artistName');
        const artistRealName = document.getElementById('artistRealName');
        const songTitle = document.getElementById('songTitle');
        const trackType = document.getElementById('trackType');
        
        if (this.currentArtist) {
            const trackName = this.loadRandomTrack();
            
            artistName.textContent = this.currentArtist['Artist Name'];
            artistRealName.textContent = this.currentArtist['Real Name'] || '—';
            songTitle.textContent = trackName;
            trackType.textContent = 'Original Recording';
            
            console.log(`✓ UI Updated: ${this.currentArtist['Artist Name']}`);
        }
    }

    refreshArtist() {
        console.log('Refreshing artist...');
        this.pause();
        this.selectRandomArtist();
        this.updateUI();
        this.play();
    }
}

let artistManager;

document.addEventListener('DOMContentLoaded', function() {
    console.log('MIC DROP initializing...');
    
    artistManager = new ArtistManager();
    artistManager.fetchArtists();
    
    document.getElementById('playBtn').addEventListener('click', () => {
        artistManager.togglePlayback();
    });
    
    document.getElementById('nextBtn').addEventListener('click', () => {
        artistManager.playNextTrack();
    });
    
    document.getElementById('refreshBtn').addEventListener('click', () => {
        artistManager.refreshArtist();
    });
    
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    const notesContainer = document.getElementById('notesContainer');
    const noteSymbols = ['♪', '♫', '♬', '♩', '𝄞'];
    const notes = [];

    function getResponsiveNoteCount() {
        const width = window.innerWidth;
        if (width < 480) return 12;
        if (width < 768) return 18;
        return 25;
    }

    function isInCenter(x, y) {
        const centerX = 50;
        const centerY = 50;
        const exclusionRadius = 25;
        const distance = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
        return distance < exclusionRadius;
    }

    function createNotes() {
        if (!notesContainer) return;
        
        notesContainer.innerHTML = '';
        notes.length = 0;

        const count = getResponsiveNoteCount();
        
        for (let i = 0; i < count; i++) {
            const note = document.createElement('div');
            note.className = 'music-note';
            note.textContent = noteSymbols[Math.floor(Math.random() * noteSymbols.length)];
            
            let x, y;
            let attempts = 0;
            do {
                x = Math.random() * 85 + 7.5;
                y = Math.random() * 85 + 7.5;
                attempts++;
            } while (isInCenter(x, y) && attempts < 50);
            
            note.style.left = x + '%';
            note.style.top = y + '%';
            note.style.transform = `rotate(${Math.random() * 30 - 15}deg)`;
            
            notesContainer.appendChild(note);
            notes.push({ element: note });
        }
    }

    function flashNote() {
        if (notes.length === 0) return;
        
        const randomIndex = Math.floor(Math.random() * notes.length);
        const note = notes[randomIndex];
        
        note.element.classList.add('flash');
        
        setTimeout(() => {
            note.element.classList.remove('flash');
        }, 400 + Math.random() * 400);
    }

    function startFlashing() {
        setInterval(() => {
            const flashCount = Math.floor(Math.random() * 3) + 1;
            for (let i = 0; i < flashCount; i++) {
                setTimeout(flashNote, Math.random() * 400);
            }
        }, 700);
    }

    createNotes();
    startFlashing();

    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(createNotes, 250);
    });

    const micAssembly = document.querySelector('.mic-assembly');

    if (micAssembly) {
        document.addEventListener('mousemove', (e) => {
            if (window.innerWidth < 768) return;
            
            const centerX = window.innerWidth / 2;
            const centerY = window.innerHeight / 2;
            
            const mouseX = (e.clientX - centerX) / 20;
            const mouseY = (e.clientY - centerY) / 25;
            
            micAssembly.style.transform = `rotateY(${mouseX}deg) rotateX(${-mouseY}deg)`;
        });

        document.addEventListener('mouseleave', () => {
            micAssembly.style.transform = 'rotateY(0deg) rotateX(0deg)';
        });
    }
    
    console.log('ready!');
});