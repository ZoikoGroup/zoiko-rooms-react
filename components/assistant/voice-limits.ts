/** Limits shared by the microphone button and the transcription route. */
export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_RECORDING_SECONDS = 60;
/** Room for a minute of speech in the formats browsers record. */
export const MAX_AUDIO_BYTES = 1_500_000;
export const AUDIO_TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/wav"] as const;
