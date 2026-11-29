"use client";

import {
  MODELS,
  ConfigState,
  preloadCarModel,
  DEFAULT_STICKERS,
  DecalConfig,
} from "./Model";
import {
  Dispatch,
  SetStateAction,
  useMemo,
  useState,
  useEffect,
  useRef,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Sofa,
  Upload,
  Trash2,
  Crosshair,
  Plus,
  X,
  Sparkles,
} from "lucide-react";
import { useTheme } from "../ui/ThemeProvider";
import { useSafari } from "@/hooks/useSafari";
import { trackStudioEvent } from "@/lib/telemetry";

// ─── Car color palette ────────────────────────────────────────────────────────
const BODY_COLORS = [
  { name: "Pearl White", hex: "#F5F5F0" },
  { name: "Obsidian Black", hex: "#0a0a0a" },
  { name: "Nardo Grey", hex: "#8D8D8D" },
  { name: "Misano Red", hex: "#B22222" },
  { name: "Navarra Blue", hex: "#1B2A6B" },
  { name: "Java Green", hex: "#3D5A32" },
  { name: "Sambarot Orange", hex: "#C85A00" },
  { name: "Daytona Grey", hex: "#5A5A5A" },
];

const MATTE_BODY_COLORS = [
  { name: "Frozen White (Matte)", hex: "#F0F1EE" },
  { name: "Stealth Black (Matte)", hex: "#161618" },
  { name: "Matt Nardo Grey", hex: "#7C8085" },
  { name: "Velvet Red (Matte)", hex: "#9E1B20" },
  { name: "Frozen Blue (Matte)", hex: "#192341" },
  { name: "Military Olive (Matte)", hex: "#333F2E" },
  { name: "Desert Sand (Matte)", hex: "#B88E62" },
  { name: "Frozen Dark Grey (Matte)", hex: "#46484C" },
];

const WHEEL_COLORS = [
  { name: "Brushed Silver", hex: "#D4D8DD" },
  { name: "Titanium Grey", hex: "#7A8088" },
  { name: "Gunmetal Metallic", hex: "#43484F" },
  { name: "Champagne Gold", hex: "#D4AF37" },
  { name: "Satin Bronze", hex: "#9C7044" },
  { name: "Rose Copper", hex: "#B86B4B" },
  { name: "Cobalt Blue Metallic", hex: "#2B547E" },
  { name: "Crimson Metallic", hex: "#8B1E24" },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function Folder({
  title,
  children,
  defaultOpen,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="mb-3 border-b border-glass-border pb-3 last:border-b-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-1.5 text-left group"
      >
        <span
          className="text-[10px] font-semibold uppercase tracking-[0.22em]"
          style={{
            color: isDark
              ? "rgba(210, 226, 234, 0.72)"
              : "rgba(11, 20, 24, 0.65)",
          }}
        >
          {title}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform shrink-0 ${open ? "" : "-rotate-90"}`}
          style={{
            color: isDark
              ? "rgba(210, 226, 234, 0.55)"
              : "rgba(11, 20, 24, 0.45)",
          }}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="pt-1.5 px-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const display = step < 1 ? value.toFixed(2) : Math.round(value).toString();
  const labelColor = isDark ? "#edf2f4" : "#0b1418";
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const emptyTrack = isDark
    ? "rgba(175, 212, 228, 0.2)"
    : "rgba(20, 45, 56, 0.2)";

  return (
    <div className="flex items-center gap-3 px-3 py-2 landscape-optimized-row">
      <span
        className="text-[11px] font-medium uppercase tracking-[0.12em] w-24 sm:w-28 shrink-0 truncate"
        style={{ color: labelColor }}
      >
        {label}
      </span>
      <div className="relative flex-1 h-5 flex items-center">
        {/* Thin 2px track line */}
        <div
          className="w-full h-0.5 rounded-full overflow-hidden"
          style={{ backgroundColor: emptyTrack }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${pct}%`,
              backgroundColor: "var(--brand-secondary)",
            }}
          />
        </div>
        {/* Thumb */}
        <div
          className="absolute w-3 h-3 rounded-full pointer-events-none shadow-md"
          style={{
            left: `calc(${pct}% - 6px)`,
            backgroundColor: "var(--brand-secondary)",
            border: "1.5px solid #edf2f4",
          }}
        />
        {/* Interactive native range input */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 m-0"
        />
      </div>
      <span
        className="hidden sm:block text-[11px] font-mono w-10 text-right tabular-nums opacity-75"
        style={{ color: labelColor }}
      >
        {display}
      </span>
    </div>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const { theme } = useTheme();
  const labelColor = theme === "dark" ? "#edf2f4" : "#0b1418";
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2 landscape-optimized-row">
      <span
        className="text-[11px] font-medium uppercase tracking-[0.12em] shrink-0 truncate"
        style={{ color: labelColor }}
      >
        {label}
      </span>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-9 h-4.5 rounded-xs transition-colors border ${
          value
            ? "border-brand-secondary"
            : theme === "dark"
              ? "bg-white/10 border-white/15"
              : "bg-black/10 border-black/15"
        }`}
        style={value ? { backgroundColor: "rgba(209, 107, 84, 0.35)" } : {}}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-[1px] transition-transform ${
            value ? "translate-x-4 bg-[#edf2f4]" : "bg-white/60"
          }`}
        />
      </button>
    </div>
  );
}

/** Horizontal swatch row styled after Ceer Motors bevelled swatch tiles */
function ColorSwatchRow({
  label,
  swatches,
  current,
  onSelect,
  metallic = false,
  isGroupActive = true,
}: {
  label: string;
  swatches: { name: string; hex: string }[];
  current: string;
  onSelect: (hex: string) => void;
  metallic?: boolean;
  isGroupActive?: boolean;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const matchedSwatch = swatches.find(
    (s) => s.hex.toLowerCase() === current.toLowerCase(),
  );
  const activeColorName =
    isGroupActive && matchedSwatch
      ? matchedSwatch.name
      : isGroupActive
        ? "Custom"
        : "";

  return (
    <div
      className="px-3 py-3 rounded-[3px] landscape-optimized-row"
      style={{
        background: isDark
          ? "rgba(9, 18, 23, 0.45)"
          : "rgba(255, 255, 255, 0.55)",
        border: "1px solid var(--glass-border)",
      }}
    >
      <div className="flex items-center justify-between mb-2.5">
        <span
          className="text-[10px] font-semibold uppercase tracking-[0.16em]"
          style={{
            color: isDark ? "rgba(210,226,234,0.7)" : "rgba(11,20,24,0.65)",
          }}
        >
          {label}
        </span>
        {isGroupActive && (
          <div className="flex items-center gap-1.5">
            <motion.span
              className="w-2.5 h-2.5 rounded-full border border-white/20 inline-block shadow-xs"
              animate={{ backgroundColor: current }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
            />
            <AnimatePresence mode="wait">
              <motion.span
                key={activeColorName}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.2 }}
                className="text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: "var(--text-main)" }}
              >
                {activeColorName}
              </motion.span>
            </AnimatePresence>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {swatches.map((color) => {
          const isActive =
            isGroupActive && current.toLowerCase() === color.hex.toLowerCase();
          return (
            <button
              key={color.hex}
              title={color.name}
              onClick={() => onSelect(color.hex)}
              className="relative w-8 h-7 sm:w-9 sm:h-7 rounded-xs transition-all duration-200 hover:scale-105 focus:outline-none shrink-0 overflow-hidden"
              style={{
                backgroundColor: color.hex,
                backgroundImage: metallic
                  ? "linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.05) 45%, rgba(0,0,0,0.45) 100%)"
                  : "linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.4) 100%)",
                border: isActive
                  ? "1px solid var(--brand-secondary)"
                  : "1px solid rgba(255,255,255,0.18)",
                boxShadow: isActive
                  ? "0 0 0 1px var(--brand-secondary), 0 4px 12px rgba(0,0,0,0.5)"
                  : "none",
              }}
            >
              {isActive && (
                <motion.span
                  layoutId={`active-swatch-${label}`}
                  className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: "var(--brand-secondary)" }}
                  transition={{ type: "spring", stiffness: 450, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── View Mode Toggle (Ceer Motors bottom tab style) ──────────────────────────

function ViewModeToggle({
  viewMode,
  onChange,
}: {
  viewMode: "exterior" | "interior";
  onChange: (mode: "exterior" | "interior") => void;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="grid grid-cols-2 border-t border-glass-border">
      {(["exterior", "interior"] as const).map((mode) => {
        const active = viewMode === mode;
        return (
          <button
            key={mode}
            onClick={() => { onChange(mode); trackStudioEvent("VIEW_MODE_TOGGLED", { viewMode: mode, angle: mode === "interior" ? "Cockpit / Interior View" : "3/4 Front Beauty View (45°)" }); }}
            className={`flex items-center justify-center gap-2 py-3.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.2em] transition-all duration-200 ${
              active
                ? "text-text-main"
                : isDark
                  ? "text-white/45 hover:text-white/75"
                  : "text-black/45 hover:text-black/75"
            }`}
            style={{
              background: active
                ? isDark
                  ? "rgba(38, 66, 78, 0.72)"
                  : "rgba(20, 45, 56, 0.12)"
                : isDark
                  ? "rgba(9, 17, 22, 0.55)"
                  : "rgba(0, 0, 0, 0.03)",
              borderBottom: active
                ? "2px solid var(--brand-secondary)"
                : "2px solid transparent",
            }}
          >
            {mode === "exterior" ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <Sofa className="w-3.5 h-3.5" />
            )}
            {mode}
          </button>
        );
      })}
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface ControlPanelProps {
  config: ConfigState;
  setConfig: Dispatch<SetStateAction<ConfigState>>;
  onModelChange: (id: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (v: boolean) => void;
  onOpenSpecSheet?: () => void;
  onOpenARStickers?: () => void;
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ControlPanel({
  config,
  setConfig,
  onModelChange,
  isCollapsed,
  setIsCollapsed,
  onOpenSpecSheet,
  onOpenARStickers,
}: ControlPanelProps) {
  const isSafari = useSafari();

  const [isLandscape, setIsLandscape] = useState(false);

  useEffect(() => {
    const check = () =>
      setIsLandscape(window.innerWidth > 640 && window.innerHeight < 700);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [showPlacementPresets, setShowPlacementPresets] = useState(false);
  const [customGallery, setCustomGallery] = useState<
    { id: string; name: string; url: string }[]
  >(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("customly_custom_stickers_gallery");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleRemoveCustomStickerFromGallery = (idToRemove: string) => {
    setCustomGallery((prev) => {
      const updated = prev.filter((p) => p.id !== idToRemove);
      try {
        localStorage.setItem(
          "customly_custom_stickers_gallery",
          JSON.stringify(updated),
        );
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const handleRemoveStickerById = (idToRemove: string) => {
    setConfig((prev) => {
      const remaining = (prev.stickers || []).filter(
        (s) => s.id !== idToRemove,
      );
      const nextActiveId =
        prev.activeStickerId === idToRemove
          ? remaining[0]?.id
          : prev.activeStickerId;
      return {
        ...prev,
        stickers: remaining,
        activeStickerId: nextActiveId,
      };
    });
  };

  const activeModel = useMemo(
    () => MODELS.find((m) => m.id === config.selectedModel) || MODELS[0],
    [config.selectedModel],
  );

  // Mobile horizontal bar touch-drag state
  const dragStartYRef = useRef<number | null>(null);
  const dragDeltaYRef = useRef<number>(0);
  const didDragTriggerRef = useRef<boolean>(false);

  // Camera azimuth for Front / Back / Left / Right car orientation presets
  const cameraAzimuth = useMemo(() => {
    const pos = activeModel.exteriorCamera.position;
    return Math.atan2(pos[0], pos[2]);
  }, [activeModel]);

  const carAngleViews = useMemo(
    () => [
      { id: "front" as const, label: "Front", angle: cameraAzimuth },
      { id: "back" as const, label: "Back", angle: cameraAzimuth + Math.PI },
      { id: "left" as const, label: "Left", angle: cameraAzimuth - Math.PI / 2 },
      { id: "right" as const, label: "Right", angle: cameraAzimuth + Math.PI / 2 },
    ],
    [cameraAzimuth],
  );

  const activeAngleId = useMemo(() => {
    if (config.viewMode !== "exterior") return null;
    const norm = (a: number) => {
      let r = a % (Math.PI * 2);
      if (r > Math.PI) r -= Math.PI * 2;
      if (r < -Math.PI) r += Math.PI * 2;
      return r;
    };
    const cur = norm(config.rotationY);
    for (const v of carAngleViews) {
      if (Math.abs(norm(cur - v.angle)) < 0.18) return v.id;
    }
    return null;
  }, [config.rotationY, config.viewMode, carAngleViews]);

  const handleSelectCarAngle = (
    viewId: "front" | "back" | "left" | "right",
    angleRad: number,
  ) => {
    trackStudioEvent("VIEW_MODE_TOGGLED", {
      angle:
        viewId === "front"
          ? "Front Fascia & Grille (0°)"
          : viewId === "back"
            ? "Rear Fascia & Diffuser (180°)"
            : viewId === "left"
              ? "Driver Side Profile (90°)"
              : "Passenger Side Profile (270°)",
    });
    setConfig((prev) => ({
      ...prev,
      rotationY: angleRad,
      viewMode: "exterior",
      isAnimated: false,
    }));
  };

  const renderAngleIcon = (viewId: "front" | "back" | "left" | "right") => {
    switch (viewId) {
      case "front":
        return (
          <svg viewBox="0 0 36 20" className="w-6 h-3.5 shrink-0" fill="none">
            <path
              d="M6 15L8.5 7.5C9.2 5.8 11 5 13 5H23C25 5 26.8 5.8 27.5 7.5L30 15H6Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect x="4.5" y="13.5" width="4" height="4" rx="1" fill="currentColor" />
            <rect x="27.5" y="13.5" width="4" height="4" rx="1" fill="currentColor" />
            <path d="M8.5 11.5H12.5M23.5 11.5H27.5" stroke="#026dfe" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="14.5" y="12" width="7" height="2.2" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        );
      case "back":
        return (
          <svg viewBox="0 0 36 20" className="w-6 h-3.5 shrink-0" fill="none">
            <path d="M7 4.5H29" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path
              d="M6 15L8.5 7.5C9.2 5.8 11 5 13 5H23C25 5 26.8 5.8 27.5 7.5L30 15H6Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect x="4.5" y="13.5" width="4" height="4" rx="1" fill="currentColor" />
            <rect x="27.5" y="13.5" width="4" height="4" rx="1" fill="currentColor" />
            <path d="M8 11H28" stroke="#d16b54" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      case "left":
        return (
          <svg viewBox="0 0 40 20" className="w-6 h-3.5 shrink-0" fill="none">
            <path
              d="M4 14L7 10.5L15 6.5H27L33 10L36 14H4Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="11" cy="14.5" r="3" fill="currentColor" />
            <circle cx="29" cy="14.5" r="3" fill="currentColor" />
          </svg>
        );
      case "right":
        return (
          <svg viewBox="0 0 40 20" className="w-6 h-3.5 shrink-0" fill="none">
            <path
              d="M36 14L33 10.5L25 6.5H13L7 10L4 14H36Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="11" cy="14.5" r="3" fill="currentColor" />
            <circle cx="29" cy="14.5" r="3" fill="currentColor" />
          </svg>
        );
    }
  };

  // Car selection: group by brand
  const activeSticker = useMemo(() => {
    const stickers = config.stickers || [];
    return (
      stickers.find((s) => s.id === config.activeStickerId) ||
      stickers[0] ||
      null
    );
  }, [config.stickers, config.activeStickerId]);

  const handleAddNewSticker = (template?: {
    id?: string;
    url: string;
    name: string;
  }) => {
    const tmpl = template || DEFAULT_STICKERS[0];
    const existingPresets = new Set(
      (config.stickers || []).map((s) => s.preset),
    );
    const candidatePresets: Array<"hood" | "roof" | "rightDoor" | "leftDoor"> =
      ["hood", "roof", "rightDoor", "leftDoor"];
    const nextPreset =
      candidatePresets.find((p) => !existingPresets.has(p)) || "roof";

    const existingIds = new Set((config.stickers || []).map((s) => s.id));
    let count = (config.stickers || []).length + 1;
    let uniqueId = `sticker-${tmpl.id || "decal"}-${count}`;
    while (existingIds.has(uniqueId)) {
      count++;
      uniqueId = `sticker-${tmpl.id || "decal"}-${count}`;
    }
    const newSticker: DecalConfig = {
      id: uniqueId,
      name: tmpl.name,
      textureUrl: tmpl.url,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [34, 34, 16],
      preset: nextPreset,
      mirrored: false,
    };

    trackStudioEvent("DECAL_APPLIED", { location: newSticker.preset ? "Door Panel" : "Front Hood Center" });
    setConfig((prev) => ({
      ...prev,
      stickers: [...(prev.stickers || []), newSticker],
      activeStickerId: uniqueId,
    }));
  };

  const handleSelectSticker = (
    stickerId: string,
    url: string,
    name: string,
  ) => {
    if (activeSticker) {
      // Update active sticker graphic
      setConfig((prev) => ({
        ...prev,
        stickers: (prev.stickers || []).map((s) =>
          s.id === activeSticker.id ? { ...s, textureUrl: url, name } : s,
        ),
      }));
    } else {
      // Create new sticker
      handleAddNewSticker({ id: stickerId, url, name });
    }
  };

  const handleApplyPreset = (
    presetKey: "roof" | "hood" | "leftDoor" | "rightDoor",
  ) => {
    if (!activeSticker) return;
    const isDoor = presetKey === "leftDoor" || presetKey === "rightDoor";

    setConfig((prev) => ({
      ...prev,
      stickers: (prev.stickers || []).map((s) =>
        s.id === activeSticker.id
          ? {
              ...s,
              preset: presetKey,
              mirrored: isDoor ? s.mirrored : false,
            }
          : s,
      ),
    }));
  };

  const updateActiveSticker = (partial: Partial<DecalConfig>) => {
    if (!activeSticker) return;
    setConfig((prev) => ({
      ...prev,
      stickers: (prev.stickers || []).map((s) =>
        s.id === activeSticker.id ? { ...s, ...partial } : s,
      ),
    }));
  };

  const handleRemoveAllStickers = () => {
    setConfig((prev) => ({
      ...prev,
      stickers: [],
      activeStickerId: null,
      stickerPlacementMode: false,
    }));
  };

  const handleCustomStickerUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawData = ev.target?.result as string;
      if (!rawData) return;

      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          const compressedDataUrl = canvas.toDataURL("image/png");

          const cleanName = file.name.replace(/\.[^/.]+$/, "");
          const galleryItem = {
            id: `custom-logo-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            name: cleanName,
            url: compressedDataUrl,
          };

          // Save to persistent custom gallery in localStorage
          setCustomGallery((prev) => {
            const updated = [
              galleryItem,
              ...prev.filter((p) => p.name !== cleanName),
            ];
            try {
              localStorage.setItem(
                "customly_custom_stickers_gallery",
                JSON.stringify(updated),
              );
            } catch {
              // ignore quota
            }
            return updated;
          });

          // Add as active sticker on vehicle
          handleAddNewSticker({
            id: galleryItem.id,
            url: compressedDataUrl,
            name: cleanName,
          });
        }
      };
      img.src = rawData;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const brandGroups = useMemo(() => {
    const groups: Record<string, typeof MODELS> = {};
    MODELS.forEach((m) => {
      if (!groups[m.brand]) groups[m.brand] = [];
      groups[m.brand].push(m);
    });
    return groups;
  }, []);

  const innerContent = (
    <div className="px-1 py-1">
      {/* ── Model Selection (Ceer Variant Card Style) ── */}
      <Folder key={`Models-${isLandscape}`} title="Variant" defaultOpen={true}>
        {Object.entries(brandGroups).map(([brand, models]) => (
          <div key={brand} className="pb-2">
            <p
              className="text-[9px] font-semibold uppercase tracking-[0.25em] px-1 py-1 mb-1"
              style={{ color: "var(--brand-primary)" }}
            >
              {brand}
            </p>
            <div className="space-y-2">
              {models.map((m) => {
                const isActive = config.selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    id={`car-select-${m.id}`}
                    onClick={() => onModelChange(m.id)}
                    onMouseEnter={() => preloadCarModel(m.url)}
                    onFocus={() => preloadCarModel(m.url)}
                    className="w-full text-left px-3.5 py-3 rounded-[3px] transition-all duration-200 flex items-center justify-between group"
                    style={{
                      background: isActive
                        ? isDark
                          ? "rgba(22, 42, 52, 0.72)"
                          : "rgba(255, 255, 255, 0.85)"
                        : isDark
                          ? "rgba(9, 18, 23, 0.45)"
                          : "rgba(255, 255, 255, 0.45)",
                      border: isActive
                        ? "1px solid rgba(209, 107, 84, 0.75)"
                        : "1px solid var(--glass-border)",
                      boxShadow: isActive
                        ? "inset 0 0 24px rgba(209, 107, 84, 0.08)"
                        : "none",
                    }}
                  >
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[0.12em]">
                        {m.name}
                      </div>
                      <div
                        className="text-[10px] font-medium mt-0.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {m.year} Edition · {m.materialType}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-semibold tabular-nums">
                        ${m.price.toLocaleString()}
                      </div>
                      {isActive && (
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-full mt-1"
                          style={{ backgroundColor: "var(--brand-secondary)" }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </Folder>

      {/* ── Body Color ── */}
      <Folder
        key={`BodyColor-${isLandscape}`}
        title="Exterior"
        defaultOpen={!isLandscape}
      >
        <div className="space-y-2.5">
          <ColorSwatchRow
            label="Metallic Finish"
            swatches={BODY_COLORS}
            current={config.mainColor}
            metallic={true}
            isGroupActive={!config.mattePaint}
            onSelect={(hex) =>
              setConfig((p) => { trackStudioEvent("PAINT_CHANGED", { hex, matte: false, finish: "High-Gloss Mirror Finish" }); return { ...p, mainColor: hex, mattePaint: false, clearcoatRoughness: 0.008 }; })
            }
          />
          <ColorSwatchRow
            label="Matte Finish"
            swatches={MATTE_BODY_COLORS}
            current={config.mainColor}
            metallic={false}
            isGroupActive={Boolean(config.mattePaint)}
            onSelect={(hex) =>
              setConfig((p) => { trackStudioEvent("PAINT_CHANGED", { hex, matte: true, finish: "Satin Matte Clearcoat" }); return { ...p, mainColor: hex, mattePaint: true, clearcoatRoughness: 0.48 }; })
            }
          />

          {/* Temporary Clearcoat Roughness Tuning Slider */}
          <div className="pt-2 border-t border-glass-border">
            <SliderRow
              label="Clearcoat Roughness (Temp)"
              value={
                config.clearcoatRoughness ??
                (config.mattePaint ? 0.48 : 0.008)
              }
              min={0}
              max={1}
              step={0.01}
              onChange={(v) =>
                setConfig((p) => ({ ...p, clearcoatRoughness: v }))
              }
            />
          </div>

          {/* Window Tint / Tinted Glass */}
          <div className="pt-2.5 border-t border-glass-border">
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-[10px] font-semibold uppercase tracking-[0.16em]"
                style={{
                  color: isDark
                    ? "rgba(210,226,234,0.7)"
                    : "rgba(11,20,24,0.65)",
                }}
              >
                Window Tint
              </span>
              <span className="text-[10px] font-mono text-brand font-semibold capitalize">
                {(config.windowTint || "clear") === "limo"
                  ? "Limo Dark (5%)"
                  : (config.windowTint || "clear") === "smoke"
                    ? "Smoke (35%)"
                    : "Factory Clear"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "clear", label: "Clear Glass", sub: "Factory (70%)" },
                { id: "smoke", label: "Smoke Tint", sub: "Medium (35%)" },
                { id: "limo", label: "Limo Black", sub: "Dark (5%)" },
              ].map((tint) => {
                const active = (config.windowTint || "clear") === tint.id;
                return (
                  <button
                    key={tint.id}
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        windowTint: tint.id as "clear" | "smoke" | "limo",
                        tintedWindows: tint.id !== "clear",
                      }))
                    }
                    className={`py-1.5 px-1.5 rounded-[3px] border flex flex-col items-center justify-center transition-all cursor-pointer ${
                      active
                        ? "border-brand bg-brand/20 text-white font-semibold shadow-xs"
                        : "border-border-glass glass glass-hover text-text-sub"
                    }`}
                  >
                    <span className="text-[10px] font-medium leading-tight">
                      {tint.label}
                    </span>
                    <span className="text-[8px] opacity-60 font-mono mt-0.5">
                      {tint.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Headlight Tint / Lens Treatment */}
          <div className="pt-2.5 border-t border-glass-border">
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-[10px] font-semibold uppercase tracking-[0.16em]"
                style={{
                  color: isDark
                    ? "rgba(210,226,234,0.7)"
                    : "rgba(11,20,24,0.65)",
                }}
              >
                Headlight Tint
              </span>
              <span className="text-[10px] font-mono text-brand font-semibold capitalize">
                {(config.headlightTint || "clear") === "smoke"
                  ? "Smoked Lens"
                  : (config.headlightTint || "clear") === "yellow"
                    ? "GT3 Yellow"
                    : "Factory Clear"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "clear", label: "Clear Lens", sub: "Factory Optical" },
                { id: "smoke", label: "Smoked", sub: "Competition" },
                { id: "yellow", label: "GT3 Yellow", sub: "Endurance" },
              ].map((hl) => {
                const active = (config.headlightTint || "clear") === hl.id;
                return (
                  <button
                    key={hl.id}
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        headlightTint: hl.id as "clear" | "smoke" | "yellow",
                      }))
                    }
                    className={`py-1.5 px-1.5 rounded-[3px] border flex flex-col items-center justify-center transition-all cursor-pointer ${
                      active
                        ? "border-brand bg-brand/20 text-white font-semibold shadow-xs"
                        : "border-border-glass glass glass-hover text-text-sub"
                    }`}
                  >
                    <span className="text-[10px] font-medium leading-tight">
                      {hl.label}
                    </span>
                    <span className="text-[8px] opacity-60 font-mono mt-0.5">
                      {hl.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Folder>

      {/* ── Wheels ── */}
      <Folder
        key={`Wheels-${isLandscape}`}
        title="Wheels"
        defaultOpen={!isLandscape}
      >
        <ColorSwatchRow
          label="Alloy Finish"
          swatches={WHEEL_COLORS}
          current={config.accentColor}
          metallic={true}
          onSelect={(hex) => setConfig((p) => { trackStudioEvent("WHEELS_CHANGED", { hex, wheelDesign: "Forged Aero Turbine" }); return { ...p, accentColor: hex }; })}
        />
      </Folder>

      {/* ── Custom Stickers & Decals (three-mesh-bvh) ── */}
      <Folder
        key={`Decals-${isLandscape}`}
        title="Custom Stickers & Decals"
        defaultOpen={false}
      >
        <div className="space-y-3 pt-1 pb-2">
          {/* WebXR AR Real-Car Surface Hit-Test Launcher */}
          {onOpenARStickers && (
            <button
              type="button"
              onClick={onOpenARStickers}
              className="w-full py-2.5 px-3 rounded-[3px] bg-linear-to-r from-[#026dfe] to-[#0151c2] hover:brightness-110 text-white text-[11px] font-bold uppercase tracking-wider shadow-lg shadow-[#026dfe]/30 flex items-center justify-center gap-2 transition cursor-pointer"
              title="Point your phone camera at a real car to conform and apply stickers in AR"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>AR Real-Car Sticker Camera (WebXR)</span>
            </button>
          )}

          {/* Header & Upload Button */}
          <div className="flex items-center justify-between text-xs text-text-sub font-medium">
            <span>Sticker Gallery</span>
            <label className="flex items-center gap-1.5 cursor-pointer text-brand hover:underline font-semibold text-[11px]">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Custom Logo</span>
              <input
                type="file"
                accept="image/png,image/svg+xml,image/jpeg,image/webp"
                className="hidden"
                onChange={handleCustomStickerUpload}
              />
            </label>
          </div>

          {/* Curated Stickers Grid */}
          <div className="grid grid-cols-4 gap-2">
            {[...DEFAULT_STICKERS, ...customGallery].map((st) => {
              const isCustom = !DEFAULT_STICKERS.some((d) => d.id === st.id);
              return (
                <div key={st.id} className="relative group">
                  <button
                    onClick={() => handleSelectSticker(st.id, st.url, st.name)}
                    className={`w-full p-1.5 rounded-sm border flex flex-col items-center gap-1 transition-all ${
                      activeSticker?.textureUrl === st.url
                        ? "border-brand bg-brand/10 ring-1 ring-brand"
                        : "border-border-glass glass glass-hover"
                    }`}
                    title={st.name}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={st.url}
                      alt={st.name}
                      className="w-10 h-10 object-contain drop-shadow"
                    />
                    <span className="text-[10px] text-text-sub truncate w-full text-center">
                      {st.name.split(" ")[0]}
                    </span>
                  </button>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveCustomStickerFromGallery(st.id);
                      }}
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500/80 hover:bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                      title="Remove from custom gallery"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Button to add another decal to car */}
          {activeSticker && (
            <button
              onClick={() => handleAddNewSticker()}
              className="w-full py-1.5 px-3 text-xs rounded-[3px] border border-dashed border-brand/60 hover:border-brand text-brand glass glass-hover flex items-center justify-center gap-1.5 font-semibold transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Decal to Car</span>
            </button>
          )}

          {activeSticker && (
            <div className="mt-3 pt-3 border-t border-border-glass space-y-3">
              {/* Placed Stickers Tabs */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-text-sub uppercase tracking-wider mb-1.5">
                  <span>Vehicle Decals ({config.stickers?.length || 0})</span>
                  <button
                    onClick={() => handleAddNewSticker()}
                    className="flex items-center gap-1 text-brand hover:underline font-semibold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Add</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(config.stickers || []).map((st, idx) => {
                    const presetLabel =
                      st.preset === "roof"
                        ? "Roof"
                        : st.preset === "hood"
                          ? "Hood"
                          : st.preset === "rightDoor"
                            ? "R-Door"
                            : st.preset === "leftDoor"
                              ? "L-Door"
                              : "Custom";
                    const isSelected = st.id === activeSticker?.id;
                    return (
                      <div
                        key={st.id}
                        onClick={() =>
                          setConfig((p) => ({ ...p, activeStickerId: st.id }))
                        }
                        className={`group relative p-1.5 rounded-sm border flex flex-col items-center justify-between cursor-pointer transition-all ${
                          isSelected
                            ? "bg-brand/20 border-brand ring-1 ring-brand text-white shadow-sm"
                            : "glass glass-hover border-border-glass text-text-sub"
                        }`}
                      >
                        {/* 1-Click Delete Button directly on the card */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveStickerById(st.id);
                          }}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 hover:bg-red-500 text-white flex items-center justify-center shadow-md transition-transform hover:scale-110 z-10"
                          title="Delete sticker"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>

                        <div className="w-full flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold font-mono text-brand">
                            #{idx + 1}
                          </span>
                          <span className="text-[8px] uppercase tracking-wider px-1 py-0.2 rounded bg-white/10 text-text-sub truncate">
                            {presetLabel}
                          </span>
                        </div>

                        <div className="w-full h-8 rounded bg-black/30 border border-white/5 flex items-center justify-center p-0.5 overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={st.textureUrl}
                            alt={st.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>

                        <span className="text-[9px] font-medium truncate w-full text-center mt-1">
                          {st.name?.split(" ")[0] || "Decal"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible Placement Presets */}
              <div className="border border-glass-border rounded-sm overflow-hidden bg-black/10">
                <button
                  type="button"
                  onClick={() => setShowPlacementPresets((prev) => !prev)}
                  className="w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-semibold text-text-sub uppercase tracking-wider hover:text-white transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Crosshair className="w-3 h-3 text-brand" />
                    <span>Placement Presets</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] text-text-muted capitalize">
                      {activeSticker.preset ? activeSticker.preset : "Choose"}
                    </span>
                    {showPlacementPresets ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>

                <AnimatePresence>
                  {showPlacementPresets && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="p-2 pt-0 border-t border-glass-border/50"
                    >
                      <div className="grid grid-cols-2 gap-1.5 pt-2">
                        <button
                          type="button"
                          onClick={() => handleApplyPreset("roof")}
                          className={`py-1.5 px-2 text-xs rounded-[3px] border transition-all text-center cursor-pointer ${
                            activeSticker.preset === "roof"
                              ? "bg-brand text-white border-brand font-semibold"
                              : "glass glass-hover border-border-glass text-text-main"
                          }`}
                        >
                          Top (Roof)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPreset("hood")}
                          className={`py-1.5 px-2 text-xs rounded-[3px] border transition-all text-center cursor-pointer ${
                            activeSticker.preset === "hood"
                              ? "bg-brand text-white border-brand font-semibold"
                              : "glass glass-hover border-border-glass text-text-main"
                          }`}
                        >
                          Front Hood
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPreset("leftDoor")}
                          className={`py-1.5 px-2 text-xs rounded-[3px] border transition-all text-center cursor-pointer ${
                            activeSticker.preset === "leftDoor"
                              ? "bg-brand text-white border-brand font-semibold"
                              : "glass glass-hover border-border-glass text-text-main"
                          }`}
                        >
                          Driver Door (Left)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPreset("rightDoor")}
                          className={`py-1.5 px-2 text-xs rounded-[3px] border transition-all text-center cursor-pointer ${
                            activeSticker.preset === "rightDoor"
                              ? "bg-brand text-white border-brand font-semibold"
                              : "glass glass-hover border-border-glass text-text-main"
                          }`}
                        >
                          Passenger Door (Right)
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* BVH Surface Raycast Placement Button */}
              <button
                onClick={() =>
                  setConfig((p) => ({
                    ...p,
                    stickerPlacementMode: !p.stickerPlacementMode,
                  }))
                }
                className={`w-full py-2 px-3 text-xs rounded-[3px] border flex items-center justify-center gap-2 transition-all font-medium ${
                  config.stickerPlacementMode
                    ? "bg-blue-600 text-white border-blue-500 shadow-lg shadow-blue-600/30 animate-pulse"
                    : "glass glass-hover border-border-glass text-text-main"
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>
                  {config.stickerPlacementMode
                    ? "Click anywhere on vehicle body..."
                    : "Click to Place / Drag on Body"}
                </span>
              </button>

              {/* Size Slider */}
              <SliderRow
                label="Sticker Size"
                value={activeSticker.scale[0]}
                min={12}
                max={60}
                step={1}
                onChange={(val) => {
                  const ratio =
                    activeSticker.scale[1] / activeSticker.scale[0] || 1;
                  updateActiveSticker({
                    scale: [
                      val,
                      Math.round(val * ratio),
                      activeSticker.scale[2],
                    ],
                  });
                }}
              />

              {/* Rotation Slider */}
              <SliderRow
                label="Sticker Rotation"
                value={Math.round((activeSticker.rotation[2] * 180) / Math.PI)}
                min={-180}
                max={180}
                step={1}
                onChange={(val) => {
                  const rad = (val * Math.PI) / 180;
                  updateActiveSticker({
                    rotation: [
                      activeSticker.rotation[0],
                      activeSticker.rotation[1],
                      rad,
                    ],
                  });
                }}
              />

              {/* Mirror Toggle */}
              <ToggleRow
                label="Mirror to Opposite Door"
                value={Boolean(activeSticker.mirrored)}
                onChange={(v) => updateActiveSticker({ mirrored: v })}
              />

              {/* Remove All Active Stickers */}
              <button
                type="button"
                onClick={handleRemoveAllStickers}
                className="w-full py-2 text-xs text-red-400 hover:text-red-300 border border-red-500/30 hover:border-red-500/60 bg-red-500/10 hover:bg-red-500/20 rounded-[3px] flex items-center justify-center gap-1.5 transition-all cursor-pointer font-medium"
                title="Remove all decals and liveries currently applied to the car"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove All Active Stickers</span>
              </button>
            </div>
          )}
        </div>
      </Folder>

      {/* ── View Settings ── */}
      <Folder
        key={`View-${isLandscape}`}
        title="Environment"
        defaultOpen={!isLandscape}
      >
        {/* Zoom level and studio light controls hidden for now */}
        {false && (
          <>
            <SliderRow
              label="Zoom Level"
              value={config.zoom}
              min={100}
              max={1000}
              step={1}
              onChange={(v) => setConfig((p) => ({ ...p, zoom: v }))}
            />
            <SliderRow
              label="Studio Light"
              value={config.lightIntensity}
              min={0}
              max={10}
              step={0.1}
              onChange={(v) => setConfig((p) => ({ ...p, lightIntensity: v }))}
            />
          </>
        )}
        <ToggleRow
          label="Auto Rotate"
          value={config.isAnimated && config.viewMode === "exterior"}
          onChange={(v) =>
            setConfig((p) => ({
              ...p,
              isAnimated: v,
              viewMode: v ? "exterior" : p.viewMode,
            }))
          }
        />
      </Folder>
    </div>
  );

  return (
    <>
      {/* Desktop 4-Angle Quick View Switcher + Drag to Rotate Instruction */}
      <div className="hidden sm:flex fixed bottom-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none items-center gap-4">
        <div className="pointer-events-auto flex items-center gap-2 p-1.5 glass rounded-sm border border-glass-border shadow-2xl">
          {carAngleViews.map((v) => {
            const isSelected = activeAngleId === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handleSelectCarAngle(v.id, v.angle)}
                className={`px-3 py-1.5 rounded-[3px] border flex items-center gap-2 transition-all cursor-pointer ${
                  isSelected
                    ? "bg-brand/25 border-[#d16b54] text-white shadow-md"
                    : "border-transparent hover:border-glass-border hover:bg-white/5 text-text-muted hover:text-white"
                }`}
                title={`Switch to ${v.label} View`}
              >
                {renderAngleIcon(v.id)}
                <span className="text-[9px] font-bold uppercase tracking-[0.18em]">
                  {v.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop Drag to Rotate Instruction (Right side of view toggle icons, center-aligned with gap) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-2.5 glass rounded-sm flex items-center gap-2 whitespace-nowrap border border-glass-border shadow-2xl"
        >
          <div
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: "var(--brand-secondary)" }}
          />
          <p className="text-[9px] font-semibold text-text-muted uppercase tracking-[0.2em]">
            Drag to rotate vehicle
          </p>
        </motion.div>
      </div>

      <div className="fixed bottom-0 sm:bottom-auto sm:top-24 left-0 w-full sm:left-auto sm:right-6 sm:w-102 z-40 select-none landscape-optimized-panel">
        {/* Mobile pan hint */}
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 pointer-events-none sm:hidden">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-2 glass rounded-[3px] flex items-center gap-2 whitespace-nowrap border border-glass-border shadow-xl"
          >
            <div
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: "var(--brand-secondary)" }}
            />
            <p className="text-[9px] font-semibold text-text-muted uppercase tracking-[0.2em]">
              Drag to rotate vehicle
            </p>
          </motion.div>
        </div>

        {/* Ceer Motors inspired architectural glass panel */}
        <div className="glass rounded-t-sm rounded-b-none sm:rounded-sm p-0 shadow-2xl flex flex-col sm:max-h-[calc(100dvh-120px)] overflow-hidden will-change-transform">
          {/* Mobile Draggable Horizontal Handle Bar + Header */}
          <div
            className="border-b border-glass-border cursor-pointer group touch-none"
            onPointerDown={(e) => {
              if (window.innerWidth >= 640) return;
              dragStartYRef.current = e.clientY;
              dragDeltaYRef.current = 0;
              didDragTriggerRef.current = false;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            onPointerMove={(e) => {
              if (dragStartYRef.current === null || window.innerWidth >= 640)
                return;
              const deltaY = e.clientY - dragStartYRef.current;
              dragDeltaYRef.current = deltaY;
              if (deltaY < -20 && isCollapsed) {
                setIsCollapsed(false);
                didDragTriggerRef.current = true;
              } else if (deltaY > 20 && !isCollapsed) {
                setIsCollapsed(true);
                didDragTriggerRef.current = true;
              }
            }}
            onPointerUp={(e) => {
              if (window.innerWidth < 640) {
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                if (
                  !didDragTriggerRef.current &&
                  Math.abs(dragDeltaYRef.current) < 12
                ) {
                  setIsCollapsed(!isCollapsed);
                }
                dragStartYRef.current = null;
                dragDeltaYRef.current = 0;
                didDragTriggerRef.current = false;
              }
            }}
            onClick={() => {
              if (window.innerWidth >= 640) {
                setIsCollapsed(!isCollapsed);
              }
            }}
          >
            {/* Common Horizontal Drag Handle Bar on Mobile Screens (Replaces expand arrow button on mobile) */}
            <div className="sm:hidden w-full pt-2.5 pb-1 flex flex-col items-center justify-center">
              <div className="w-11 h-1.5 rounded-full bg-white/35 group-hover:bg-white/60 active:bg-[#d16b54] transition-colors" />
            </div>

            <div className="px-5 py-2.5 sm:py-3.5 flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold uppercase tracking-[0.14em] text-text-main leading-tight">
                  {activeModel.name}
                </h2>
                <span className="text-[9px] tracking-[0.22em] text-text-muted font-semibold">
                  {activeModel.brand.toUpperCase()} · customly-U
                </span>
              </div>
              <div className="flex items-center gap-3">
                {/* Mobile price display inside config panel header */}
                <div className="text-right sm:hidden">
                  <div className="flex items-baseline justify-end gap-1.5">
                    <span className="text-sm font-bold tabular-nums text-text-main leading-none">
                      ${activeModel.price.toLocaleString()}
                    </span>
                  </div>
                  <span className="block text-[8px] uppercase tracking-[0.18em] text-text-muted font-semibold mt-0.5">
                    Total Base Price
                  </span>
                </div>
                {/* Expand/Collapse Arrow Button (Desktop Only — Hidden on Mobile) */}
                <button
                  type="button"
                  className="hidden sm:flex p-1.5 rounded-xs border border-glass-border hover:bg-white/10 transition-colors"
                >
                  {isSafari ? (
                    <ChevronUp
                      className={`w-3.5 h-3.5 text-text-main transition-transform duration-300 ${isCollapsed ? "" : "rotate-180"}`}
                    />
                  ) : isCollapsed ? (
                    <ChevronUp className="w-3.5 h-3.5 text-text-main" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-text-main" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile 4-Angle Thumbnail/Icon Switcher Bar (Close to the top of the config panel on mobile screens) */}
          <div className="sm:hidden px-3.5 py-2 border-b border-glass-border bg-black/20 grid grid-cols-4 gap-1.5">
            {carAngleViews.map((v) => {
              const isSelected = activeAngleId === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectCarAngle(v.id, v.angle)}
                  className={`py-1.5 px-2 rounded-[3px] border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-brand/25 border-[#d16b54] text-white shadow-xs"
                      : "glass border-glass-border text-text-muted hover:text-white"
                  }`}
                >
                  {renderAngleIcon(v.id)}
                  <span className="text-[8px] font-bold uppercase tracking-[0.16em]">
                    {v.label}
                  </span>
                </button>
              );
            })}
          </div>

        {/* Scrollable body */}
        {isSafari ? (
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}
            style={{ willChange: "grid-template-rows, opacity" }}
          >
            <div
              className="overflow-hidden overflow-y-auto custom-scrollbar px-3 max-h-[calc(45vh-80px)] sm:max-h-none min-h-0"
              style={{ overflowX: "hidden" }}
            >
              <div className="py-3">{innerContent}</div>
            </div>
          </div>
        ) : (
          <motion.div
            initial={false}
            animate={{
              height: isCollapsed ? 0 : "auto",
              opacity: isCollapsed ? 0 : 1,
            }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden overflow-y-auto custom-scrollbar px-3 py-3 max-h-[calc(45vh-80px)] sm:max-h-none min-h-0"
            style={{ overflowX: "hidden" }}
          >
            {innerContent}
          </motion.div>
        )}

        {/* Ceer-style Total Summary + Exterior/Interior Tab Footer */}
        {!isCollapsed && (
          <div
            className="border-t border-glass-border"
            style={{
              background: isDark
                ? "rgba(8, 16, 21, 0.55)"
                : "rgba(255, 255, 255, 0.65)",
            }}
          >
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold tracking-wide text-text-main">
                  Total ${activeModel.price.toLocaleString()}
                </div>
                <div className="text-[9px] uppercase tracking-[0.16em] text-text-muted">
                  Bespoke Custom Specification
                </div>
              </div>
              {onOpenSpecSheet ? (
                <button
                  type="button"
                  onClick={onOpenSpecSheet}
                  className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] rounded-[3px] transition-all hover:brightness-110 flex items-center gap-1.5 cursor-pointer shadow-md"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(209, 107, 84, 0.95) 0%, rgba(175, 75, 55, 0.95) 100%)",
                    color: "#ffffff",
                    border: "1px solid rgba(255, 255, 255, 0.25)",
                  }}
                  title="View complete specifications and commission this custom build"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Specs & Order</span>
                </button>
              ) : (
                <span className="px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] border border-glass-border rounded-xs text-text-main">
                  {activeModel.year} Spec
                </span>
              )}
            </div>

            <ViewModeToggle
              viewMode={config.viewMode}
              onChange={(mode) =>
                setConfig((p) => ({
                  ...p,
                  viewMode: mode,
                  isAnimated: mode === "exterior" ? p.isAnimated : false,
                }))
              }
            />
          </div>
        )}
      </div>
    </div>
    </>
  );
}
