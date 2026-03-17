let pose;
let currentLandmarks = null;
let videoStream = null;

// INIT POSE
function initPose() {
    pose = new Pose({
        locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
    });

    pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    pose.onResults(results => {
        currentLandmarks = results.poseLandmarks;
    });
}

initPose();

// TAB SWITCH
function switchTab(tab) {
    document.getElementById("upload-content").classList.add("hidden");
    document.getElementById("camera-content").classList.add("hidden");

    document.getElementById(tab + "-content").classList.remove("hidden");
}

// FILE UPLOAD
document.getElementById("fileInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        document.getElementById("preview").src = reader.result;
    };
    reader.readAsDataURL(file);
});

// ANALYZE IMAGE
async function analyzeUpload() {
    const img = document.getElementById("preview");
    if (!img.src) return alert("Upload an image");

    await pose.send({ image: img });

    processSwing(currentLandmarks);
}

// CAMERA
async function startCamera() {
    const video = document.getElementById("video");

    videoStream = await navigator.mediaDevices.getUserMedia({
        video: true
    });

    video.srcObject = videoStream;
}

// ANALYZE CAMERA
async function analyzeCamera() {
    const video = document.getElementById("video");

    await pose.send({ image: video });

    processSwing(currentLandmarks);
}

// CORE PROCESSING
function processSwing(landmarks) {
    if (!landmarks) {
        alert("No body detected");
        return;
    }

    const angles = calculateAngles(landmarks);
    const score = calculateScore(angles);
    const feedback = generateFeedback(angles);

    document.getElementById("score").innerText = "Score: " + score;
    document.getElementById("feedback").innerText = feedback;
}

// ANGLE CALCULATIONS
function calculateAngles(lm) {
    return {
        spine: angle(lm[11], lm[23], lm[25]),
        arm: angle(lm[11], lm[13], lm[15]),
        hip: angle(lm[23], lm[25], lm[27])
    };
}

// GENERIC ANGLE FUNCTION
function angle(a, b, c) {
    const ab = [a.x - b.x, a.y - b.y];
    const cb = [c.x - b.x, c.y - b.y];

    const dot = ab[0]*cb[0] + ab[1]*cb[1];
    const magAB = Math.sqrt(ab[0]**2 + ab[1]**2);
    const magCB = Math.sqrt(cb[0]**2 + cb[1]**2);

    const cosine = dot / (magAB * magCB);
    return Math.acos(cosine) * (180 / Math.PI);
}

// SCORING SYSTEM
function calculateScore(a) {
    let score = 100;

    if (a.spine < 150) score -= 20;
    if (a.arm < 140) score -= 20;
    if (a.hip < 150) score -= 20;

    return Math.max(score, 0);
}

// FEEDBACK SYSTEM
function generateFeedback(a) {
    let feedback = [];

    if (a.spine < 150) feedback.push("Maintain better posture");
    if (a.arm < 140) feedback.push("Extend your arms fully");
    if (a.hip < 150) feedback.push("Rotate hips more");

    if (feedback.length === 0) return "Excellent swing";

    return feedback.join(" | ");
}
