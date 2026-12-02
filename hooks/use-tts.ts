import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
import { useCallback, useRef, useState } from "react";
import { Platform } from "react-native";

import { getLanguage, PIPER_MODEL_URLS } from "@/data/languages";
import {
  getPiperModelPath,
  PIPER_MODELS_DIR,
} from "@/hooks/use-piper-download";
import { synthesizeSpeechDetailed } from "@/services/husika-api";
import ExpoEspeak from "expo-espeak";

// ExpoEspeak only works inside a native Android development build.
// On web and in Expo Go it throws — we surface a friendly message instead.
const isNativeTTSAvailable = Platform.OS === "android";

export type TTSStatus = "idle" | "loading" | "playing" | "error";

interface UseTTSOptions {
  languageCode: string;
  speed?: number;
  pitch?: number;
}

export function useTTS({
  languageCode,
  speed = 175,
  pitch = 50,
}: UseTTSOptions) {
  const [status, setStatus] = useState<TTSStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [activeText, setActiveText] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const language = getLanguage(languageCode);

  const stop = useCallback(async () => {
    const snd = soundRef.current;
    if (snd) {
      soundRef.current = null;
      await snd.stopAsync().catch(() => null);
      await snd.unloadAsync().catch(() => null);
    }
    setStatus("idle");
  }, []);

  const speak = useCallback(
    async (text: string) => {
      if (!text.trim() || !language) return;

      setError(null);
      setStatus("loading");
      setActiveText(text);

      try {
        await stop();

        if (language.engine === "piper") {
          if (!isNativeTTSAvailable) {
            throw new Error("Piper TTS requires an Android development build.");
          }

          const spec = PIPER_MODEL_URLS[languageCode];
          if (!spec)
            throw new Error("No Piper model spec found for this language.");

          const onnxPath = getPiperModelPath(spec.filename).replace(
            "file://",
            "",
          );
          const configPath =
            `${PIPER_MODELS_DIR}${spec.filename}.onnx.json`.replace(
              "file://",
              "",
            );

          const info = await FileSystem.getInfoAsync(`file://${onnxPath}`);
          if (!info.exists) {
            throw new Error(
              "Piper model not downloaded yet. Download it from the Languages screen first.",
            );
          }

          await ExpoEspeak.initializeAsync();
          const { wavPath } = await ExpoEspeak.piperSynthesizeAsync(
            text,
            onnxPath,
            configPath,
          );

          await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });

          const { sound } = await Audio.Sound.createAsync(
            { uri: `file://${wavPath}` },
            { shouldPlay: true },
          );
          soundRef.current = sound;
          setStatus("playing");

          sound.setOnPlaybackStatusUpdate((ps) => {
            if (!ps.isLoaded) return;
            if (ps.didJustFinish) {
              soundRef.current = null;
              sound.unloadAsync().catch(() => null);
              setStatus("idle");
              setActiveText(null);
            }
          });
        } else if (language.engine === "offline") {
          if (!isNativeTTSAvailable) {
            throw new Error(
              "Offline TTS requires an Android development build. Not available in Expo Go or on web.",
            );
          }

          await ExpoEspeak.initializeAsync();

          const { wavPath } = await ExpoEspeak.synthesizeAsync(
            text,
            language.voice,
            speed,
            pitch,
          );

          await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });

          const { sound } = await Audio.Sound.createAsync(
            { uri: `file://${wavPath}` },
            { shouldPlay: true },
          );
          soundRef.current = sound;
          setStatus("playing");

          sound.setOnPlaybackStatusUpdate((ps) => {
            if (!ps.isLoaded) return;
            if (ps.didJustFinish) {
              soundRef.current = null;
              sound.unloadAsync().catch(() => null);
              setStatus("idle");
              setActiveText(null);
            }
          });
        } else {
          const { audioBase64, engine } = await synthesizeSpeechDetailed(
            text,
            language.voice,
          );
          // The server falls back to another voice when a fine-tuned model is not
          // enabled. Never play that audio under the model's name.
          if (language.engine === "finetuned" && !engine.endsWith("_vits")) {
            throw new Error(
              "This model is not enabled on the server. Enable it there, then try again.",
            );
          }
          const tempPath = `${FileSystem.cacheDirectory}husika_tts_${Date.now()}.wav`;
          await FileSystem.writeAsStringAsync(tempPath, audioBase64, {
            encoding: "base64",
          });

          await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });

          const { sound } = await Audio.Sound.createAsync(
            { uri: tempPath },
            { shouldPlay: true },
          );
          soundRef.current = sound;
          setStatus("playing");

          sound.setOnPlaybackStatusUpdate((ps) => {
            if (!ps.isLoaded) return;
            if (ps.didJustFinish) {
              soundRef.current = null;
              sound.unloadAsync().catch(() => null);
              FileSystem.deleteAsync(tempPath, { idempotent: true }).catch(
                () => null,
              );
              setStatus("idle");
              setActiveText(null);
            }
          });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setStatus("error");
        setActiveText(null);
      }
    },
    [language, speed, pitch, stop],
  );

  return { speak, stop, status, error, activeText };
}
