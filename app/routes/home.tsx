import type { Route } from "./+types/home";
import { useEffect, useMemo, useRef, useState } from "react";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Nummernschild-Übung" },
    { name: "description", content: "Zeige ein deutsches Nummernschild kurz und tippe es danach ein." },
  ];
}

function randomFrom<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateGermanPlate() {
  // Simple realistic-ish German plate generator: City code (1-3 letters), 1-2 letters, 1-4 digits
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
  const letterCount = Math.random() < 0.6 ? 1 : 2;
  const tailLetters = Array.from({ length: letterCount }, () => randomFrom(letters.split(""))).join("");
  const digitCount = Math.floor(Math.random() * 4) + 1; // 1..4
  const digits = Array.from({ length: digitCount }, () => String(Math.floor(Math.random() * 10))).join("");

  // Format: CITY-TL DD..DD  (e.g. B-AB 123)
  return `${city}-${tailLetters} ${digits}`;
}

function normalizePlate(s: string) {
  return s.replace(/\s+/g, "").replace(/-/g, "").toUpperCase();
}

export default function Home() {
  const [seconds, setSeconds] = useState<number>(3);
  const [plate, setPlate] = useState<string>(() => generateGermanPlate());
  const [phase, setPhase] = useState<"idle" | "show" | "input" | "result">("idle");
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [answer, setAnswer] = useState<string>("");
  const [correct, setCorrect] = useState<boolean | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const start = () => {
    setPlate(generateGermanPlate());
    setAnswer("");
    setCorrect(null);
    setTimeLeft(seconds);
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

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const ok = normalizePlate(answer) === normalizePlate(plate);
    setCorrect(ok);
    setPhase("result");
  };

  const tryAgain = () => {
    setPlate(generateGermanPlate());
    setAnswer("");
    setCorrect(null);
    setPhase("idle");
  };

  const plateDisplay = useMemo(() => plate, [plate]);

  return (
    <main className="pt-16 p-4 container mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold mb-4">Nummernschild-Übung</h1>

      <div className="mb-4">
        <label className="block mb-2">Anzeigedauer (Sekunden)</label>
        <input
          type="number"
          min={1}
          value={seconds}
          onChange={(e) => setSeconds(Math.max(1, Number(e.target.value) || 1))}
          className="border p-2 rounded w-24"
        />
      </div>

      <div className="mb-6 p-6 rounded-lg border text-center">
        {phase === "idle" && (
          <>
            <p className="mb-4">Klicke Start, um ein Nummernschild für {seconds} Sekunden zu sehen.</p>
            <button className="btn" onClick={start}>
              Start
            </button>
          </>
        )}

        {phase === "show" && (
          <>
            <p className="mb-2 text-sm text-gray-600">Merke dir das Nummernschild:</p>
            <div className="text-6xl font-mono tracking-widest mb-4">{plateDisplay}</div>
            <p className="text-sm text-gray-600">Noch {timeLeft} s</p>
          </>
        )}

        {phase === "input" && (
          <form onSubmit={submit} className="space-y-4">
            <p className="mb-2 text-sm text-gray-600">Gib das Nummernschild jetzt ein:</p>
            <input
              ref={inputRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Z.B. B-AB 1234"
              className="border p-2 rounded w-full text-lg text-center font-mono"
            />
            <div className="flex gap-2 justify-center">
              <button className="btn" type="submit">
                Prüfen
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setPhase("show");
                  setTimeLeft(seconds);
                }}
              >
                Nochmals anzeigen
              </button>
            </div>
          </form>
        )}

        {phase === "result" && (
          <div>
            {correct ? (
              <p className="text-green-600 font-semibold">Richtig!</p>
            ) : (
              <>
                <p className="text-red-600 font-semibold">Leider falsch.</p>
                <p className="text-sm text-gray-700 mt-2">Richtig war: <span className="font-mono">{plateDisplay}</span></p>
              </>
            )}
            <div className="mt-4 flex gap-2 justify-center">
              <button className="btn" onClick={tryAgain}>
                Noch eine Runde
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  setPhase("idle");
                }}
              >
                Beenden
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-sm text-gray-600">Hinweis: Groß-/Kleinschreibung und Leerzeichen werden ignoriert.</p>
    </main>
  );
}
