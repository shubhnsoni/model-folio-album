import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

/*
README — PanoramaGallery
------------------------

A visually accurate, performant 3D panorama tunnel made with CSS 3D transforms and requestAnimationFrame.
No Three.js or external 3D libraries are used. Tailwind CSS friendly, but also works without it.

How to use
1) Import and render inside any page:
   import PanoramaGallery from "@/components/PanoramaGallery";
   ...
   <PanoramaGallery />

2) Replace images
   - Swap the IMAGES array below with your assets. Each entry: { id, src, title, desc, href?, download? }
   - You can import local assets at the top and reference them in the IMAGES array.

3) Tune parameters
   - PANEL_COUNT: number of floating panels (default 36)
   - SPEED: base forward speed (default 0.015). Try 0.01–0.03
   - PANEL_DEPTH: how far back panels spawn (default 12000)
   - CAMERA_Z: virtual camera Z (default 0)
   - SIZE_RANGES: min/max panel sizes

4) Logo
   - Update CENTER_LOGO_TEXT below or replace with a logo SVG. The element is centered and styled to match the cinematic look.

5) Convert to plain JS
   - Rename file to PanoramaGallery.jsx
   - Remove type annotations (interfaces, type parameters)
   - Ensure your tooling supports JSX without TS

Accessibility & Motion
- Respects prefers-reduced-motion. If reduce is set, the animation is slowed significantly.
- Modal has keyboard support: ESC closes; Left/Right arrows navigate images; focus is trapped within the modal while open.
- Images include alt text; fallback SVG is used on error so no broken icons are shown.
*/

// Example IMAGES array (sample placeholders). Replace with your own.
import photo1 from "@/assets/realestate1.jpg";
import photo2 from "@/assets/realestate2.jpg";
import photo3 from "@/assets/realestate3.jpg";
import photo4 from "@/assets/realestate4.jpg";
import photo5 from "@/assets/realestate5.jpg";
import photo6 from "@/assets/realestate6.jpg";
import shoot1 from "@/assets/photoshoot1.jpg";
import shoot2 from "@/assets/photoshoot2.jpg";

type ImageItem = {
  id: string;
  src: string;
  title: string;
  desc: string;
  href?: string;
  download?: string;
};

const IMAGES: ImageItem[] = [
  { id: "re-1", src: photo1, title: "Luxury Villa", desc: "Evening exterior with warm lighting.", href: "#", download: photo1 },
  { id: "re-2", src: photo2, title: "Modern Interior", desc: "Open plan living room and kitchen.", href: "#", download: photo2 },
  { id: "re-3", src: photo3, title: "Tower View", desc: "High-rise property with skyline view.", href: "#", download: photo3 },
  { id: "re-4", src: photo4, title: "Kitchen Details", desc: "Marble island and pendant lighting.", href: "#", download: photo4 },
  { id: "re-5", src: photo5, title: "Master Bedroom", desc: "Soft textiles and recessed lights.", href: "#", download: photo5 },
  { id: "re-6", src: photo6, title: "Poolside", desc: "Infinity pool at golden hour.", href: "#", download: photo6 },
  { id: "shoot-1", src: shoot1, title: "Photoshoot A", desc: "Architectural set design.", href: "#", download: shoot1 },
  { id: "shoot-2", src: shoot2, title: "Photoshoot B", desc: "Clean modern palette.", href: "#", download: shoot2 },
];

// Configurable constants (tweak to taste)
const PANEL_COUNT = 36;
const SPEED = 0.015; // base units per ms
const PANEL_DEPTH = 12000; // spawn range depth
const CAMERA_Z = 0;
const RECYCLE_MARGIN_Z = 900; // when a panel passes camera by this margin, recycle

const SIZE_RANGES = {
  widthMin: 360,
  widthMax: 820,
  heightMin: 200,
  heightMax: 460,
};

type PanelShell = "ceiling" | "wall" | "floor";

type PanelState = {
  id: number;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  rotationYDeg: number;
  shell: PanelShell;
  imageIndex: number;
};

type PanelRuntime = PanelState & {
  element: HTMLDivElement | null;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function biasedRandomTowardsMax(): number {
  // Bias towards larger values: square of uniform for a back-loaded distribution
  const r = Math.random();
  return Math.sqrt(r);
}

function pickShell(): PanelShell {
  const r = Math.random();
  if (r < 1 / 3) return "ceiling";
  if (r < 2 / 3) return "floor";
  return "wall";
}

function randomInRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createFallbackDataURI(width = 24, height = 24, stroke = "#999"): string {
  const svg = `<?xml version='1.0' encoding='UTF-8'?>\n<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 24 24' fill='none' stroke='${stroke}' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><rect x='3' y='7' width='18' height='14' rx='2' ry='2'/><path d='M16 7l-1.5-2h-5L8 7'/><circle cx='12' cy='14' r='3'/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function PanoramaGallery(): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelsRef = useRef<PanelRuntime[]>([]);
  const pausedRef = useRef<boolean>(false);
  const lastTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const prefersReducedMotionRef = useRef<boolean>(false);

  const [focusedPanelId, setFocusedPanelId] = useState<number | null>(null);
  const [hoverPaused, setHoverPaused] = useState<boolean>(false);
  const [loadedCount, setLoadedCount] = useState<number>(0);
  const [failedIds, setFailedIds] = useState<Set<string>>(new Set());

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalIndex, setModalIndex] = useState<number>(0);
  const [modalPanelSize, setModalPanelSize] = useState<{ w: number; h: number } | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const lastActiveElementRef = useRef<HTMLElement | null>(null);

  const totalImages = IMAGES.length;

  // Preload images
  useEffect(() => {
    let isCancelled = false;
    let completed = 0;
    IMAGES.forEach((item) => {
      const img = new Image();
      img.onload = () => {
        if (isCancelled) return;
        completed += 1;
        setLoadedCount(completed);
      };
      img.onerror = () => {
        if (isCancelled) return;
        completed += 1;
        setFailedIds((prev) => new Set(prev).add(item.id));
        setLoadedCount(completed);
      };
      img.src = item.src;
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  // prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      prefersReducedMotionRef.current = media.matches;
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const recyclePanel = useCallback((panel: PanelRuntime, forceZ?: number) => {
    // Position panels in three shells: ceiling (y negative), wall (y around 0), floor (y positive)
    const shell: PanelShell = pickShell();

    const width = lerp(SIZE_RANGES.widthMin, SIZE_RANGES.widthMax, biasedRandomTowardsMax());
    const height = lerp(SIZE_RANGES.heightMin, SIZE_RANGES.heightMax, biasedRandomTowardsMax());

    let y = 0;
    let x = 0;
    if (shell === "ceiling") {
      y = randomInRange(-420, -180);
      x = randomInRange(-900, 900);
    } else if (shell === "floor") {
      y = randomInRange(180, 420);
      x = randomInRange(-900, 900);
    } else {
      y = randomInRange(-120, 120);
      x = randomInRange(-1200, 1200);
    }

    const z =
      typeof forceZ === "number"
        ? forceZ
        : randomInRange(-PANEL_DEPTH, -2000); // closer than spawn min so the tunnel feels filled

    const rotationYDeg = randomInRange(-6, 6);
    const imageIndex = Math.floor(Math.random() * IMAGES.length);

    panel.x = x;
    panel.y = y;
    panel.z = z;
    panel.width = width;
    panel.height = height;
    panel.rotationYDeg = rotationYDeg;
    panel.shell = shell;
    panel.imageIndex = imageIndex;
  }, []);

  // Initialize panels once
  useEffect(() => {
    const list: PanelRuntime[] = [];
    for (let i = 0; i < PANEL_COUNT; i += 1) {
      const runtime: PanelRuntime = {
        id: i,
        x: 0,
        y: 0,
        z: 0,
        width: 0,
        height: 0,
        rotationYDeg: 0,
        shell: "wall",
        imageIndex: 0,
        element: null,
      };
      // Stagger spawn deeper back so the tunnel is full from the start
      const stagedZ = -PANEL_DEPTH + (i / PANEL_COUNT) * (PANEL_DEPTH - 2000);
      recyclePanel(runtime, stagedZ);
      list.push(runtime);
    }
    panelsRef.current = list;
  }, [recyclePanel]);

  const setPaused = useCallback((value: boolean) => {
    pausedRef.current = value;
  }, []);

  // Animation loop - imperative DOM updates for performance
  useEffect(() => {
    const step = (time: number) => {
      const last = lastTimeRef.current || time;
      const deltaMs = time - last;
      lastTimeRef.current = time;

      const slowFactor = prefersReducedMotionRef.current ? 0.15 : 1;
      const effectivePaused = pausedRef.current || isModalOpen || hoverPaused || slowFactor === 0;
      const perMsSpeed = SPEED * slowFactor;

      for (const panel of panelsRef.current) {
        const element = panel.element;
        if (!element) continue;

        if (!effectivePaused) {
          panel.z += perMsSpeed * deltaMs * 100; // scale speed to feel cinematic
          // Small rotation drift
          panel.rotationYDeg += Math.sin((time * 0.00025 + panel.id) % (Math.PI * 2)) * 0.02;
          panel.rotationYDeg = clamp(panel.rotationYDeg, -8, 8);
        }

        // Recycle when past camera
        if (panel.z > CAMERA_Z + RECYCLE_MARGIN_Z) {
          recyclePanel(panel, -PANEL_DEPTH + Math.random() * -1000);
        }

        // Depth-based styling
        const depthNorm = clamp(1 - (panel.z - (-PANEL_DEPTH)) / (RECYCLE_MARGIN_Z - (-PANEL_DEPTH)), 0, 1);
        const opacity = lerp(0.35, 1, Math.pow(depthNorm, 1.5));
        const saturate = lerp(0.8, 1.25, Math.pow(depthNorm, 1.2));
        const contrast = lerp(0.9, 1.1, Math.pow(depthNorm, 1.1));
        const shadow = lerp(8, 28, Math.pow(depthNorm, 2));

        element.style.transform = `translate(-50%,-50%) translate3d(${panel.x}px, ${panel.y}px, ${panel.z}px) rotateY(${panel.rotationYDeg}deg)`;
        element.style.width = `${panel.width}px`;
        element.style.height = `${panel.height}px`;
        element.style.opacity = `${opacity}`;
        element.style.filter = `saturate(${saturate}) contrast(${contrast})`;
        element.style.boxShadow = `0 10px ${Math.round(shadow)}px -6px rgba(0,0,0,0.6)`;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [hoverPaused, isModalOpen, recyclePanel]);

  const onPanelPointerEnter = useCallback((panelId: number) => {
    setHoverPaused(true);
    setFocusedPanelId(panelId);
    setPaused(true);
  }, [setPaused]);

  const onPanelPointerLeave = useCallback(() => {
    setHoverPaused(false);
    setFocusedPanelId(null);
    setPaused(false);
  }, [setPaused]);

  const onPanelPointerDown = useCallback((panelId: number) => {
    setHoverPaused(true);
    setFocusedPanelId(panelId);
    setPaused(true);
  }, [setPaused]);

  const onPanelPointerUp = useCallback(() => {
    setHoverPaused(false);
    setFocusedPanelId(null);
    if (!isModalOpen) setPaused(false);
  }, [isModalOpen, setPaused]);

  const openModalForPanel = useCallback((panelId: number) => {
    const panel = panelsRef.current.find((p) => p.id === panelId);
    if (!panel) return;
    setModalIndex(panel.imageIndex);
    setModalPanelSize({ w: panel.width, h: panel.height });
    setIsModalOpen(true);
  }, []);

  // Modal focus trap & keyboard handlers
  useEffect(() => {
    if (isModalOpen) {
      setPaused(true);
      lastActiveElementRef.current = (document.activeElement as HTMLElement) || null;
      const modalEl = modalRef.current;
      if (modalEl) {
        // Focus first focusable
        const focusables = modalEl.querySelectorAll<HTMLElement>(
          'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        focusables[0]?.focus();
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (!modalRef.current) return;
        if (e.key === "Escape") {
          e.preventDefault();
          setIsModalOpen(false);
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setModalIndex((i) => (i + 1) % totalImages);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setModalIndex((i) => (i - 1 + totalImages) % totalImages);
        }

        // Focus trap
        if (e.key === "Tab") {
          const focusable = modalRef.current.querySelectorAll<HTMLElement>(
            'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])'
          );
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first) {
              e.preventDefault();
              last?.focus();
            }
          } else {
            if (document.activeElement === last) {
              e.preventDefault();
              first?.focus();
            }
          }
        }
      };

      document.addEventListener("keydown", onKeyDown);
      return () => document.removeEventListener("keydown", onKeyDown);
    } else {
      // Restore focus
      setPaused(false);
      lastActiveElementRef.current?.focus?.();
    }
  }, [isModalOpen, totalImages, setPaused]);

  // Modal swipe navigation
  useEffect(() => {
    if (!isModalOpen) return;
    const el = modalRef.current;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let isMoving = false;

    const onTouchStart = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      startX = t.clientX;
      startY = t.clientY;
      isMoving = true;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!isMoving) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      isMoving = false;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
        if (dx < 0) setModalIndex((i) => (i + 1) % totalImages);
        else setModalIndex((i) => (i - 1 + totalImages) % totalImages);
      }
    };
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [isModalOpen, totalImages]);

  const handleBackdropClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      setIsModalOpen(false);
    }
  }, []);

  const CENTER_LOGO_TEXT = "PANORAMA";

  const backgroundStyle = useMemo<React.CSSProperties>(() => ({
    // Dark background with subtle grid and film noise texture
    backgroundColor: "#0b0b0b",
    backgroundImage:
      `radial-gradient(ellipse at center, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0) 60%),` +
      `repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 80px),` +
      `repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 80px)`
  }), []);

  return (
    <div className="relative w-full h-[80vh] md:h-screen overflow-hidden" style={backgroundStyle}>
      {/* Cinematic center logo */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center text-white/10 select-none"
        style={{ textShadow: "0 10px 30px rgba(0,0,0,0.6)" }}
      >
        <div
          className="font-black tracking-[0.35em] text-5xl md:text-7xl"
          style={{ transform: "scaleX(1.36) rotate(-2deg)" }}
        >
          {CENTER_LOGO_TEXT}
        </div>
      </div>

      {/* HUD: preload progress */}
      <div className="absolute left-3 top-3 z-20 text-xs text-white/70 bg-black/40 px-2 py-1 rounded">
        {loadedCount}/{totalImages} loaded
      </div>

      {/* 3D scene container with perspective */}
      <div
        ref={containerRef}
        className="absolute inset-0 will-change-transform"
        style={{ perspective: "1200px", transformStyle: "preserve-3d" }}
      >
        {panelsRef.current.map((panel) => {
          const img = IMAGES[panel.imageIndex % IMAGES.length];
          const isFocused = focusedPanelId === panel.id;
          const onImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
            const id = img.id;
            setFailedIds((prev) => new Set(prev).add(id));
            (e.currentTarget as HTMLImageElement).src = createFallbackDataURI(64, 64, "#888");
          };
          return (
            <div
              key={panel.id}
              ref={(el) => {
                const runtime = panelsRef.current.find((p) => p.id === panel.id);
                if (runtime) runtime.element = el;
              }}
              onPointerEnter={() => onPanelPointerEnter(panel.id)}
              onPointerLeave={onPanelPointerLeave}
              onPointerDown={() => onPanelPointerDown(panel.id)}
              onPointerUp={onPanelPointerUp}
              onClick={() => openModalForPanel(panel.id)}
              className={`absolute left-1/2 top-1/2 rounded-md overflow-hidden cursor-pointer transition-transform duration-200 ease-out ${
                isFocused ? "scale-[1.15] ring-2 ring-white/20" : "scale-100"
              }`}
              style={{
                transform: "translate(-50%,-50%) translate3d(0,0,-2000px)",
                transformStyle: "preserve-3d",
                willChange: "transform, opacity, filter",
                backgroundColor: "#111",
              }}
            >
              <img
                src={img.src}
                alt={img.title}
                loading="lazy"
                className={`w-full h-full object-cover pointer-events-none select-none ${
                  isFocused ? "saturate-125 contrast-110" : ""
                }`}
                onError={onImgError}
                draggable={false}
              />
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px]"
          onMouseDown={handleBackdropClick}
        >
          <div
            ref={modalRef}
            className="relative max-w-5xl w-[92vw] max-h-[88vh] bg-zinc-950 text-zinc-100 rounded-lg shadow-2xl overflow-hidden"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-9 h-9 rounded-md bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
              onClick={() => setIsModalOpen(false)}
            >
              <span className="sr-only">Close</span>
              ✕
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-0 h-full">
              <div className="relative bg-black flex items-center justify-center p-4 md:p-6">
                <img
                  key={IMAGES[modalIndex].id}
                  src={IMAGES[modalIndex].src}
                  alt={IMAGES[modalIndex].title}
                  loading="lazy"
                  className="max-w-full max-h-[70vh] object-contain select-none"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = createFallbackDataURI(128, 128, "#bbb");
                  }}
                />
              </div>
              <div className="p-5 md:p-7 space-y-4 overflow-auto">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {IMAGES[modalIndex].title}
                  </h2>
                  <p className="text-sm text-zinc-400 mt-1">{IMAGES[modalIndex].desc}</p>
                </div>
                <div className="text-xs text-zinc-400">
                  <div>Image ID: {IMAGES[modalIndex].id}</div>
                  {modalPanelSize && (
                    <div>Displayed panel size: {Math.round(modalPanelSize.w)} × {Math.round(modalPanelSize.h)} px</div>
                  )}
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <a
                    href={IMAGES[modalIndex].href || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-white text-black font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-white/40"
                  >
                    View Project
                  </a>
                  <a
                    href={IMAGES[modalIndex].download || IMAGES[modalIndex].src}
                    download
                    className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-white/10 text-white font-medium hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
                  >
                    Download
                  </a>
                </div>
                <div className="text-xs text-zinc-500">Use ← / → keys to navigate. Esc to close.</div>
              </div>
            </div>

            {/* Modal nav buttons */}
            <div className="absolute inset-y-0 left-0 flex items-center">
              <button
                className="m-2 md:m-3 inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
                onClick={() => setModalIndex((i) => (i - 1 + totalImages) % totalImages)}
                aria-label="Previous image"
              >
                ←
              </button>
            </div>
            <div className="absolute inset-y-0 right-0 flex items-center">
              <button
                className="m-2 md:m-3 inline-flex items-center justify-center w-9 h-9 md:w-10 md:h-10 rounded-full bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
                onClick={() => setModalIndex((i) => (i + 1) % totalImages)}
                aria-label="Next image"
              >
                →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

