/**
 * OCR Module using Tesseract.js
 */

let worker = null;

export async function initOCR() {
    // Tesseract is loaded via CDN in index.html, so it's available as window.Tesseract
    if (!window.Tesseract) {
        throw new Error('Tesseract script not loaded');
    }

    worker = await Tesseract.createWorker('chi_tra+eng'); // Load Traditional Chinese & English
    // Tesseract v5 API: createWorker returns a worker instance that we can control
    // Setting parameters is done during recognition or via setParameters
}

export async function runOCR(imageBuffer) {
    if (!worker) await initOCR();

    try {
        const ret = await worker.recognize(imageBuffer);
        return {
            text: ret.data.text,
            confidence: ret.data.confidence
        };
    } catch (err) {
        console.error('OCR Error:', err);
        return { text: '', confidence: 0 };
    }
}

export async function terminateOCR() {
    if (worker) {
        await worker.terminate();
        worker = null;
    }
}
