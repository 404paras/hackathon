import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_RECORDING_SECONDS = 25;

/**
 * Reusable browser microphone recorder hook supporting Chrome/Firefox (WebM) & Safari (MP4).
 * Automatically caps recordings at 25 seconds to stay safely within Sarvam Saaras v4's 30s REST limit.
 */
export function useVoiceRecorder(onComplete?: (blob: Blob) => void) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const cleanupStream = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecording(false);
    cleanupStream();
  }, [cleanupStream]);

  const startRecording = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not supported on this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      const mimeType = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        if (blob.size > 500) {
          onCompleteRef.current?.(blob);
        } else {
          setError('That recording was too short — hold the mic a little longer and try again.');
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setSeconds(0);

      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= MAX_RECORDING_SECONDS) {
            stopRecording();
            return MAX_RECORDING_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      setError(
        name === 'NotFoundError' || name === 'OverconstrainedError'
          ? 'No microphone found. Plug one in and try again.'
          : name === 'NotReadableError'
            ? 'Your microphone is in use by another app. Close it and try again.'
            : name === 'NotAllowedError' || name === 'SecurityError'
              ? 'Microphone permission denied. Please allow mic access and try again.'
              : 'Could not start recording. Please try again.'
      );
      cleanupStream();
    }
  }, [cleanupStream, stopRecording]);

  useEffect(() => {
    return () => cleanupStream();
  }, [cleanupStream]);

  return {
    recording,
    seconds,
    maxSeconds: MAX_RECORDING_SECONDS,
    error,
    startRecording,
    stopRecording,
  };
}
