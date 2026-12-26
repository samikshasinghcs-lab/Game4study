import React, { useRef, useState } from 'react';
import { Heart, Bone, Sparkles, Moon, Star, Smile, RotateCcw, EyeOff, PawPrint, X } from 'lucide-react';
import {
  useShiko,
  type ShikoAccessory,
  type ShikoActionType,
  type ShikoMood,
  type ShikoPose,
} from '../context/ShikoContext.tsx';

interface ShikoAvatarProps {
  mood?: ShikoMood;
  pose?: ShikoPose;
  accessory?: ShikoAccessory;
  size?: number;
  className?: string;
  dragging?: boolean;
  showShadow?: boolean;
}

/**
 * Hand-crafted animated SVG fluffy white Samoyed companion named Shiko.
 */
export function ShikoAvatar({
  mood = 'idle',
  pose = 'sit',
  accessory = 'none',
  size = 96,
  className = '',
  dragging = false,
  showShadow = false,
}: ShikoAvatarProps) {
  const isHappy = mood === 'happy' || mood === 'celebrate' || mood === 'play';
  const isNap = mood === 'nap';
  const isComfort = mood === 'comfort';
  const isCurious = mood === 'curious';
  const tailClass = isHappy || dragging ? 'animate-shiko-wag-fast' : isNap ? '' : 'animate-shiko-wag';
  const bodyAnim = dragging
    ? ''
    : isNap
    ? ''
    : isComfort
    ? 'animate-shiko-nuzzle'
    : 'animate-shiko-breathe';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Shiko the fluffy white Samoyed companion"
      role="img"
    >
      {/* Cozy soft ground shadow only when explicitly enabled */}
      {showShadow && (
        <ellipse cx="60" cy="106" rx={pose === 'lie' ? 42 : 34} ry="7" fill="#352275" fillOpacity="0.08" />
      )}

      {/* Nap pillow accessory */}
      {accessory === 'pillow' && (
        <g>
          <rect x="18" y="88" width="84" height="20" rx="10" fill="#DDD6FE" stroke="#C4B5FD" strokeWidth="2" />
          <path d="M28 98 H92" stroke="#EDE9FE" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" />
        </g>
      )}

      {/* Celebrate sparkles */}
      {(mood === 'celebrate' || mood === 'play') && (
        <g>
          <path
            d="M22 28 L25 20 L28 28 L36 31 L28 34 L25 42 L22 34 L14 31 Z"
            fill="#FBBF24"
            className="animate-sparkle-pop"
          />
          <path
            d="M95 22 L97.5 16 L100 22 L106 24.5 L100 27 L97.5 33 L95 27 L89 24.5 Z"
            fill="#F472B6"
            className="animate-sparkle-pop"
            style={{ animationDelay: '0.18s' }}
          />
          <circle cx="84" cy="18" r="3" fill="#38BDF8" className="animate-sparkle-pop" style={{ animationDelay: '0.3s' }} />
        </g>
      )}

      {/* Nap floating zZz */}
      {isNap && (
        <g className="animate-zzz-float">
          <text x="86" y="34" fill="#6D5BD0" fontSize="13" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            z
          </text>
          <text x="95" y="25" fill="#8B7EF8" fontSize="10" fontWeight="700" fontFamily="Plus Jakarta Sans, sans-serif">
            z
          </text>
        </g>
      )}

      <g className={bodyAnim}>
        {/* Fluffy curled Samoyed tail behind body */}
        <g className={tailClass} style={{ transformOrigin: '30px 76px' }}>
          <path
            d="M32 78 C16 74, 14 54, 28 48 C34 45, 42 52, 36 60 C32 65, 28 63, 30 58"
            fill="#FFFFFF"
            stroke="#D6D3E8"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="60" r="8" fill="#FFFFFF" />
          <circle cx="29" cy="52" r="7" fill="#FFFFFF" />
          <circle cx="22" cy="70" r="7" fill="#FFFFFF" />
        </g>

        {/* Body (seated vs lying down) */}
        {pose === 'lie' ? (
          <g>
            {/* Rounded cozy loaf body */}
            <ellipse cx="62" cy="84" rx="34" ry="20" fill="#FFFFFF" stroke="#D6D3E8" strokeWidth="2.2" />
            <ellipse cx="62" cy="87" rx="28" ry="13" fill="#FFFDFB" />
            {/* Front paws tucked */}
            <ellipse cx="76" cy="98" rx="9" ry="5.5" fill="#FFFFFF" stroke="#D6D3E8" strokeWidth="2" />
            <ellipse cx="52" cy="98" rx="9" ry="5.5" fill="#FFFFFF" stroke="#D6D3E8" strokeWidth="2" />
            <ellipse cx="76" cy="99" rx="3.5" ry="2" fill="#FBCFE8" />
            <ellipse cx="52" cy="99" rx="3.5" ry="2" fill="#FBCFE8" />
          </g>
        ) : (
          <g>
            {/* Fluffy chest & torso */}
            <path
              d="M36 96 C32 80, 36 62, 60 60 C84 62, 88 80, 84 96 C80 103, 40 103, 36 96 Z"
              fill="#FFFFFF"
              stroke="#D6D3E8"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Soft chest puff */}
            <path
              d="M46 72 C48 80, 52 86, 60 88 C68 86, 72 80, 74 72"
              fill="#F8F5FF"
              opacity="0.7"
            />
            {/* Cozy front paws */}
            <ellipse cx="47" cy="99" rx="8.5" ry="6" fill="#FFFFFF" stroke="#D6D3E8" strokeWidth="2" />
            <ellipse cx="73" cy="99" rx="8.5" ry="6" fill="#FFFFFF" stroke="#D6D3E8" strokeWidth="2" />
            <circle cx="47" cy="100" r="2.1" fill="#F9C5D5" opacity="0.8" />
            <circle cx="73" cy="100" r="2.1" fill="#F9C5D5" opacity="0.8" />
            {/* Tiny pastel collar */}
            <path
              d="M44 68 Q60 76 76 68"
              stroke="#93C5FD"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <circle cx="60" cy="74" r="4" fill="#FCD34D" stroke="#D97706" strokeWidth="1" />
          </g>
        )}

        {/* Head group (subtle curious tilt when curious/comfort) */}
        <g
          transform={
            isCurious
              ? 'rotate(-7 60 52)'
              : isComfort
              ? 'rotate(4 60 52)'
              : pose === 'lie'
              ? 'translate(8 14)'
              : ''
          }
        >
          {/* Left triangular fluffy ear */}
          <path
            d="M36 42 L31 18 C30 14, 35 12, 39 15 L50 28 Z"
            fill="#FFFFFF"
            stroke="#D6D3E8"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M37 36 L35 22 L46 30 Z" fill="#FBCFE8" />

          {/* Right triangular fluffy ear */}
          <path
            d="M84 42 L89 18 C90 14, 85 12, 81 15 L70 28 Z"
            fill="#FFFFFF"
            stroke="#D6D3E8"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M83 36 L85 22 L74 30 Z" fill="#FBCFE8" />

          {/* Fluffy cloud-cheeked Samoyed head */}
          <path
            d="M30 50 C25 36, 38 25, 60 25 C82 25, 95 36, 90 50 C96 58, 90 71, 76 73 C68 76, 52 76, 44 73 C30 71, 24 58, 30 50 Z"
            fill="#FFFFFF"
            stroke="#D6D3E8"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Top tuft */}
          <path d="M54 26 Q60 20 66 26" stroke="#D6D3E8" strokeWidth="1.8" strokeLinecap="round" fill="none" />

          {/* Rosy cheeks */}
          <ellipse cx="40" cy="59" rx="6.5" ry="4" fill="#FBCFE8" fillOpacity="0.65" />
          <ellipse cx="80" cy="59" rx="6.5" ry="4" fill="#FBCFE8" fillOpacity="0.65" />

          {/* Expressive eyes */}
          {isNap ? (
            <g stroke="#26234C" strokeWidth="2.4" strokeLinecap="round" fill="none">
              <path d="M43 50 Q48 54 53 50" />
              <path d="M67 50 Q72 54 77 50" />
            </g>
          ) : isHappy ? (
            <g stroke="#26234C" strokeWidth="2.6" strokeLinecap="round" fill="none">
              <path d="M43 51 Q48 44 53 51" />
              <path d="M67 51 Q72 44 77 51" />
            </g>
          ) : (
            <g className="animate-shiko-blink" style={{ transformOrigin: '60px 49px' }}>
              <circle cx="47" cy="49" r="4.4" fill="#26234C" />
              <circle cx="73" cy="49" r="4.4" fill="#26234C" />
              <circle cx="45.6" cy="47.5" r="1.5" fill="#FFFFFF" />
              <circle cx="71.6" cy="47.5" r="1.5" fill="#FFFFFF" />
            </g>
          )}

          {/* Little dark button nose */}
          <ellipse cx="60" cy="55.5" rx="4.2" ry="3.2" fill="#26234C" />
          <ellipse cx="58.8" cy="54.4" rx="1.2" ry="0.8" fill="#FFFFFF" fillOpacity="0.7" />

          {/* Iconic Samoyed smile */}
          {mood === 'celebrate' || mood === 'play' ? (
            <g>
              <path
                d="M51 60 Q60 67 69 60"
                stroke="#26234C"
                strokeWidth="2.2"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M56 63.5 C56 69, 64 69, 64 63.5 Z" fill="#FB7185" />
            </g>
          ) : isComfort ? (
            <path
              d="M52 61 Q56 64 60 60 Q64 64 68 61"
              stroke="#26234C"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <path
              d="M51 60 Q55.5 64.5 60 60 Q64.5 64.5 69 60"
              stroke="#26234C"
              strokeWidth="2.1"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Optional cozy treat biscuit */}
          {accessory === 'treat' && (
            <g transform="translate(65 62) rotate(-14)">
              <rect x="0" y="3" width="16" height="6" rx="3" fill="#FCD34D" stroke="#B45309" strokeWidth="1.5" />
              <circle cx="0" cy="3.5" r="2.8" fill="#FCD34D" stroke="#B45309" strokeWidth="1.2" />
              <circle cx="0" cy="8.5" r="2.8" fill="#FCD34D" stroke="#B45309" strokeWidth="1.2" />
              <circle cx="16" cy="3.5" r="2.8" fill="#FCD34D" stroke="#B45309" strokeWidth="1.2" />
              <circle cx="16" cy="8.5" r="2.8" fill="#FCD34D" stroke="#B45309" strokeWidth="1.2" />
            </g>
          )}
        </g>

        {/* Star plushie toy accessory */}
        {accessory === 'toy' && (
          <g transform="translate(79 80) rotate(12)">
            <path
              d="M12 0 L15.5 7.5 L24 8.5 L17.8 14 L19.4 22.5 L12 18.4 L4.6 22.5 L6.2 14 L0 8.5 L8.5 7.5 Z"
              fill="#FDE68A"
              stroke="#D97706"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="9.5" cy="11" r="1.2" fill="#78350F" />
            <circle cx="14.5" cy="11" r="1.2" fill="#78350F" />
          </g>
        )}
      </g>
    </svg>
  );
}

const ACTION_BUTTONS: Array<{
  action: ShikoActionType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  bg: string;
  text: string;
}> = [
  { action: 'pet', label: 'Pet', icon: Heart, bg: 'bg-[#FCE7F3] hover:bg-[#FBCFE8]', text: 'text-[#9D174D]' },
  { action: 'treat', label: 'Treat', icon: Bone, bg: 'bg-[#FEF3C7] hover:bg-[#FDE68A]', text: 'text-[#92400E]' },
  { action: 'play', label: 'Play', icon: Sparkles, bg: 'bg-[#E0F2FE] hover:bg-[#BAE6FD]', text: 'text-[#075985]' },
  { action: 'toy', label: 'Toy', icon: Star, bg: 'bg-[#EDE9FE] hover:bg-[#DDD6FE]', text: 'text-[#4C1D95]' },
  { action: 'nap', label: 'Nap', icon: Moon, bg: 'bg-[#E6FBF3] hover:bg-[#CCF5E5]', text: 'text-[#065F46]' },
  { action: 'cheer', label: 'Cheer me', icon: Smile, bg: 'bg-[#FFEDD5] hover:bg-[#FED7AA]', text: 'text-[#9A3412]' },
];

export function ShikoCompanion() {
  const {
    mood,
    pose,
    accessory,
    message,
    hidden,
    examMode,
    position,
    isCustomPosition,
    bounceKey,
    clearMessage,
    interact,
    setPosition,
    resetPosition,
    toggleHidden,
  } = useShiko();

  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  // Hide behind a small reachable paw button when user hides Shiko OR during active exam mode
  const isTucked = hidden || examMode;

  if (isTucked) {
    return (
      <button
        type="button"
        onClick={() => {
          toggleHidden(false);
          interact('pet');
        }}
        aria-label="Show Shiko companion"
        className="fixed bottom-[76px] right-4 z-40 flex items-center gap-1.5 rounded-full border border-[#DDD6FE] bg-white/95 px-3 py-2 text-xs font-semibold text-[#352275] shadow-md backdrop-blur transition hover:-translate-y-0.5 hover:bg-[#F5F3FF] sm:bottom-5 sm:right-5"
      >
        <PawPrint className="h-4 w-4 text-[#7C5CE6]" />
        <span>Shiko</span>
      </button>
    );
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only drag with primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true;
      setDragging(true);
      setMenuOpen(false);
    }
    if (d.moved) {
      setPosition({ x: d.originX + dx, y: d.originY + dy });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasTap = !d.moved;
    d.active = false;
    setDragging(false);

    if (wasTap) {
      setMenuOpen((prev) => !prev);
      interact('pet');
    }
  };

  const onRightHalf = !isCustomPosition
    ? true
    : typeof window !== 'undefined'
      ? position.x > window.innerWidth * 0.45
      : true;
  const onTopHalf = !isCustomPosition
    ? false
    : typeof window !== 'undefined'
      ? position.y < window.innerHeight * 0.4
      : false;

  return (
    <div
      style={
        isCustomPosition
          ? {
              left: `${position.x}px`,
              top: `${position.y}px`,
            }
          : undefined
      }
      className={`fixed z-40 select-none ${
        isCustomPosition ? '' : 'bottom-[76px] right-3 sm:bottom-5 sm:right-5'
      }`}
      data-testid="shiko-companion"
    >
      {/* Friendly speech bubble */}
      {message && !dragging && (
        <div
          className={`absolute w-[220px] rounded-2xl border border-[#EDE4D8] bg-white px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#26234C] shadow-lg transition-all ${
            onRightHalf ? 'right-0' : 'left-0'
          } ${onTopHalf ? 'top-[104%]' : 'bottom-[104%]'}`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start justify-between gap-2">
            <span>{message}</span>
            <button
              type="button"
              onClick={clearMessage}
              aria-label="Dismiss Shiko message"
              className="shrink-0 rounded-full p-0.5 text-[#6C6E8A] hover:bg-[#F5F3FF] hover:text-[#26234C]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Interaction popover when tapped */}
      {menuOpen && !dragging && (
        <div
          className={`absolute w-[238px] rounded-2xl border border-[#EDE4D8] bg-white/98 p-3 shadow-xl backdrop-blur ${
            onRightHalf ? 'right-0' : 'left-0'
          } ${onTopHalf ? (message ? 'top-[172px]' : 'top-[102%]') : message ? 'bottom-[172px]' : 'bottom-[102%]'}`}
          role="dialog"
          aria-label="Interact with Shiko"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[#26234C]">Shiko · Your study buddy</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close Shiko menu"
              className="rounded-full p-1 text-[#6C6E8A] hover:bg-[#F5F3FF]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {ACTION_BUTTONS.map(({ action, label, icon: Icon, bg, text }) => (
              <button
                key={action}
                type="button"
                onClick={() => {
                  interact(action);
                  setMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-semibold transition ${bg} ${text}`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-[#F0E8DE] pt-2 text-[11px]">
            <button
              type="button"
              onClick={() => {
                resetPosition();
                setMenuOpen(false);
              }}
              className="flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-[#4B4E6D] hover:bg-[#FFF3E6] hover:text-[#26234C]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset spot
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                toggleHidden(true);
              }}
              className="flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-[#4B4E6D] hover:bg-[#F5F3FF] hover:text-[#26234C]"
            >
              <EyeOff className="h-3 w-3" />
              Hide
            </button>
          </div>
        </div>
      )}

      {/* Draggable Samoyed body */}
      <div
        key={bounceKey}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="button"
        tabIndex={0}
        aria-label="Shiko companion — tap to interact or drag to move"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setMenuOpen((prev) => !prev);
            interact('pet');
          }
        }}
        className={`flex h-[74px] w-[74px] cursor-grab touch-none items-center justify-center bg-transparent transition-transform active:cursor-grabbing sm:h-[98px] sm:w-[98px] ${
          dragging ? 'scale-110 -rotate-3' : 'hover:scale-105'
        } ${mood === 'celebrate' || mood === 'happy' || mood === 'play' ? 'animate-shiko-bounce' : ''}`}
        title="Tap Shiko or drag anywhere!"
      >
        <ShikoAvatar
          mood={mood}
          pose={pose}
          accessory={accessory}
          size={92}
          dragging={dragging}
          className="pointer-events-none h-[72px] w-[72px] sm:h-[96px] sm:w-[96px]"
        />
      </div>
    </div>
  );
}
