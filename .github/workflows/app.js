// 1. Network Status Tracking
function updateNetworkStatus() {
    const statusEl = document.getElementById('network-status');
    if (navigator.onLine) {
        statusEl.textContent = 'ONLINE';
        statusEl.className = 'status-pill online';
    } else {
        statusEl.textContent = 'OFFLINE';
        statusEl.className = 'status-pill offline';
    }
}

window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);

// 2. Local Storage: Player Stats (Solo Leveling System)
let playerData = JSON.parse(localStorage.getItem('alex_player_data')) || {
    level: 1,
    xp: 20
};

function renderStats() {
    document.getElementById('player-level').textContent = `LV. ${playerData.level}`;
    document.getElementById('player-xp').textContent = playerData.xp;
    document.getElementById('xp-fill').style.width = `${playerData.xp}%`;
    localStorage.setItem('alex_player_data', JSON.stringify(playerData));
}

document.getElementById('gain-xp-btn').addEventListener('click', () => {
    playerData.xp += 10;
    if (playerData.xp >= 100) {
        playerData.level += 1;
        playerData.xp = 0;
        speakText(`Level Up! You are now Level ${playerData.level}.`);
    }
    renderStats();
});

// 3. Local Storage: Memory Log / Quests
let notes = JSON.parse(localStorage.getItem('alex_notes')) || [];

function renderNotes() {
    const list = document.getElementById('note-list');
    list.innerHTML = '';
    notes.forEach((note, index) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${note}</span><button class="delete-btn" onclick="deleteNote(${index})">✕</button>`;
        list.appendChild(li);
    });
    localStorage.setItem('alex_notes', JSON.stringify(notes));
}

window.deleteNote = function(index) {
    notes.splice(index, 1);
    renderNotes();
};

document.getElementById('save-note-btn').addEventListener('click', () => {
    const input = document.getElementById('note-input');
    const text = input.value.trim();
    if (text) {
        notes.unshift(text);
        input.value = '';
        renderNotes();
    }
});

// 4. Voice Interface (TTS & STT)
function speakText(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-IN';
        window.speechSynthesis.speak(utterance);
    }
}

document.getElementById('tts-btn').addEventListener('click', () => {
    const msg = 'Alex System is online and ready for your commands.';
    document.getElementById('voice-output').textContent = msg;
    speakText(msg);
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const micBtn = document.getElementById('mic-btn');
const voiceOutput = document.getElementById('voice-output');

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;

    micBtn.addEventListener('click', () => {
        voiceOutput.textContent = 'Listening...';
        recognition.start();
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        voiceOutput.textContent = `You said: "${transcript}"`;
        speakText(`Command received: ${transcript}`);
    };

    recognition.onerror = (event) => {
        voiceOutput.textContent = `Voice error: ${event.error}`;
    };
} else {
    micBtn.addEventListener('click', () => {
        voiceOutput.textContent = 'Speech recognition is not supported on this WebView.';
    });
}

// Initialize
window.addEventListener('load', () => {
    updateNetworkStatus();
    renderStats();
    renderNotes();
});
