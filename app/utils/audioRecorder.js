// Audio Recorder Module for Nebula
// Handles microphone recording using MediaRecorder API

class AudioRecorder {
    constructor() {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.stream = null;
    }

    /**
     * Request microphone permission and start recording
     * @returns {Promise<MediaStream>} The audio stream
     */
    async requestMicrophonePermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    sampleRate: 44100
                }
            });
            return stream;
        } catch (error) {
            console.error('Microphone permission denied or error:', error);
            throw new Error('无法访问麦克风。请检查权限设置。');
        }
    }

    /**
     * Start audio recording
     * @returns {Promise<void>}
     */
    async startRecording() {
        if (this.isRecording) {
            console.warn('Recording already in progress');
            return;
        }

        try {
            // Request microphone permission
            this.stream = await this.requestMicrophonePermission();
            
            // Create MediaRecorder with WebM format (best compatibility in Electron)
            const options = {
                mimeType: 'audio/webm;codecs=opus',
                audioBitsPerSecond: 128000
            };

            // Fallback to default if WebM not supported
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                console.warn('WebM not supported, using default format');
                options.mimeType = '';
            }

            this.mediaRecorder = new MediaRecorder(this.stream, options);
            this.audioChunks = [];

            // Collect audio data chunks
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            // Handle recording errors
            this.mediaRecorder.onerror = (event) => {
                console.error('MediaRecorder error:', event.error);
                throw new Error('录制过程中发生错误');
            };

            // Start recording
            this.mediaRecorder.start(1000); // Collect data every 1 second
            this.isRecording = true;

            console.log('Audio recording started');
        } catch (error) {
            console.error('Failed to start recording:', error);
            this.cleanup();
            throw error;
        }
    }

    /**
     * Stop audio recording and return audio blob
     * @returns {Promise<Blob>} The recorded audio as a Blob
     */
    async stopRecording() {
        if (!this.isRecording || !this.mediaRecorder) {
            console.warn('No active recording to stop');
            return null;
        }

        return new Promise((resolve, reject) => {
            try {
                this.mediaRecorder.onstop = () => {
                    // Create blob from collected chunks
                    const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
                    console.log('Recording stopped. Blob size:', audioBlob.size, 'bytes');
                    
                    // Cleanup
                    this.cleanup();
                    
                    resolve(audioBlob);
                };

                // Stop recording
                if (this.mediaRecorder.state !== 'inactive') {
                    this.mediaRecorder.stop();
                }
                this.isRecording = false;
            } catch (error) {
                console.error('Failed to stop recording:', error);
                this.cleanup();
                reject(error);
            }
        });
    }

    /**
     * Cleanup resources
     */
    cleanup() {
        // Stop all tracks
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }

        // Reset recorder
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
    }

    /**
     * Get current recording state
     * @returns {boolean}
     */
    getRecordingState() {
        return this.isRecording;
    }
}

// Export singleton instance
const audioRecorder = new AudioRecorder();
module.exports = audioRecorder;

