import { LANGUAGE_CONFIG, SARVAM_MODELS } from '../../config/constants.js';
import type { SupportedLang } from '../../types/domain.js';
import type { ISpeechProvider } from './interfaces.js';
import { getSarvamClient, mapSarvamError } from './sarvamClient.js';

/**
 * Sarvam Speech adapter implementing `ISpeechProvider` (SRP + ISP).
 * - TTS: `bulbul:v4-flash` returning compact MP3 base64 audio.
 * - STT: `saaras:v4` in `codemix` mode supporting 22 Indian languages + English & Hinglish.
 */
export class SarvamSpeechProvider implements ISpeechProvider {
  async synthesizeAudioSpark(
    text: string,
    languageCode: SupportedLang
  ): Promise<{ audioBase64: string; mimeType: string }> {
    try {
      const client = getSarvamClient();
      const langMeta = LANGUAGE_CONFIG[languageCode] ?? LANGUAGE_CONFIG['en-IN'];
      const cleanedText = text.replace(/[*#`_]/g, '').trim().slice(0, 2200);

      const response = await client.textToSpeech.convert(
        {
          model: SARVAM_MODELS.TTS,
          text: cleanedText,
          language_code: langMeta.ttsLanguageCode as never,
          ...(langMeta.ttsSpeaker ? { speaker: langMeta.ttsSpeaker as never } : {}),
          output_audio_codec: 'mp3',
        },
        { timeoutInSeconds: 20, maxRetries: 1 }
      );

      const audioBase64 = (response.audios || []).join('');
      return {
        audioBase64,
        mimeType: 'audio/mpeg',
      };
    } catch (err) {
      throw mapSarvamError(err, 'Bulbul v4 Flash text-to-speech');
    }
  }

  async transcribeAudio(
    audioBuffer: Buffer,
    filename: string,
    mimeType: string
  ): Promise<{ transcript: string; languageCode: string }> {
    try {
      const client = getSarvamClient();
      const response = await client.speechToText.transcribe({
        file: {
          data: audioBuffer,
          filename: filename || 'recording.webm',
          contentType: mimeType || 'audio/webm',
        },
        model: SARVAM_MODELS.STT,
        mode: 'codemix',
      });

      return {
        transcript: (response.transcript || '').trim(),
        languageCode: response.language_code || 'unknown',
      };
    } catch (err) {
      throw mapSarvamError(err, 'Saaras v4 speech-to-text');
    }
  }
}
