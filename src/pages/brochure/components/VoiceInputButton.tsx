import { useCallback, useEffect, useRef, useState } from "react";
import { ActionIcon, Tooltip } from "@mantine/core";
import { Mic, MicOff } from "lucide-react";

interface SpeechResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechResultLike>;
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const getSpeechRecognitionConstructor = () => {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as SpeechRecognitionWindow;
  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
};

const errorMessage = (error: string) => {
  if (error === "not-allowed" || error === "service-not-allowed") {
    return "Allow microphone access and speech recognition in your browser settings.";
  }
  if (error === "no-speech") return "No speech was detected. Try again.";
  if (error === "audio-capture") return "No microphone was found.";
  return "Voice input could not start. Please try again.";
};

export const useSpeechTranscription = () => {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [error, setError] = useState<{ fieldId: string; message: string } | null>(null);
  const constructor = getSpeechRecognitionConstructor();

  const toggle = useCallback((fieldId: string, onTranscript: (text: string) => void) => {
    if (!constructor) {
      setError({ fieldId, message: "Voice input is not supported in this browser." });
      return;
    }

    if (activeField === fieldId) {
      recognitionRef.current?.stop();
      return;
    }

    recognitionRef.current?.abort();
    const recognition = new constructor() as unknown as SpeechRecognitionLike;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = navigator.language || "en-US";
    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length }, (_, index) => event.results[index])
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(" ");
      if (transcript) onTranscript(transcript);
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current === recognition) {
        setError({ fieldId, message: errorMessage(event.error) });
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
        setActiveField(null);
      }
    };
    recognitionRef.current = recognition;
    setActiveField(fieldId);
    setError(null);

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setActiveField(null);
      setError({ fieldId, message: "Voice input could not start. Please try again." });
    }
  }, [activeField, constructor]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  return {
    activeField,
    error,
    supported: Boolean(constructor),
    toggle,
  };
};

interface VoiceInputButtonProps {
  label: string;
  listening: boolean;
  supported: boolean;
  error?: string;
  onClick: () => void;
}

export const VoiceInputButton = ({
  label,
  listening,
  supported,
  error,
  onClick,
}: VoiceInputButtonProps) => (
  <Tooltip
    label={error || (!supported
      ? "Voice input is not supported in this browser."
      : listening ? "Listening. Click to stop." : `Dictate ${label.toLowerCase()}`)}
    withArrow
  >
    <ActionIcon
      type="button"
      size="sm"
      variant={listening ? "light" : "subtle"}
      color={listening ? "red" : "gray"}
      aria-label={listening ? `Stop voice input for ${label}` : `Start voice input for ${label}`}
      aria-pressed={listening}
      onClick={onClick}
    >
      {listening ? <MicOff size={15} /> : <Mic size={15} />}
    </ActionIcon>
  </Tooltip>
);
