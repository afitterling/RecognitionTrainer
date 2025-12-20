import type { Route } from "./+types/home";
import { useEffect, useMemo, useRef, useState } from "react";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Memory Training" },
    { name: "description", content: "Train your memory with numbers or license plates." },
  ];
}

type GameMode = "numbers" | "plates";
type Country = "germany" | "usa" | "uk" | "france";
type Difficulty = "easy" | "medium" | "hard";

interface Settings {
  mode: GameMode;
  country: Country;
  difficulty: Difficulty;
  displayTime: number;
}

const STORAGE_KEY = "memory-training-settings";

function getDefaultSettings(): Settings {
  return {
    mode: "plates",
    country: "germany",
    difficulty: "medium",
    displayTime: 3,
  };
}

function loadSettings(): Settings {
  if (typeof window === "undefined") return getDefaultSettings();
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...getDefaultSettings(), ...JSON.parse(stored) };
    }
  } catch (e) {
    console.error("Failed to load settings", e);
  }
  return getDefaultSettings();
}

function saveSettings(settings: Settings) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error("Failed to save settings", e);
  }
}

function randomFrom<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateGermanPlate(difficulty: Difficulty) {
  const cityCodes = [
    "B", "M", "HH", "S", "F", "K", "L", "D", "HB", "E",
    "AC", "A", "AA", "AB", "AN", "BA", "BI", "BO", "BN", "BS",
    "C", "DD", "DO", "DU", "ER", "ES", "FF", "GI", "GOE", "G",
    "H", "HD", "HN", "HR", "HRO", "HST", "KA", "KS", "KE", "KEL",
    "MA", "MS", "MZ", "N", "ND", "OL", "PF", "R", "RE", "RO",
    "SD", "SHG", "ST", "TR", "W", "WL", "WOB", "ZW", "NA", "HB",
  ];
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  const city = randomFrom(cityCodes);

  let letterCount = 1;
  let digitCount = 1;

  if (difficulty === "medium") {
    letterCount = Math.random() < 0.5 ? 1 : 2;
    digitCount = Math.floor(Math.random() * 3) + 2; // 2-4
  } else if (difficulty === "hard") {
    letterCount = 2;
    digitCount = Math.floor(Math.random() * 3) + 3; // 3-5
  }

  const tailLetters = Array.from({ length: letterCount }, () => randomFrom(letters.split(""))).join("");
  const digits = Array.from({ length: digitCount }, () => String(Math.floor(Math.random() * 10))).join("");

  return `${city}-${tailLetters} ${digits}`;
}

function generateUSAPlate(difficulty: Difficulty) {
  const states = ["CA", "NY", "TX", "FL", "IL", "PA", "OH", "GA", "NC", "MI"];
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const state = randomFrom(states);

  let letterCount = 2;
  let digitCount = 2;

  if (difficulty === "medium") {
    letterCount = 3;
    digitCount = 3;
  } else if (difficulty === "hard") {
    letterCount = Math.floor(Math.random() * 3) + 3; // 3-5
    digitCount = Math.floor(Math.random() * 2) + 4; // 4-5
  }

  const plateLetters = Array.from({ length: letterCount }, () => randomFrom(letters.split(""))).join("");
  const digits = Array.from({ length: digitCount }, () => String(Math.floor(Math.random() * 10))).join("");

  return `${state} ${plateLetters} ${digits}`;
}

function generateUKPlate(difficulty: Difficulty) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const age = String(Math.floor(Math.random() * 73)).padStart(2, "0");

  let letterCount1 = 2;
  let letterCount2 = 2;

  if (difficulty === "medium") {
    letterCount2 = 3;
  } else if (difficulty === "hard") {
    letterCount1 = 3;
    letterCount2 = 4;
  }

  const prefix = Array.from({ length: letterCount1 }, () => randomFrom(letters.split(""))).join("");
  const suffix = Array.from({ length: letterCount2 }, () => randomFrom(letters.split(""))).join("");

  return `${prefix}${age} ${suffix}`;
}

function generateFrancePlate(difficulty: Difficulty) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  let letterCount = 2;
  let digitCount1 = 2;

  if (difficulty === "medium") {
    letterCount = 2;
    digitCount1 = 3;
  } else if (difficulty === "hard") {
    letterCount = 3;
    digitCount1 = 4;
  }

  const prefix = Array.from({ length: letterCount }, () => randomFrom(letters.split(""))).join("");
  const digits1 = Array.from({ length: digitCount1 }, () => String(Math.floor(Math.random() * 10))).join("");
  const suffix = Array.from({ length: letterCount }, () => randomFrom(letters.split(""))).join("");

  return `${prefix}-${digits1}-${suffix}`;
}

function generatePlate(country: Country, difficulty: Difficulty): string {
  switch (country) {
    case "germany": return generateGermanPlate(difficulty);
    case "usa": return generateUSAPlate(difficulty);
    case "uk": return generateUKPlate(difficulty);
    case "france": return generateFrancePlate(difficulty);
  }
}

function generateNumber(difficulty: Difficulty): string {
  let length = 3;
  if (difficulty === "medium") length = 6;
  if (difficulty === "hard") length = 10;

  return Array.from({ length }, () => String(Math.floor(Math.random() * 10))).join("");
}

function generateChallenge(settings: Settings): string {
  if (settings.mode === "numbers") {
    return generateNumber(settings.difficulty);
  }
  return generatePlate(settings.country, settings.difficulty);
}

function normalize(s: string) {
  return s.replace(/\s+/g, "").replace(/-/g, "").toUpperCase();
}

export default function Home() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [showSetup, setShowSetup] = useState<boolean>(false);

  const [challenge, setChallenge] = useState<string>("");
  const [phase, setPhase] = useState<"idle" | "show" | "input" | "result">("idle");
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [answer, setAnswer] = useState<string>("");
  const [correct, setCorrect] = useState<boolean | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const updateSettings = (partial: Partial<Settings>) => {
    const updated = { ...settings, ...partial };
    setSettings(updated);
    saveSettings(updated);
  };

  const start = () => {
    const newChallenge = generateChallenge(settings);
    setChallenge(newChallenge);
    setAnswer("");
    setCorrect(null);
    setTimeLeft(settings.displayTime);
    setPhase("show");
  };

  // Countdown while showing
  useEffect(() => {
    if (phase !== "show") return;
    if (timeLeft <= 0) {
      setPhase("input");
      return;
    }

    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timeLeft]);

  // focus input when entering input phase
  useEffect(() => {
    if (phase === "input") {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [phase]);

  // Handle Enter key in result phase to start next round
  useEffect(() => {
    if (phase !== "result") return;

    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        start();
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [phase]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const ok = normalize(answer) === normalize(challenge);
    setCorrect(ok);
    setPhase("result");
  };

  const tryAgain = () => {
    setAnswer("");
    setCorrect(null);
    setPhase("idle");
  };

  const challengeDisplay = useMemo(() => challenge, [challenge]);

  if (showSetup) {
    return (
      <main className="pt-16 p-4 container mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white">Settings</h1>

        <div className="space-y-6 mb-6 bg-gradient-to-br from-blue-50 to-teal-50 dark:from-blue-900 dark:to-teal-900 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          {/* Game Mode */}
          <div>
            <label className="block font-semibold mb-2 text-gray-900 dark:text-white text-lg">Game Mode</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mode"
                  checked={settings.mode === "plates"}
                  onChange={() => updateSettings({ mode: "plates" })}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-gray-800 dark:text-gray-100 font-medium">License Plates</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="mode"
                  checked={settings.mode === "numbers"}
                  onChange={() => updateSettings({ mode: "numbers" })}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-gray-800 dark:text-gray-100 font-medium">Numbers</span>
              </label>
            </div>
          </div>

          {/* Country Selection (only for plates) */}
          {settings.mode === "plates" && (
            <div>
              <label className="block font-semibold mb-2 text-gray-900 dark:text-white text-lg">Country</label>
              <div className="grid grid-cols-2 gap-2">
                {(["germany", "usa", "uk", "france"] as Country[]).map((c) => (
                  <label key={c} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="country"
                      checked={settings.country === c}
                      onChange={() => updateSettings({ country: c })}
                      className="w-4 h-4 text-teal-600"
                    />
                    <span className="capitalize text-gray-800 dark:text-gray-100 font-medium">{c}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Difficulty */}
          <div>
            <label className="block font-semibold mb-2 text-gray-900 dark:text-white text-lg">Difficulty</label>
            <div className="flex gap-4">
              {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                <label key={d} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="difficulty"
                    checked={settings.difficulty === d}
                    onChange={() => updateSettings({ difficulty: d })}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="capitalize text-gray-800 dark:text-gray-100 font-medium">{d}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Display Time */}
          <div>
            <label className="block font-semibold mb-2 text-gray-900 dark:text-white text-lg">Display Time (seconds)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={settings.displayTime}
              onChange={(e) => updateSettings({ displayTime: Math.max(1, Number(e.target.value) || 1) })}
              className="border-2 border-blue-300 dark:border-blue-600 p-2 rounded w-24 bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-semibold"
            />
          </div>
        </div>

        <button
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-teal-600 text-white rounded-lg hover:from-blue-700 hover:to-teal-700 font-semibold shadow-lg"
          onClick={() => setShowSetup(false)}
        >
          Save & Close
        </button>
      </main>
    );
  }

  return (
    <main className="pt-16 p-4 container mx-auto max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Memory Training</h1>
        <button
          className="px-4 py-2 border-2 border-blue-500 dark:border-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900 text-gray-900 dark:text-white font-semibold"
          onClick={() => setShowSetup(true)}
        >
          ⚙️ Settings
        </button>
      </div>

      <div className="mb-4 p-4 bg-gradient-to-r from-blue-100 to-teal-100 dark:from-blue-800 dark:to-teal-800 rounded-lg text-sm border-2 border-blue-300 dark:border-blue-500">
        <p className="text-gray-900 dark:text-white font-medium"><strong>Mode:</strong> {settings.mode === "plates" ? "License Plates" : "Numbers"}</p>
        {settings.mode === "plates" && (
          <p className="text-gray-900 dark:text-white font-medium"><strong>Country:</strong> {settings.country}</p>
        )}
        <p className="text-gray-900 dark:text-white font-medium"><strong>Difficulty:</strong> {settings.difficulty}</p>
        <p className="text-gray-900 dark:text-white font-medium"><strong>Display Time:</strong> {settings.displayTime}s</p>
      </div>

      <div className="mb-6 p-6 rounded-lg border-2 border-blue-400 dark:border-blue-500 bg-white dark:bg-gray-800 text-center">
        {phase === "idle" && (
          <>
            <p className="mb-4 text-gray-900 dark:text-white font-medium">
              Click Start to see a {settings.mode === "plates" ? "license plate" : "number"} for {settings.displayTime} seconds.
            </p>
            <button
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
              onClick={start}
            >
              Start
            </button>
          </>
        )}

        {phase === "show" && (
          <>
            <p className="mb-2 text-sm text-blue-600 dark:text-blue-400 font-semibold">Memorize this:</p>
            <div className="text-6xl font-mono tracking-widest mb-4 text-gray-900 dark:text-white font-bold">{challengeDisplay}</div>
            <p className="text-sm text-teal-600 dark:text-teal-400 font-semibold">Time left: {timeLeft}s</p>
          </>
        )}

        {phase === "input" && (
          <form onSubmit={submit} className="space-y-4">
            <p className="mb-2 text-sm text-blue-600 dark:text-blue-400 font-semibold">Enter what you saw:</p>
            <input
              ref={inputRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={settings.mode === "plates" ? "e.g. B-AB 1234" : "e.g. 123456"}
              className="border-2 border-blue-300 dark:border-blue-500 p-3 rounded-lg w-full text-lg text-center font-mono bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-semibold"
            />
            <div className="flex gap-2 justify-center">
              <button
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold shadow-lg"
                type="submit"
              >
                Check
              </button>
              <button
                type="button"
                className="px-6 py-2 border-2 border-teal-500 dark:border-teal-400 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-900 text-gray-900 dark:text-white font-semibold"
                onClick={() => {
                  setPhase("show");
                  setTimeLeft(settings.displayTime);
                }}
              >
                Show Again
              </button>
            </div>
          </form>
        )}

        {phase === "result" && (
          <div>
            {correct ? (
              <p className="text-green-600 font-semibold text-xl">✓ Correct!</p>
            ) : (
              <>
                <p className="text-red-600 font-semibold text-xl">✗ Wrong</p>
                <p className="text-sm text-gray-700 mt-2">
                  Correct was: <span className="font-mono font-semibold">{challengeDisplay}</span>
                </p>
              </>
            )}
            <div className="mt-4 flex gap-2 justify-center">
              <button
                className="px-6 py-2 bg-gradient-to-r from-blue-600 to-teal-600 text-white rounded-lg hover:from-blue-700 hover:to-teal-700 font-semibold shadow-lg"
                onClick={start}
              >
                Next Round
              </button>
              <button
                className="px-6 py-2 border-2 border-gray-500 dark:border-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-semibold"
                onClick={tryAgain}
              >
                Back to Start
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-sm text-gray-700 dark:text-gray-300 text-center font-medium">
        Note: Case, spaces and dashes are ignored when checking.
      </p>
    </main>
  );
}
