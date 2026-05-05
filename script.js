class ArtistManager {
    constructor() {
        this.artists = [];
        this.currentArtist = null;
        this.currentTrackIndex = 0;
        this.isPlaying = false;
        this.playlistTracks = [];
        this.currentTrack = null;
        this.player = null;
        this.playerReady = false;
        this.pendingPlay = false;
        this.pendingPlaylistId = null;
        this.progressInterval = null;
        this.currentPlaylistId = null;
        
        this.initializeYouTubeAPI();
    }

    initializeYouTubeAPI() {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

        window.onYouTubeIframeAPIReady = () => {
            console.log('YouTube API Ready');
            this.createPlayer();
        };
    }

    createPlayer() {
        this.player = new YT.Player('youtubePlayer', {
            height: '1',
            width: '1',
            playerVars: {
                'autoplay': 0,
                'controls': 0,
                'disablekb': 1,
                'fs': 0,
                'modestbranding': 1,
                'rel': 0,
                'showinfo': 0,
                'iv_load_policy': 3
            },
            events: {
                'onReady': (event) => this.onPlayerReady(event),
                'onStateChange': (event) => this.onPlayerStateChange(event),
                'onError': (event) => this.onPlayerError(event)
            }
        });
    }

    onPlayerReady(event) {
        console.log('Player ready');
        this.playerReady = true;
        
        if (this.pendingPlaylistId) {
            const playlistId = this.pendingPlaylistId;
            this.pendingPlaylistId = null;
            this.loadPlaylistIntoPlayer(playlistId);
        }
        
        if (this.pendingPlay && this.currentPlaylistId) {
            this.pendingPlay = false;
            this.play();
        }
    }

    onPlayerStateChange(event) {
        switch(event.data) {
            case YT.PlayerState.ENDED:
                console.log('Track ended');
                this.playNextTrack();
                break;
            case YT.PlayerState.PLAYING:
                this.isPlaying = true;
                document.getElementById('playBtn').textContent = '⏸';
                this.startProgressUpdate();
                this.updateTrackInfoFromPlayer();
                break;
            case YT.PlayerState.PAUSED:
                this.isPlaying = false;
                document.getElementById('playBtn').textContent = '▶';
                this.stopProgressUpdate();
                break;
            case YT.PlayerState.BUFFERING:
                console.log('Buffering...');
                document.getElementById('songTitle').textContent = 'Loading...';
                break;
            case YT.PlayerState.CUED:
                console.log('Video cued');
                break;
        }
    }

    onPlayerError(event) {
        console.error('Player error:', event.data);
        document.getElementById('songTitle').textContent = 'Track unavailable, skipping...';
        setTimeout(() => this.playNextTrack(), 2000);
    }

    startProgressUpdate() {
        this.stopProgressUpdate();
        this.progressInterval = setInterval(() => {
            this.updateProgressBar();
        }, 500);
    }

    stopProgressUpdate() {
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
        }
    }

    updateProgressBar() {
        if (this.player && this.playerReady) {
            try {
                const currentTime = this.player.getCurrentTime();
                const duration = this.player.getDuration();
                if (duration > 0) {
                    const progress = (currentTime / duration) * 100;
                    document.getElementById('progressFill').style.width = progress + '%';
                }
            } catch (e) {}
        }
    }

    async fetchArtists() {
        try {
            console.log('Fetching artists...');

            const sheetId = '1yGbQDRr-L_K4Wm2QRp8iE3bBK5CoOo868CLDPwvvBJw';
            const gid = '783542516';
            const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&gid=${gid}`;

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const csvText = await response.text();
            console.log('CSV received:', csvText.slice(0, 300));

            this.parseCSV(csvText);

            if (this.artists.length === 0) {
                throw new Error('No artists parsed');
            }

            console.log(`Loaded ${this.artists.length} artists`);
            this.selectRandomArtist();

        } catch (error) {
            console.error('Fetch failed:', error);
            document.getElementById('artistName').textContent = 'Error';
            document.getElementById('songTitle').textContent = 'Failed to load';
        }
    }

    parseCSV(csvText) {
        const rows = csvText.split('\n').map(r => r.trim()).filter(r => r.length > 0);

        if (rows.length < 2) {
            console.error('No data rows');
            return;
        }

        const headers = this.parseCSVLine(rows[0]);
        console.log('Headers:', headers);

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

    async selectRandomArtist() {
        if (this.artists.length === 0) {
            console.error('No artists!');
            return;
        }
        
        this.currentArtist = this.artists[Math.floor(Math.random() * this.artists.length)];
        console.log(`Selected: ${this.currentArtist['Artist Name']}`);
        
        document.getElementById('artistName').textContent = this.currentArtist['Artist Name'] || 'Unknown';
        document.getElementById('artistRealName').textContent = this.currentArtist['Real Name'] || '—';
        document.getElementById('songTitle').textContent = 'Loading playlist...';
        
        await this.loadPlaylistTracks();
    }

    extractPlaylistId(url) {
        if (!url) return null;
        const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
        return match ? match[1] : null;
    }

    async loadPlaylistTracks() {
        if (!this.currentArtist) return;
        
        const playlistUrl = this.currentArtist['Original Playlist'] || 
                           this.currentArtist['Cover Playlist'];
        
        console.log('Playlist URL:', playlistUrl);
        
        if (!playlistUrl) {
            document.getElementById('songTitle').textContent = 'No playlist available';
            return;
        }
        
        const playlistId = this.extractPlaylistId(playlistUrl);
        
        if (playlistId) {
            console.log('Playlist ID:', playlistId);
            this.loadPlaylistIntoPlayer(playlistId);
        } else {
            document.getElementById('songTitle').textContent = 'Invalid playlist URL';
        }
    }

    loadPlaylistIntoPlayer(playlistId) {
        this.currentPlaylistId = playlistId;
        
        if (!this.playerReady) {
            console.log('Player not ready, queuing...');
            this.pendingPlaylistId = playlistId;
            return;
        }

        console.log('Loading playlist:', playlistId);
        
        this.player.cuePlaylist({
            list: playlistId,
            listType: 'playlist',
            index: 0
        });

        document.getElementById('songTitle').textContent = 'Ready - Click play!';
        document.getElementById('trackType').textContent = 'Playlist loaded';
    }

    play() {
        if (!this.playerReady) {
            this.pendingPlay = true;
            document.getElementById('songTitle').textContent = 'Loading player...';
            return;
        }

        if (!this.currentPlaylistId) {
            document.getElementById('songTitle').textContent = 'No playlist';
            return;
        }

        try {
            const state = this.player.getPlayerState();
            
            if (state === YT.PlayerState.PAUSED) {
                this.player.playVideo();
            } else if (state === YT.PlayerState.CUED || state === -1) {
                this.player.setShuffle(true);
                const playlist = this.player.getPlaylist();
                const len = playlist ? playlist.length : 1;
                const randomIndex = Math.floor(Math.random() * len);
                this.player.playVideoAt(randomIndex);
            } else {
                this.player.playVideo();
            }
        } catch (e) {
            console.error('Play error:', e);
            this.player.playVideo();
        }
    }

    pause() {
        if (this.player && this.playerReady) {
            this.player.pauseVideo();
        }
        this.isPlaying = false;
        document.getElementById('playBtn').textContent = '▶';
    }

    togglePlayback() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    playNextTrack() {
        if (this.player && this.playerReady) {
            try {
                this.player.nextVideo();
            } catch (e) {
                console.error('Next track error:', e);
            }
        }
    }

    updateTrackInfoFromPlayer() {
        if (!this.player || !this.playerReady) return;
        
        setTimeout(() => {
            try {
                const videoData = this.player.getVideoData();
                if (videoData && videoData.title) {
                    document.getElementById('songTitle').textContent = videoData.title;
                    console.log('Now playing:', videoData.title);
                    
                    const playlist = this.player.getPlaylist();
                    const currentIndex = this.player.getPlaylistIndex();
                    if (playlist) {
                        document.getElementById('trackType').textContent = 
                            `Track ${currentIndex + 1} of ${playlist.length}`;
                    }
                }
            } catch (e) {}
        }, 500);
    }

    async refreshArtist() {
        console.log('Refreshing...');
        this.pause();
        this.stopProgressUpdate();
        this.currentPlaylistId = null;
        document.getElementById('progressFill').style.width = '0%';
        await this.selectRandomArtist();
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
    if (notesContainer) {
        const noteSymbols = ['♪', '♫', '♬', '♩', '𝄞'];
        const notes = [];

        function createNotes() {
            notesContainer.innerHTML = '';
            notes.length = 0;
            const count = window.innerWidth < 768 ? 15 : 25;
            
            for (let i = 0; i < count; i++) {
                const note = document.createElement('div');
                note.className = 'music-note';
                note.textContent = noteSymbols[Math.floor(Math.random() * noteSymbols.length)];
                
                let x = Math.random() * 85 + 7.5;
                let y = Math.random() * 85 + 7.5;
                
                note.style.left = x + '%';
                note.style.top = y + '%';
                note.style.transform = `rotate(${Math.random() * 30 - 15}deg)`;
                
                notesContainer.appendChild(note);
                notes.push({ element: note });
            }
        }

        function flashNote() {
            if (notes.length === 0) return;
            const note = notes[Math.floor(Math.random() * notes.length)];
            note.element.classList.add('flash');
            setTimeout(() => note.element.classList.remove('flash'), 500);
        }

        createNotes();
        setInterval(flashNote, 700);
        window.addEventListener('resize', () => setTimeout(createNotes, 250));
    }

    const micAssembly = document.querySelector('.mic-assembly');
    if (micAssembly) {
        document.addEventListener('mousemove', (e) => {
            if (window.innerWidth < 768) return;
            const mouseX = (e.clientX - window.innerWidth / 2) / 20;
            const mouseY = (e.clientY - window.innerHeight / 2) / 25;
            micAssembly.style.transform = `rotateY(${mouseX}deg) rotateX(${-mouseY}deg)`;
        });
    }
    
    console.log('Ready!');
});