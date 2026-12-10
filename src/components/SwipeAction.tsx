import { useRef, useState } from "react";
import { ChevronsRight } from "lucide-react";

/**
 * Control "swipe to confirm": el usuario arrastra el tirador de izquierda a
 * derecha para confirmar una acción (iniciar / terminar viaje).
 * Funciona con mouse y touch.
 */
export function SwipeAction({
  label,
  color = "tec",
  onConfirm,
  disabled = false,
}: {
  label: string;
  color?: "tec" | "green";
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [done, setDone] = useState(false);
  const dragging = useRef(false);
  const knob = 56;

  const bg = color === "green" ? "bg-emerald-600" : "bg-tec";
  const bgSoft = color === "green" ? "bg-emerald-100" : "bg-tec/10";
  const txt = color === "green" ? "text-emerald-700" : "text-tec";

  const maxX = () => (trackRef.current?.clientWidth ?? 300) - knob - 8;

  const move = (clientX: number) => {
    if (!dragging.current || !trackRef.current || disabled) return;
    const rect = trackRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(clientX - rect.left - knob / 2, maxX()));
    setX(nx);
  };

  const end = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (x >= maxX() - 6) {
      setX(maxX());
      setDone(true);
      onConfirm();
    } else {
      setX(0);
    }
  };

  return (
    <div
      ref={trackRef}
      className={`relative h-14 w-full select-none overflow-hidden rounded-2xl ${bgSoft} ${disabled ? "opacity-50" : ""}`}
      onMouseMove={(e) => move(e.clientX)}
      onMouseUp={end}
      onMouseLeave={end}
      onTouchMove={(e) => move(e.touches[0].clientX)}
      onTouchEnd={end}
    >
      <div className={`pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-bold ${txt}`}>
        {done ? "✓" : label}
      </div>
      <button
        type="button"
        disabled={disabled}
        onMouseDown={() => { if (!disabled) dragging.current = true; }}
        onTouchStart={() => { if (!disabled) dragging.current = true; }}
        className={`absolute top-1 flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-md ${bg}`}
        style={{ left: 4 + x, touchAction: "none" }}
        aria-label={label}
      >
        <ChevronsRight size={22} />
      </button>
    </div>
  );
}
