import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type ShikoMood = 'idle' | 'happy' | 'curious' | 'comfort' | 'celebrate' | 'nap' | 'play';
export type ShikoPose = 'sit' | 'lie';
export type ShikoAccessory = 'none' | 'treat' | 'toy' | 'pillow';

export interface ShikoPosition {
  x: number;
  y: number;
}

const STORAGE_KEY = 'sat_quest_shiko_v1';

interface StoredShikoPrefs {
  position: ShikoPosition | null;
  hidden: boolean;
}

function getDefaultPosition(): ShikoPosition {
  if (typeof window === 'undefined') return { x: 24, y: 24 };
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isMobile = w < 640;
  const size = isMobile ? 74 : 98;
  const rightPad = isMobile ? 12 : 20;
  const bottomPad = isMobile ? 76 : 20;
  return {
    x: Math.max(8, w - size - rightPad),
    y: Math.max(68, h - size - bottomPad),
  };
}

export function clampShikoPosition(pos: ShikoPosition): ShikoPosition {
  if (typeof window === 'undefined') return pos;
  if (window.innerWidth < 120 || window.innerHeight < 120) return pos;
  const isMobile = window.innerWidth < 640;
  const size = isMobile ? 74 : 98;
  const maxX = Math.max(8, window.innerWidth - size - 8);
  const bottomPad = isMobile ? 76 : 12;
  const maxY = Math.max(68, window.innerHeight - size - bottomPad);
  return {
    x: Math.round(Math.max(8, Math.min(maxX, pos.x))),
    y: Math.round(Math.max(68, Math.min(maxY, pos.y))),
  };
}

function loadPrefs(): StoredShikoPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { position: null, hidden: false };
    const parsed = JSON.parse(raw) as Partial<StoredShikoPrefs>;
    const validPos =
      parsed.position &&
      typeof parsed.position.x === 'number' &&
      typeof parsed.position.y === 'number'
        ? clampShikoPosition(parsed.position)
        : null;
    return { position: validPos, hidden: Boolean(parsed.hidden) };
  } catch {
    return { position: null, hidden: false };
  }
}

const HAPPY_LINES = [
  'Boop! Ready for a tiny step together?',
  'Tail wag activated! You got this!',
  'Shiko believes in slow, steady understanding.',
  'Fluffy high-five! Every clue counts.',
];

const COMFORT_LINES = [
  'Hey, that slip is just a clue — not a grade.',
  'Shiko is right here. Let’s read that trap gently together!',
  'Every wrong answer teaches us a Signal to spot next time.',
  'Deep breath. No rush — even top scorers miss tricky ones while learning.',
];

const CELEBRATE_LINES = [
  'Yay! Stars and sparkles for that reasoning!',
  'Woohoo! You spotted the Signal cleanly!',
  'Shiko did a happy cloud-jump! Awesome work.',
  'Your understanding just leveled up — paws up!',
];

const CHEER_LINES = [
  'One problem at a time. Shiko is right beside you.',
  'Take a sip of water and roll your shoulders!',
  'Progress isn’t a race — resting helps your brain connect ideas.',
  'You don’t have to be perfect today, just curious.',
];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export type ShikoActionType = 'pet' | 'treat' | 'play' | 'nap' | 'toy' | 'cheer';

interface ShikoContextValue {
  mood: ShikoMood;
  pose: ShikoPose;
  accessory: ShikoAccessory;
  message: string | null;
  hidden: boolean;
  examMode: boolean;
  position: ShikoPosition;
  isCustomPosition: boolean;
  bounceKey: number;
  speak: (msg: string, durationMs?: number) => void;
  clearMessage: () => void;
  celebrate: (msg?: string) => void;
  comfort: (msg?: string) => void;
  curious: (msg?: string) => void;
  excited: (msg?: string) => void;
  interact: (action: ShikoActionType) => void;
  setPosition: (pos: ShikoPosition) => void;
  resetPosition: () => void;
  toggleHidden: (next?: boolean) => void;
  setExamMode: (enabled: boolean) => void;
}

const ShikoContext = createContext<ShikoContextValue | null>(null);

export function ShikoProvider({ children }: { children: React.ReactNode }) {
  const [mood, setMood] = useState<ShikoMood>('idle');
  const [pose, setPose] = useState<ShikoPose>('sit');
  const [accessory, setAccessory] = useState<ShikoAccessory>('none');
  const [message, setMessage] = useState<string | null>(null);
  const [hidden, setHidden] = useState<boolean>(() => loadPrefs().hidden);
  const [examMode, setExamMode] = useState(false);
  const [isCustomPosition, setIsCustomPosition] = useState<boolean>(() => Boolean(loadPrefs().position));
  const [position, setPositionState] = useState<ShikoPosition>(() => {
    const saved = loadPrefs().position;
    return saved ? clampShikoPosition(saved) : getDefaultPosition();
  });
  const isCustomRef = useRef(isCustomPosition);
  useEffect(() => {
    isCustomRef.current = isCustomPosition;
  }, [isCustomPosition]);
  const [bounceKey, setBounceKey] = useState(0);

  const moodTimer = useRef<number | null>(null);
  const msgTimer = useRef<number | null>(null);

  const scheduleMoodReset = useCallback((delayMs: number) => {
    if (moodTimer.current) window.clearTimeout(moodTimer.current);
    moodTimer.current = window.setTimeout(() => {
      setMood('idle');
      setAccessory('none');
    }, delayMs);
  }, []);

  const speak = useCallback((msg: string, durationMs = 4500) => {
    setMessage(msg);
    if (msgTimer.current) window.clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => {
      setMessage(null);
    }, durationMs);
  }, []);

  const clearMessage = useCallback(() => {
    if (msgTimer.current) window.clearTimeout(msgTimer.current);
    setMessage(null);
  }, []);

  const persistPrefs = useCallback((nextPos: ShikoPosition | null, nextHidden: boolean) => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ position: nextPos, hidden: nextHidden })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const setPosition = useCallback(
    (pos: ShikoPosition) => {
      const clamped = clampShikoPosition(pos);
      setIsCustomPosition(true);
      isCustomRef.current = true;
      setPositionState(clamped);
      persistPrefs(clamped, hidden);
    },
    [hidden, persistPrefs]
  );

  const resetPosition = useCallback(() => {
    const def = clampShikoPosition(getDefaultPosition());
    setIsCustomPosition(false);
    isCustomRef.current = false;
    setPositionState(def);
    setHidden(false);
    persistPrefs(null, false);
    setMood('happy');
    setPose('sit');
    setBounceKey((k) => k + 1);
    speak('Back in my favorite cozy corner!');
    scheduleMoodReset(2800);
  }, [persistPrefs, scheduleMoodReset, speak]);

  const toggleHidden = useCallback(
    (next?: boolean) => {
      setHidden((prev) => {
        const value = typeof next === 'boolean' ? next : !prev;
        persistPrefs(isCustomRef.current ? position : null, value);
        return value;
      });
    },
    [persistPrefs, position]
  );

  const celebrate = useCallback(
    (msg?: string) => {
      setPose('sit');
      setMood('celebrate');
      setAccessory('none');
      setBounceKey((k) => k + 1);
      speak(msg ?? pick(CELEBRATE_LINES), 5200);
      scheduleMoodReset(3800);
    },
    [scheduleMoodReset, speak]
  );

  const comfort = useCallback(
    (msg?: string) => {
      setPose('sit');
      setMood('comfort');
      setAccessory('none');
      speak(msg ?? pick(COMFORT_LINES), 5600);
      scheduleMoodReset(4400);
    },
    [scheduleMoodReset, speak]
  );

  const curious = useCallback(
    (msg?: string) => {
      setPose('sit');
      setMood('curious');
      if (msg) speak(msg, 3800);
      scheduleMoodReset(3500);
    },
    [scheduleMoodReset, speak]
  );

  const excited = useCallback(
    (msg?: string) => {
      setPose('sit');
      setMood('happy');
      setBounceKey((k) => k + 1);
      if (msg) speak(msg, 4200);
      scheduleMoodReset(3200);
    },
    [scheduleMoodReset, speak]
  );

  const interact = useCallback(
    (action: ShikoActionType) => {
      switch (action) {
        case 'pet':
          setPose('sit');
          setMood('happy');
          setAccessory('none');
          setBounceKey((k) => k + 1);
          speak(pick(HAPPY_LINES), 4000);
          scheduleMoodReset(3200);
          break;
        case 'treat':
          setPose('sit');
          setMood('celebrate');
          setAccessory('treat');
          setBounceKey((k) => k + 1);
          speak('Crunch crunch! Thank you for the biscuit!', 4200);
          scheduleMoodReset(4200);
          break;
        case 'play':
          setPose('sit');
          setMood('play');
          setAccessory('toy');
          setBounceKey((k) => k + 1);
          speak('Zoomies! Ready for a fun brain puzzle?', 4400);
          scheduleMoodReset(4400);
          break;
        case 'toy':
          setPose('sit');
          setMood('happy');
          setAccessory('toy');
          setBounceKey((k) => k + 1);
          speak('Squeak! My star plushie brings good luck.', 4200);
          scheduleMoodReset(5500);
          break;
        case 'nap':
          setPose((prev) => (prev === 'lie' && mood === 'nap' ? 'sit' : 'lie'));
          if (mood === 'nap') {
            setMood('idle');
            setAccessory('none');
            speak('Stretching awake! Ready when you are.', 3600);
          } else {
            setMood('nap');
            setAccessory('pillow');
            speak('Shiko is curling up quietly beside you. zZz...', 4200);
          }
          break;
        case 'cheer':
          setPose('sit');
          setMood('comfort');
          setAccessory('none');
          setBounceKey((k) => k + 1);
          speak(pick(CHEER_LINES), 5200);
          scheduleMoodReset(4000);
          break;
      }
    },
    [mood, scheduleMoodReset, speak]
  );

  // Clamp position smoothly on viewport resize (including mobile rotation)
  useEffect(() => {
    const onResize = () => {
      setPositionState((prev) =>
        isCustomRef.current ? clampShikoPosition(prev) : getDefaultPosition()
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      if (moodTimer.current) window.clearTimeout(moodTimer.current);
      if (msgTimer.current) window.clearTimeout(msgTimer.current);
    };
  }, []);

  return (
    <ShikoContext.Provider
      value={{
        mood,
        pose,
        accessory,
        message,
        hidden,
        examMode,
        position,
        isCustomPosition,
        bounceKey,
        speak,
        clearMessage,
        celebrate,
        comfort,
        curious,
        excited,
        interact,
        setPosition,
        resetPosition,
        toggleHidden,
        setExamMode,
      }}
    >
      {children}
    </ShikoContext.Provider>
  );
}

export function useShiko() {
  const ctx = useContext(ShikoContext);
  if (!ctx) {
    throw new Error('useShiko must be used inside ShikoProvider');
  }
  return ctx;
}
