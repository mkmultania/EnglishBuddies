import { Blob } from '@google/genai';

export function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function float32ToPCM16(float32: Float32Array): Int16Array {
  const l = float32.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return int16;
}

export function createAudioBlob(data: Float32Array): Blob {
  const pcm16 = float32ToPCM16(data);
  const base64 = arrayBufferToBase64(pcm16.buffer);
  return {
    data: base64,
    mimeType: 'audio/pcm;rate=16000',
  };
}

export async function decodeAudioData(
  base64Data: string,
  audioContext: AudioContext
): Promise<AudioBuffer> {
  const bytes = base64ToUint8Array(base64Data);
  
  if (bytes.length === 0) {
    // Return a silent 1-sample buffer to prevent errors
    return audioContext.createBuffer(1, 1, 24000);
  }

  // Ensure byte length is even for Int16Array
  const len = bytes.length;
  const alignedLen = len % 2 === 0 ? len : len - 1;
  
  // Gemini returns raw PCM 16-bit, 24kHz, 1 channel (little endian)
  // We map the buffer view carefully
  const dataInt16 = new Int16Array(bytes.buffer, 0, alignedLen / 2);
  
  const sampleRate = 24000;
  const numChannels = 1;
  const frameCount = dataInt16.length / numChannels;

  const buffer = audioContext.createBuffer(numChannels, frameCount, sampleRate);
  const channelData = buffer.getChannelData(0);

  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }

  return buffer;
}