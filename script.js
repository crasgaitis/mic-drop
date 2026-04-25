document.addEventListener('DOMContentLoaded', function() {
    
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

    // MOUSE INTERACTINO 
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
});