/**
 * Camera Module
 * Handles video stream and frame capturing
 */

let videoStream = null;
let videoElement = null;
let canvasElement = null;
let ctx = null;

// Page Turn Detection State
let lastFrameData = null;
let stabilityCounter = 0;
const STABILITY_THRESHOLD = 5; // Frames to be considered stable
const DIFF_THRESHOLD = 50; // Pixel diff threshold (0-255)
const DIFF_PERCENTAGE_TRIGGER = 0.05; // 5% of pixels changed = movement

export async function initCamera() {
    videoElement = document.getElementById('camera-feed');
    canvasElement = document.getElementById('capture-canvas');
    ctx = canvasElement.getContext('2d', { willReadFrequently: true });

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Browser API not supported');
    }

    // Request rear camera if available
    const constraints = {
        video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
        }
    };

    videoStream = await navigator.mediaDevices.getUserMedia(constraints);
    videoElement.srcObject = videoStream;

    return new Promise((resolve) => {
        videoElement.onloadedmetadata = () => {
            resolve();
        };
    });
}

export function startCamera() {
    if (videoElement) videoElement.play();
}

export function stopCamera() {
    if (videoElement) videoElement.pause();
    if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
    }
}

/**
 * Capture current video frame as Data URL
 */
export function captureFrame() {
    if (!videoElement || !canvasElement) return null;

    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;

    ctx.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
    return canvasElement.toDataURL('image/jpeg', 0.8);
}

/**
 * Check if the scene has changed significantly (page turn)
 * Returns { isStable: boolean, diffScore: number }
 */
export function checkStability() {
    if (!videoElement || !ctx) return { isStable: false, diff: 0 };

    // Optimize: Downscale for diff check to save CPU
    const checkWidth = 64;
    const checkHeight = 48;

    // Draw small version for diff
    const offscreen = new OffscreenCanvas(checkWidth, checkHeight);
    const offCtx = offscreen.getContext('2d');
    offCtx.drawImage(videoElement, 0, 0, checkWidth, checkHeight);

    const frameData = offCtx.getImageData(0, 0, checkWidth, checkHeight).data;

    if (!lastFrameData) {
        lastFrameData = frameData;
        return { isStable: false, diff: 0 };
    }

    // Calculate Diff
    let diffPixels = 0;
    for (let i = 0; i < frameData.length; i += 4) {
        // Simple grayscale diff
        const r = Math.abs(frameData[i] - lastFrameData[i]);
        const g = Math.abs(frameData[i + 1] - lastFrameData[i + 1]);
        const b = Math.abs(frameData[i + 2] - lastFrameData[i + 2]);

        if (r > DIFF_THRESHOLD || g > DIFF_THRESHOLD || b > DIFF_THRESHOLD) {
            diffPixels++;
        }
    }

    lastFrameData = frameData;
    const totalPixels = checkWidth * checkHeight;
    const diffRatio = diffPixels / totalPixels;

    if (diffRatio < DIFF_PERCENTAGE_TRIGGER) {
        stabilityCounter++;
    } else {
        stabilityCounter = 0;
    }

    // Return true if stable for N frames
    return {
        isStable: stabilityCounter > STABILITY_THRESHOLD,
        diff: diffRatio
    };
}
