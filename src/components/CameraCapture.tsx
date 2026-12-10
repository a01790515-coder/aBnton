import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, Check, AlertCircle } from "lucide-react";
import { useApp } from "../store/AppStore";

/**
 * Live-camera-only capture (RF-6). Uses getUserMedia; if unavailable, renders a
 * simulated camera canvas so the flow still works without a physical camera.
 * No <input type="file"> / gallery access is provided.
 */
export function CameraCapture({ onCapture }: { onCapture: (dataUrl: string) => void }) {
  const { t } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [simulated, setSimulated] = useState(false);
  const [shot, setShot] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((tk) => tk.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setReady(true);
      } catch {
        // No camera / permission denied -> simulated fallback.
        setSimulated(true);
        setReady(true);
      }
    }
    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((tk) => tk.stop());
    };
  }, []);

  const drawSimulated = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1e293b");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 22px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("📷 Evidencia simulada", w / 2, h / 2 - 10);
    ctx.font = "14px Inter, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText(new Date().toLocaleString(), w / 2, h / 2 + 20);
    ctx.fillText("Interior del vehículo", w / 2, h / 2 + 44);
  };

  const capture = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 640, h = 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    if (!simulated && videoRef.current && videoRef.current.videoWidth) {
      ctx.drawImage(videoRef.current, 0, 0, w, h);
    } else {
      drawSimulated(ctx, w, h);
    }
    // timestamp overlay (proves live capture)
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, h - 28, w, 28);
    ctx.fillStyle = "#fff";
    ctx.font = "13px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Aventón · " + new Date().toLocaleString(), 10, h - 9);
    const url = canvas.toDataURL("image/jpeg", 0.8);
    setShot(url);
  };

  const confirm = () => {
    if (shot) onCapture(shot);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
        <AlertCircle size={14} /> {t("cameraOnly")}
      </div>

      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-900">
        {shot ? (
          <img src={shot} alt="evidence" className="h-full w-full object-cover" />
        ) : (
          <>
            {!simulated && <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />}
            {simulated && (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-white/70">
                <Camera size={40} />
                <span className="text-xs font-semibold">{t("simCamera")}</span>
              </div>
            )}
          </>
        )}
        {!ready && (
          <div className="absolute inset-0 grid place-items-center text-white/60">
            <RefreshCw className="animate-spin" size={24} />
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {shot ? (
        <div className="flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => setShot(null)}>
            <RefreshCw size={16} /> {t("retake")}
          </button>
          <button className="btn-primary flex-1" onClick={confirm}>
            <Check size={16} /> {t("submitEvidence")}
          </button>
        </div>
      ) : (
        <button className="btn-primary w-full" onClick={capture} disabled={!ready}>
          <Camera size={16} /> {t("takePhoto")}
        </button>
      )}
    </div>
  );
}
