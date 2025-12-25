/**
 * TTS (Text-to-Speech) Module
 */

const synth = window.speechSynthesis;
let voices = [];

// Wait for voices to load
if (synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = () => {
        voices = synth.getVoices();
        // console.log('Voices loaded:', voices);
    };
}

// Ensure voices are loaded (polyfil-ish)
function ensureVoices() {
    if (voices.length === 0) {
        voices = synth.getVoices();
    }
    return voices;
}

/**
 * Detect language logic: Simple Character Count
 */
function detectLanguage(text) {
    const chineseRegex = /[\u4e00-\u9fa5]/g;
    const chineseMatches = text.match(chineseRegex);
    const chineseCount = chineseMatches ? chineseMatches.length : 0;
    const totalLength = text.length;

    // If more than 20% of chars are Chinese, treat as Chinese (Eng words are often mixed)
    return (chineseCount / totalLength > 0.2) ? 'zh-TW' : 'en-US';
}

function getBestVoice(lang) {
    ensureVoices();

    // Priority List for Chinese (Taiwan)
    if (lang === 'zh-TW') {
        return voices.find(v => v.lang === 'zh-TW' && v.name.includes('Google')) || // Chrome 
            voices.find(v => v.lang === 'zh-TW' && v.name.includes('Mei-Jia')) || // Windows
            voices.find(v => v.lang === 'zh-TW') ||
            voices.find(v => v.lang.startsWith('zh')); // Fallback
    }

    // Priority List for English (US)
    if (lang === 'en-US') {
        return voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) ||
            voices.find(v => v.lang === 'en-US') ||
            voices.find(v => v.lang.startsWith('en'));
    }

    return null;
}

export function speak(text) {
    if (!text || text.trim().length === 0) return;

    // Stop ensuring we don't overlap
    // synth.cancel(); // Maybe don't cancel instantly if we want queueing, but for this app immediate response is better?
    // Let's cancel previous to avoid backlog
    synth.cancel();

    const lang = detectLanguage(text);
    console.log(`TTS: Detected ${lang} for "${text.substring(0, 10)}..."`);

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getBestVoice(lang);

    if (voice) {
        utterance.voice = voice;
    }

    utterance.lang = lang;

    // Emotional / Tone Logic (Simple Heuristic)
    // Adjust Pitch/Rate based on punctuation
    if (text.includes('!')) {
        utterance.pitch = 1.2; // Higher pitch for excitement
        utterance.rate = 1.1;  // Faster
    } else if (text.includes('...')) {
        utterance.rate = 0.8;  // Slower for hesitation
        utterance.pitch = 0.9;
    } else if (text.includes('?')) {
        utterance.pitch = 1.1; // Rising intonation (simulated)
    } else {
        utterance.pitch = 1.0;
        utterance.rate = 1.0;
    }

    synth.speak(utterance);
}

export function stopSpeaking() {
    synth.cancel();
}
