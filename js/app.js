/**
 * StoryTailor App Entry Point - Logic Implementation
 */

import { initCamera, startCamera, stopCamera, checkStability, captureFrame } from './camera.js';
import { runOCR } from './ocr.js';
import { speak, stopSpeaking } from './tts.js';

// DOM Elements
const btnMain = document.getElementById('btn-main-action');
const btnIcon = document.getElementById('btn-icon');
const btnToggleSound = document.getElementById('btn-toggle-sound');
const statusIndicator = document.getElementById('status-indicator');
const textDisplay = document.getElementById('recognized-text');
const textArea = document.getElementById('text-display-area');

// State
let isScanning = false;
let isSoundOn = true;
let scanInterval = null;
let lastReadText = "";
let isProcessing = false; // Prevents overlapping OCR calls

// Initialization
async function init() {
    console.log('StoryTailor Initializing...');
    statusIndicator.textContent = 'Init Camera...';

    try {
        await initCamera();
        statusIndicator.textContent = 'Camera Ready';
        startCamera();
    } catch (err) {
        console.error('Camera Init Failed', err);
        statusIndicator.textContent = 'Camera Error';
        textDisplay.textContent = '無法存取相機，請確認權限設定。';
        textArea.classList.remove('opacity-0', 'translate-y-4', 'scale-95');
    }
}

// Event Listeners
btnMain.addEventListener('click', toggleScan);
btnToggleSound.addEventListener('click', toggleSound);

function toggleSound() {
    isSoundOn = !isSoundOn;
    const icon = document.getElementById('sound-icon');
    if (!isSoundOn) {
        icon.classList.remove('ph-speaker-high');
        icon.classList.add('ph-speaker-slash');
        stopSpeaking();
    } else {
        icon.classList.remove('ph-speaker-slash');
        icon.classList.add('ph-speaker-high');
    }
}

async function toggleScan() {
    isScanning = !isScanning;

    if (isScanning) {
        // UI: Start
        btnMain.classList.add('bg-red-500', 'border-red-400');
        btnMain.classList.remove('bg-brand-600', 'border-white/20');
        btnIcon.classList.remove('ph-camera');
        btnIcon.classList.add('ph-stop');

        statusIndicator.textContent = 'Watching...';
        document.getElementById('scan-overlay').classList.remove('hidden');

        // Logic: Start Loop
        scanInterval = setInterval(scanLoop, 500); // Check every 500ms

    } else {
        // UI: Stop
        btnMain.classList.remove('bg-red-500', 'border-red-400');
        btnMain.classList.add('bg-brand-600', 'border-white/20');
        btnIcon.classList.remove('ph-stop');
        btnIcon.classList.add('ph-camera');

        statusIndicator.textContent = 'Paused';
        document.getElementById('scan-overlay').classList.add('hidden');

        // Logic: Stop Loop
        clearInterval(scanInterval);
        isProcessing = false;
        stopSpeaking();
    }
}

/**
 * Main Scanning Loop
 */
async function scanLoop() {
    if (isProcessing) return; // Busy

    const { isStable, diff } = checkStability();

    // Debug info
    // console.log(`Stable: ${isStable}, Diff: ${diff.toFixed(3)}`);

    if (isStable) {
        // If stable, we MIGHT want to read.
        // Check if we already read this recently? 
        // For now, let's capture and check if text changed.

        isProcessing = true;
        statusIndicator.textContent = 'Processing...';

        // 1. Capture High Res
        const imageData = captureFrame();

        if (imageData) {
            // Visual Flash Effect
            const overlay = document.getElementById('scan-overlay');
            overlay.classList.add('bg-white', 'opacity-80');
            setTimeout(() => overlay.classList.remove('bg-white', 'opacity-80'), 100);

            // 2. OCR
            const { text, confidence } = await runOCR(imageData);

            // 3. Process Result
            if (text && text.trim().length > 5) {
                const cleanText = text.replace(/\s+/g, ' ').trim();

                // Simple Similarity Check (Levenshtein is too heavy, let's check exact match or substring)
                // If the new text is significantly different from last read text
                if (cleanText !== lastReadText) {
                    // It's a new page!
                    console.log('New Text Found:', cleanText);
                    lastReadText = cleanText;

                    // UI Update
                    textDisplay.textContent = cleanText;
                    textArea.classList.remove('opacity-0', 'translate-y-4', 'scale-95');

                    // TTS
                    if (isSoundOn) {
                        speak(cleanText);
                    }
                    statusIndicator.textContent = 'Reading...';
                }
            } else {
                statusIndicator.textContent = 'Watching...';
            }
        }

        isProcessing = false;
    } else {
        statusIndicator.textContent = 'Moving...';
    }
}

// Start App
window.addEventListener('DOMContentLoaded', init);
