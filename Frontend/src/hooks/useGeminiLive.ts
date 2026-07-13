import { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

/**
 * useGeminiLive — Deepgram Voice Agent Integration
 *
 * Architecture:
 *   Browser Mic (PCM16 @ 16kHz)
 *     → socket.emit('audio-chunk')
 *       → Backend agentService.js
 *         → Deepgram Voice Agent (STT + Gemini 2.5 Flash + Aura-2 TTS)
 *       → socket.emit('ai-audio-chunk')  [raw PCM16 @ 24kHz]
 *   Browser Speaker ← decode & play
 */
export function useGeminiLive(
  apiUrl: string,
  onUserFinalText?: (text: string) => void,
  onUserInterimText?: (text: string) => void,
  onAITextChunk?: (chunk: string) => void,
  onFunctionCall?: (functionCall: any) => void,
  language?: string     // NEW: active UI language code (e.g. 'mr', 'hi', 'en')
) {
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [userVoiceIntensity, setUserVoiceIntensity] = useState(0);

  const socketRef = useRef<Socket | null>(null);

  // ─── TTS Feedback Loop Prevention ───────────────────────────────────────
  // When AI TTS is playing, STOP sending mic audio to backend.
  // Without this, the mic picks up the speaker and creates a loop:
  //   AI speaks → mic hears AI → Deepgram transcribes → Gemini fires again
  const isSpeakingRef = useRef<boolean>(false);

  // Playback queue for seamless PCM16 audio stitching
  const playbackCtxRef  = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);

  // ─── Callback Refs (updated each render, zero reconnect cost) ──────────────
  const onUserFinalTextRef   = useRef(onUserFinalText);
  const onUserInterimTextRef = useRef(onUserInterimText);
  const onAITextChunkRef     = useRef(onAITextChunk);
  const onFunctionCallRef    = useRef(onFunctionCall);

  useEffect(() => {
    onUserFinalTextRef.current   = onUserFinalText;
    onUserInterimTextRef.current = onUserInterimText;
    onAITextChunkRef.current     = onAITextChunk;
    onFunctionCallRef.current    = onFunctionCall;
  });

  // ─── Socket Lifecycle — single connection per apiUrl ───────────────────────
  useEffect(() => {
    const baseUrl = apiUrl.replace(/\/api\/?$/, '');
    // 🚨 SOCKET CREATED LOG — in development, if you see this more than once
    // without refreshing, React useEffect deps or StrictMode is causing double mounts.
    console.log('🚨 SOCKET CREATED — connecting to:', baseUrl);

    const socket = io(baseUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity, // survive nodemon restarts & network blips
      timeout: 10000,
      forceBase64: false,
    });

    // Tell socket.io to deliver binary data as ArrayBuffer in the browser
    (socket.io as any).engine?.on('upgrade', () => {
      (socket.io as any).engine.binaryType = 'arraybuffer';
    });

    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
      setIsLiveConnected(true);
    });

    socket.on('reconnect', (attempt: number) => {
      console.log(`🔄 Socket reconnected after ${attempt} attempt(s):`, socket.id);
      setIsLiveConnected(true);
    });

    socket.on('reconnect_attempt', (attempt: number) => {
      console.log(`⏳ Socket reconnect attempt #${attempt}...`);
    });

    socket.on('reconnect_error', (err: Error) => {
      console.warn('⚠️ Reconnect error:', err.message);
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason);
      setIsLiveConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('⚠️ Socket connect error:', err.message);
    });

    // User speech transcript from agent STT
    socket.on('interim-transcript', (text: string) => {
      onUserInterimTextRef.current?.(text);
    });

    socket.on('final-transcript', (text: string) => {
      console.log('📝 Final transcript:', text);
      onUserFinalTextRef.current?.(text);
    });

    // Agent text response
    socket.on('ai-text-chunk', (chunk: string) => {
      onAITextChunkRef.current?.(chunk);
    });

    // ─── TTS Feedback Loop Prevention ─────────────────────────────
    // Backend fires 'agent-speaking' when Aura-2 TTS starts playing.
    // We set isSpeakingRef so onaudioprocess drops all mic chunks.
    socket.on('agent-speaking', () => {
      console.log('🔇 [Hook] Agent started speaking — mic audio gated');
      isSpeakingRef.current = true;
      setIsAiSpeaking(true);
    });

    // Backend fires 'agent-done' when Aura-2 TTS finishes (+ 500ms decay delay).
    socket.on('agent-done', () => {
      console.log('🎤 [Hook] Agent finished speaking — mic audio resumed');
      isSpeakingRef.current = false;
      setIsAiSpeaking(false);
    });

    // Raw PCM16 audio from Deepgram Aura-2 TTS (24kHz, linear16, no container)
    socket.on('ai-audio-chunk', (data: ArrayBuffer | Buffer | number[]) => {
      playPCM16Chunk(data);
    });

    // Booking function call
    socket.on('ai-tool-call', (toolCall: any) => {
      console.log('🚕 Tool call:', toolCall.name, toolCall.args);
      onFunctionCallRef.current?.(toolCall);
    });

    socket.on('agent-error', (err: { message: string }) => {
      console.error('🤖 Agent error:', err.message);
    });

    socketRef.current = socket;

    return () => {
      console.log('🔌 Disconnecting socket...');
      socket.disconnect();
      socketRef.current = null;
      setIsLiveConnected(false);
      setIsMicActive(false);
    };
  }, [apiUrl]); // ← ONLY recreate socket if server URL changes

  // ─── PCM16 Audio Playback ───────────────────────────────────────────────────
  /**
   * Plays a raw PCM16 audio chunk from Deepgram Voice Agent TTS.
   * Output is linear16 at 24000 Hz with no container — must be decoded manually.
   */
  const playPCM16Chunk = useCallback((data: ArrayBuffer | Uint8Array | number[] | any) => {
    const SAMPLE_RATE = 24000; // Deepgram Aura-2 output rate

    // Ensure we have a live AudioContext at the correct sample rate
    if (!playbackCtxRef.current || playbackCtxRef.current.state === 'closed') {
      playbackCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: SAMPLE_RATE,
      });
      nextPlayTimeRef.current = playbackCtxRef.current.currentTime + 0.05;
    }

    const audioCtx = playbackCtxRef.current;

    // Convert incoming data to ArrayBuffer — browser-safe checks only (no Buffer/Node.js APIs)
    // We cast to `ArrayBuffer` because TypeScript types `.buffer` as `ArrayBuffer | SharedArrayBuffer`,
    // but in a browser audio pipeline it is always a plain ArrayBuffer — SharedArrayBuffer requires
    // explicit opt-in via cross-origin isolation headers which we don't use.
    let arrayBuf: ArrayBuffer;
    if (data instanceof ArrayBuffer) {
      // Already an ArrayBuffer — most common case from socket.io binary events
      arrayBuf = data;
    } else if (data instanceof Uint8Array) {
      // Typed array — copy just the relevant slice of the backing buffer
      arrayBuf = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    } else if (ArrayBuffer.isView(data)) {
      // Any other TypedArray (Int16Array, Float32Array, etc.)
      const view = data as any;
      arrayBuf = view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength) as ArrayBuffer;
    } else if (Array.isArray(data)) {
      // Plain number array (e.g., JSON-serialized bytes)
      arrayBuf = new Uint8Array(data).buffer as ArrayBuffer;
    } else if (data && typeof data === 'object' && data.data) {
      // Socket.io may wrap binary as { type: 'Buffer', data: [...] }
      arrayBuf = new Uint8Array(data.data).buffer as ArrayBuffer;
    } else {
      console.warn('Unknown audio data type:', typeof data);
      return;
    }

    // Decode raw Int16 PCM → Float32 for Web Audio API
    const int16View = new Int16Array(arrayBuf);
    if (int16View.length === 0) return;

    const float32 = new Float32Array(int16View.length);
    for (let i = 0; i < int16View.length; i++) {
      float32[i] = int16View[i] / 32768.0; // normalize to [-1, 1]
    }

    // Create AudioBuffer and schedule playback
    const audioBuffer = audioCtx.createBuffer(1, float32.length, SAMPLE_RATE);
    audioBuffer.copyToChannel(float32, 0);

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);

    // Schedule seamlessly after the last chunk
    const startTime = Math.max(nextPlayTimeRef.current, audioCtx.currentTime + 0.01);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + audioBuffer.duration;

    setIsAiSpeaking(true);
    source.onended = () => {
      // Only mark silent when the entire queue is done
      if (audioCtx.currentTime >= nextPlayTimeRef.current - 0.05) {
        setIsAiSpeaking(false);
      }
    };
  }, []);

  // ─── Mic Controls ───────────────────────────────────────────────────────────
  const startMic = useCallback(() => {
    setIsMicActive(true);
    // Send the user's selected language so the backend creates a language-aware agent session
    socketRef.current?.emit('start-listening', { language: language || 'en' });
  }, [language]);

  const stopMic = useCallback(() => {
    setIsMicActive(false);
    socketRef.current?.emit('stop-listening');
  }, []);

  const sendTextMessage = useCallback((text: string) => {
    socketRef.current?.emit('text-message', text);
  }, []);

  // ─── PCM16 Microphone Capture → Socket ──────────────────────────────────────
  useEffect(() => {
    if (!isMicActive || !isLiveConnected) return;

    let mediaStream: MediaStream | null = null;
    let audioContext: AudioContext | null = null;
    let processor: ScriptProcessorNode | null = null;

    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      mediaStream = stream;

      // Capture at 16kHz to match agent settings (input.sample_rate: 16000)
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
      });

      const source = audioContext.createMediaStreamSource(stream);
      processor = audioContext.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (e) => {
        // ── TTS Feedback Gate ────────────────────────────────────────
        // If the AI is currently speaking, drop ALL mic audio buffers.
        // This is the frontend companion to the backend sttService gate.
        if (isSpeakingRef.current) return;
        // ─────────────────────────────────────────────────
        if (socketRef.current?.connected) {
          const input = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(input.length);
          for (let i = 0; i < input.length; i++) {
            pcm16[i] = Math.max(-32768, Math.min(32767, Math.round(input[i] * 32767)));
          }
          socketRef.current.emit('audio-chunk', pcm16.buffer);

          // Update voice intensity indicator
          const rms = Math.sqrt(input.reduce((s, v) => s + v * v, 0) / input.length);
          setUserVoiceIntensity(Math.min(1, rms * 8));
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    }).catch((err) => {
      console.error('🎤 Mic access error:', err);
    });

    return () => {
      processor?.disconnect();
      audioContext?.close();
      mediaStream?.getTracks().forEach((t) => t.stop());
      setUserVoiceIntensity(0);
    };
  }, [isMicActive, isLiveConnected]);

  // ─── Barge-in: stop agent audio when user speaks ────────────────────────────
  const handleBargeIn = useCallback(() => {
    if (isAiSpeaking && playbackCtxRef.current) {
      playbackCtxRef.current.close();
      playbackCtxRef.current = null;
      nextPlayTimeRef.current = 0;
      setIsAiSpeaking(false);
      socketRef.current?.emit('barge-in');
    }
  }, [isAiSpeaking]);

  // ─── Legacy API compatibility (connectLive/disconnectLive are no-ops) ────────
  const connectLive    = useCallback(() => {}, []);
  const disconnectLive = useCallback(() => {}, []);

  return {
    isLiveConnected,
    isMicActive,
    isAiSpeaking,
    userVoiceIntensity,
    connectLive,
    disconnectLive,
    startMic,
    stopMic,
    sendTextMessage,
    handleBargeIn,
  };
}
