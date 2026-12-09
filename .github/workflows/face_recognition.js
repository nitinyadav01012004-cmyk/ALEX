// Face Recognition Module using face-api.js
const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';

let modelsLoaded = false;
let activeStream = null;
let currentSource = 'camera'; // 'camera' or 'photo'
let knownFaces = JSON.parse(localStorage.getItem('alex_known_faces')) || [];

const faceStatusEl = document.getElementById('face-status');
const videoEl = document.getElementById('camera-video');
const previewImgEl = document.getElementById('preview-photo');
const nameInputEl = document.getElementById('person-name-input');
const savedFacesListEl = document.getElementById('saved-faces-list');

async function initFaceModels() {
    if (typeof faceapi === 'undefined') {
        faceStatusEl.textContent = 'Face AI library load nahi hui (Internet check karein).';
        return;
    }
    try {
        faceStatusEl.textContent = 'Face AI models load ho rahe hain...';
        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        modelsLoaded = true;
        faceStatusEl.textContent = 'Face AI Ready! Camera ON karein ya Photo select karein.';
    } catch (err) {
        faceStatusEl.textContent = 'Models load nahi ho paye. Internet connection check karein.';
        console.error(err);
    }
}

function renderSavedFaces() {
    savedFacesListEl.innerHTML = '';
    if (knownFaces.length === 0) {
        savedFacesListEl.innerHTML = '<span style="font-size:12px;color:#64748b;">Abhi koi face save nahi hai.</span>';
        return;
    }
    knownFaces.forEach((face, idx) => {
        const tag = document.createElement('div');
        tag.className = 'face-tag';
        tag.innerHTML = `<span>${face.label}</span><button class="delete-btn" onclick="deleteSavedFace(${idx})">✕</button>`;
        savedFacesListEl.appendChild(tag);
    });
    localStorage.setItem('alex_known_faces', JSON.stringify(knownFaces));
}

window.deleteSavedFace = function(idx) {
    knownFaces.splice(idx, 1);
    renderSavedFaces();
};

// Start Camera
document.getElementById('start-cam-btn').addEventListener('click', async () => {
    try {
        activeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        videoEl.srcObject = activeStream;
        videoEl.style.display = 'block';
        previewImgEl.style.display = 'none';
        currentSource = 'camera';
        faceStatusEl.textContent = 'Camera ON hai. Face save ya identify karein.';
    } catch (err) {
        faceStatusEl.textContent = 'Camera access nahi mila. App permissions check karein.';
    }
});

// Stop Camera
document.getElementById('stop-cam-btn').addEventListener('click', () => {
    if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
        activeStream = null;
        videoEl.srcObject = null;
        faceStatusEl.textContent = 'Camera band kar diya gaya hai.';
    }
});

// Photo Upload
document.getElementById('photo-upload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
        activeStream = null;
    }
    const reader = new FileReader();
    reader.onload = () => {
        previewImgEl.src = reader.result;
        previewImgEl.style.display = 'block';
        videoEl.style.display = 'none';
        currentSource = 'photo';
        faceStatusEl.textContent = 'Photo load ho gayi! Ab SAVE FACE ya IDENTIFY dabayein.';
    };
    reader.readAsDataURL(file);
});

function getActiveMediaElement() {
    return currentSource === 'photo' ? previewImgEl : videoEl;
}

// Register / Save a Face
document.getElementById('register-face-btn').addEventListener('click', async () => {
    if (!modelsLoaded) {
        faceStatusEl.textContent = 'Face AI models abhi ready nahi hain.';
        return;
    }
    const label = nameInputEl.value.trim();
    if (!label) {
        faceStatusEl.textContent = 'Pehle naam ya rishta likhein (jaise Mummy).';
        return;
    }
    const mediaEl = getActiveMediaElement();
    faceStatusEl.textContent = 'Face scan ho raha hai...';

    const detection = await faceapi
        .detectSingleFace(mediaEl, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

    if (!detection) {
        faceStatusEl.textContent = 'Koi clear face nahi mila. Roshni mein seedha dekhein.';
        return;
    }

    knownFaces.push({
        label: label,
        descriptor: Array.from(detection.descriptor)
    });
    localStorage.setItem('alex_known_faces', JSON.stringify(knownFaces));
    nameInputEl.value = '';
    renderSavedFaces();

    const msg = `${label} ka face save ho gaya hai.`;
    faceStatusEl.textContent = msg;
    if (typeof speakText === 'function') speakText(msg);
});

// Identify Face
document.getElementById('identify-face-btn').addEventListener('click', async () => {
    if (!modelsLoaded) {
        faceStatusEl.textContent = 'Face AI models abhi ready nahi hain.';
        return;
    }
    if (knownFaces.length === 0) {
        faceStatusEl.textContent = 'Pehle kam se kam ek face save karein.';
        return;
    }

    const mediaEl = getActiveMediaElement();
    faceStatusEl.textContent = 'Face pehchanne ki koshish ho rahi hai...';

    const detection = await faceapi
        .detectSingleFace(mediaEl, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

    if (!detection) {
        faceStatusEl.textContent = 'Screen par koi clear face nahi dikha.';
        return;
    }

    const labeledDescriptors = knownFaces.map(f =>
        new faceapi.LabeledFaceDescriptors(f.label, [new Float32Array(f.descriptor)])
    );
    const faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);
    const match = faceMatcher.findBestMatch(detection.descriptor);

    if (match.label === 'unknown') {
        faceStatusEl.textContent = 'Yeh face database mein save nahi hai (Unknown).';
        if (typeof speakText === 'function') speakText('Unknown person detected.');
    } else {
        const resultMsg = `Pehchan liya! Yeh ${match.label} hain.`;
        faceStatusEl.textContent = resultMsg;
        if (typeof speakText === 'function') speakText(`Face identified. This is ${match.label}.`);
    }
});

window.addEventListener('load', () => {
    renderSavedFaces();
    initFaceModels();
});
