import axios from 'axios';

class TTSService {
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isSpeaking: boolean = false;

  private initAudioContext() {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContextClass();
    }
  }

  public async speak(text: string, language: string = 'en', onEndCallback?: () => void, msgId?: string, speakingStyle: string = 'Cool Dude') {
    // Cancel any ongoing speech
    this.cancel();

    if (!text || text.trim().length === 0) {
      if (onEndCallback) onEndCallback();
      return;
    }

    this.isSpeaking = true;
    try {
      // 1. Fetch audio stream from our backend proxy
      const response = await axios.post(
        '/api/tts/speak',
        { text, language, speakingStyle },
        { responseType: 'arraybuffer' }
      );

      this.initAudioContext();
      const audioCtx = this.audioContext!;

      // 2. Decode the audio data (mp3/wav)
      const audioBuffer = await audioCtx.decodeAudioData(response.data);

      // 3. Play the audio buffer
      this.currentSource = audioCtx.createBufferSource();
      this.currentSource.buffer = audioBuffer;
      this.currentSource.connect(audioCtx.destination);

      this.currentSource.onended = () => {
        this.isSpeaking = false;
        if (onEndCallback) onEndCallback();
      };

      this.currentSource.start(0);

    } catch (error) {
      console.error("TTS Service Error:", error);
      this.isSpeaking = false;
      if (onEndCallback) onEndCallback();
    }
  }

  public cancel() {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch (e) {
        // Ignore if already stopped
      }
      this.currentSource.disconnect();
      this.currentSource = null;
    }
    this.isSpeaking = false;
  }

  public getSpeakingState() {
    return this.isSpeaking;
  }
}

export const ttsService = new TTSService();
