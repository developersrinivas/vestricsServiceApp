"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";

const CANVAS_W = 1320;
const CANVAS_H = 2868;

const MK_W = 1022;
const MK_H = 2082;
const SC_L = (52 / MK_W) * 100;
const SC_T = (46 / MK_H) * 100;
const SC_W = (918 / MK_W) * 100;
const SC_H = (1990 / MK_H) * 100;
const SC_RX = (126 / 918) * 100;
const SC_RY = (126 / 1990) * 100;

const IPHONE_SIZES = [
  { label: "Custom", w: 1248, h: 2778 },
  { label: '6.9"', w: 1320, h: 2868 },
  { label: '6.5"', w: 1284, h: 2778 },
  { label: '6.3"', w: 1206, h: 2622 },
  { label: '6.1"', w: 1125, h: 2436 },
];

const IMAGE_PATHS = ["/mockup.png", "/app-icon.png"];
const imageCache = {};

const theme = {
  accent: "#007bff",
  accentSoft: "#d7ebff",
  accentDeep: "#0059b8",
  text: "#0f172a",
  muted: "#5b6b83",
  line: "#dbe7f4",
  shell: "#f7fbff",
};

const slides = [
  {
    slug: "hero",
    eyebrow: "Field service",
    title: ["Field work.", "In flow."],
    subtitle: "Keep tickets, contracts, and files ready before the next visit starts.",
    renderScreen: () => <HomeUi />,
    layout: "hero",
  },
  {
    slug: "contracts",
    eyebrow: "Service contracts",
    title: ["See every", "contract."],
    subtitle: "Spot active coverage, customer details, and dates in one glance.",
    renderScreen: () => <ContractsUi />,
    layout: "left",
  },
  {
    slug: "tickets",
    eyebrow: "Ticket details",
    title: ["Fix tickets", "faster."],
    subtitle: "Open the full job record with customer info, priority, and service history.",
    renderScreen: () => <TicketDetailsUi />,
    layout: "dark",
  },
  {
    slug: "attachments",
    eyebrow: "Attachments",
    title: ["Keep every", "file close."],
    subtitle: "Preview photos and documents on site without losing momentum.",
    renderScreen: () => <AttachmentUi />,
    layout: "right",
  },
  {
    slug: "summary",
    eyebrow: "Daily control",
    title: ["Your full day.", "Sorted."],
    subtitle: "A calm mobile workspace for service contracts, tickets, and handoff-ready files.",
    renderScreen: () => <SummaryUi />,
    layout: "summary",
  },
];

const DETAIL_SLIDES = slides.slice(1);

async function preloadAllImages() {
  await Promise.all(
    IMAGE_PATHS.map(async (path) => {
      if (imageCache[path]) {
        return;
      }

      const response = await fetch(path);
      const blob = await response.blob();
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });

      imageCache[path] = dataUrl;
    }),
  );
}

function img(path) {
  return imageCache[path] || path;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function downloadDataUrl(filename, dataUrl) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}

function resizeDataUrl(dataUrl, width, height) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = reject;
    image.src = dataUrl;
  });
}

function PreviewCard({ children }) {
  const hostRef = useRef(null);
  const [scale, setScale] = useState(0.2);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) {
      return undefined;
    }

    const observer = new ResizeObserver(([entry]) => {
      const nextScale = entry.contentRect.width / CANVAS_W;
      setScale(nextScale);
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      style={{
        padding: 20,
        borderRadius: 28,
        background: "rgba(255,255,255,0.82)",
        border: "1px solid rgba(15,23,42,0.08)",
        boxShadow: "0 24px 60px rgba(15,23,42,0.10)",
        backdropFilter: "blur(20px)",
      }}
    >
      <div
        ref={hostRef}
        style={{
          width: "100%",
          aspectRatio: `${CANVAS_W} / ${CANVAS_H}`,
          overflow: "hidden",
          borderRadius: 22,
          background: "#dfefff",
        }}
      >
        <div
          style={{
            width: CANVAS_W,
            height: CANVAS_H,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function PhoneFrame({ children, style }) {
  return (
    <div
      style={{
        position: "relative",
        width: 760,
        aspectRatio: `${MK_W} / ${MK_H}`,
        ...style,
      }}
    >
      <img
        src={img("/mockup.png")}
        alt=""
        draggable={false}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
      <div
        style={{
          position: "absolute",
          zIndex: 2,
          overflow: "hidden",
          left: `${SC_L}%`,
          top: `${SC_T}%`,
          width: `${SC_W}%`,
          height: `${SC_H}%`,
          borderRadius: `${SC_RX}% / ${SC_RY}%`,
          background: "#f8fbff",
        }}
      >
        {children}
      </div>
    </div>
  );
}

function SlideCaption({ eyebrow, title, subtitle, align = "left", inverse = false }) {
  const fg = inverse ? "#f8fbff" : theme.text;
  const muted = inverse ? "rgba(255,255,255,0.78)" : theme.muted;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "flex-start",
        textAlign: align,
        gap: 28,
        maxWidth: 540,
      }}
    >
      <div
        style={{
          fontSize: 36,
          lineHeight: 1,
          color: inverse ? "#9fd0ff" : theme.accent,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          fontWeight: 700,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          fontSize: 124,
          lineHeight: 0.92,
          letterSpacing: "-0.05em",
          color: fg,
          fontWeight: 800,
        }}
      >
        {title.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
      <div
        style={{
          fontSize: 42,
          lineHeight: 1.28,
          color: muted,
          maxWidth: 500,
        }}
      >
        {subtitle}
      </div>
    </div>
  );
}

function GradientOrb({ style, color = "rgba(0,123,255,0.18)" }) {
  return (
    <div
      style={{
        position: "absolute",
        borderRadius: "50%",
        background: color,
        filter: "blur(8px)",
        ...style,
      }}
    />
  );
}

function Pill({ children, inverse = false }) {
  return (
    <div
      style={{
        padding: "18px 28px",
        borderRadius: 999,
        background: inverse ? "rgba(255,255,255,0.12)" : "#ffffff",
        border: inverse ? "1px solid rgba(255,255,255,0.14)" : `1px solid ${theme.line}`,
        color: inverse ? "#f8fbff" : theme.text,
        fontSize: 28,
        fontWeight: 700,
      }}
    >
      {children}
    </div>
  );
}

function TopBar({ title, dark = false }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "30px 34px 22px",
        borderBottom: dark ? "1px solid rgba(255,255,255,0.08)" : `1px solid ${theme.line}`,
      }}
    >
      <div style={{ fontSize: 34, fontWeight: 800, color: dark ? "#f8fbff" : theme.text }}>{title}</div>
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 20,
          background: dark ? "rgba(255,255,255,0.08)" : "#f1f7ff",
          display: "grid",
          placeItems: "center",
          color: dark ? "#f8fbff" : theme.accent,
          fontSize: 30,
        }}
      >
        •••
      </div>
    </div>
  );
}

function HomeUi() {
  const tickets = [
    ["Pump calibration", "Open", "#ffedd5", "#c2410c"],
    ["Valve pressure alert", "High", "#dbeafe", "#1d4ed8"],
    ["Filter replacement", "Due", "#dcfce7", "#166534"],
  ];

  return (
    <div style={{ height: "100%", background: "linear-gradient(180deg, #f7fbff 0%, #eef6ff 100%)" }}>
      <TopBar title="Tickets" />
      <div style={{ padding: "28px 34px 18px", display: "flex", gap: 16 }}>
        {["Status", "Priority", "Due"].map((label, index) => (
          <div
            key={label}
            style={{
              padding: "16px 20px",
              borderRadius: 18,
              background: index === 0 ? theme.accent : "#ffffff",
              color: index === 0 ? "#ffffff" : theme.muted,
              fontSize: 24,
              fontWeight: 700,
              border: index === 0 ? "none" : `1px solid ${theme.line}`,
            }}
          >
            {label}
          </div>
        ))}
      </div>
      <div style={{ padding: "0 34px", display: "grid", gap: 18 }}>
        {tickets.map(([title, badge, bg, fg]) => (
          <div
            key={title}
            style={{
              padding: 26,
              borderRadius: 26,
              background: "#ffffff",
              border: `1px solid ${theme.line}`,
              boxShadow: "0 16px 30px rgba(0,123,255,0.08)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ fontSize: 28, color: theme.text, fontWeight: 800 }}>{title}</div>
              <div style={{ background: bg, color: fg, padding: "8px 14px", borderRadius: 999, fontWeight: 800, fontSize: 22 }}>
                {badge}
              </div>
            </div>
            <div style={{ fontSize: 22, color: theme.muted }}>Technician queue • Updated 2 min ago</div>
          </div>
        ))}
      </div>
      <div style={{ margin: "28px 34px 0", padding: 24, borderRadius: 26, background: "#0f172a", color: "#f8fbff" }}>
        <div style={{ fontSize: 22, color: "#9fb7d6", marginBottom: 10 }}>Today</div>
        <div style={{ fontSize: 28, fontWeight: 800 }}>14 open jobs ready to review</div>
      </div>
    </div>
  );
}

function ContractsUi() {
  return (
    <div style={{ height: "100%", background: "#f8fbff" }}>
      <TopBar title="Service Contracts" />
      <div style={{ padding: "28px 34px", display: "grid", gap: 18 }}>
        {[
          ["#SC-24018", "Active", "Acme Foods", "01 Jan 2026 - 31 Dec 2026"],
          ["#SC-24022", "Active", "North Plant", "12 Feb 2026 - 12 Feb 2027"],
          ["#SC-23991", "Closed", "Metro Lab", "03 Mar 2025 - 03 Mar 2026"],
        ].map(([id, status, customer, date]) => (
          <div
            key={id}
            style={{
              padding: 24,
              borderRadius: 24,
              background: "#ffffff",
              border: `1px solid ${theme.line}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ fontSize: 22, color: theme.muted, fontWeight: 800 }}>{id}</div>
              <div
                style={{
                  fontSize: 20,
                  padding: "8px 14px",
                  borderRadius: 999,
                  background: status === "Active" ? "#dcfce7" : "#e2e8f0",
                  color: status === "Active" ? "#166534" : "#475569",
                  fontWeight: 800,
                }}
              >
                {status}
              </div>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, color: theme.text }}>{customer}</div>
            <div style={{ fontSize: 22, color: theme.muted, marginTop: 10 }}>{date}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TicketDetailsUi() {
  const row = (label, value) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 24 }}>
      <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 22 }}>{label}</div>
      <div style={{ color: "#f8fbff", fontSize: 22, fontWeight: 700, textAlign: "right" }}>{value}</div>
    </div>
  );

  return (
    <div style={{ height: "100%", background: "linear-gradient(180deg, #0b1730 0%, #111f3f 100%)" }}>
      <TopBar title="Ticket Details" dark />
      <div style={{ padding: "28px 34px", display: "grid", gap: 18 }}>
        <div style={{ padding: 24, borderRadius: 24, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ color: "#9fd0ff", fontWeight: 800, fontSize: 20, letterSpacing: "0.08em", textTransform: "uppercase" }}>High priority</div>
          <div style={{ marginTop: 14, color: "#f8fbff", fontSize: 32, fontWeight: 800, lineHeight: 1.15 }}>
            Cooling unit pressure alarm
          </div>
        </div>
        <div style={{ padding: 24, borderRadius: 24, background: "rgba(255,255,255,0.04)", display: "grid", gap: 18 }}>
          {row("Customer", "Metro Diagnostics")}
          {row("Contact", "Ava Collins")}
          {row("Call ID", "10482")}
          {row("Item", "Pressure sensor kit")}
          {row("Address", "Plant 4, Dock C")}
        </div>
        <div style={{ padding: 24, borderRadius: 24, background: "rgba(0,123,255,0.18)", border: "1px solid rgba(159,208,255,0.20)" }}>
          <div style={{ color: "#dcecff", fontSize: 20, marginBottom: 8 }}>Next step</div>
          <div style={{ color: "#ffffff", fontSize: 28, fontWeight: 800 }}>Parts ready for same-day visit</div>
        </div>
      </div>
    </div>
  );
}

function AttachmentUi() {
  return (
    <div style={{ height: "100%", background: "#09111d", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "34px 34px 10px", color: "#f8fbff", fontSize: 28, fontWeight: 700 }}>Attachments</div>
      <div style={{ color: "rgba(255,255,255,0.62)", fontSize: 20, padding: "0 34px 18px" }}>Compressor_photo.jpg</div>
      <div
        style={{
          margin: "0 24px 24px",
          flex: 1,
          borderRadius: 34,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.08)",
          background: "linear-gradient(180deg, #28435d 0%, #111f2e 100%)",
          position: "relative",
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.32), transparent 26%)" }} />
        <div style={{ position: "absolute", inset: "14% 12%", borderRadius: 28, border: "3px solid rgba(255,255,255,0.18)" }} />
        <div style={{ position: "absolute", bottom: 26, left: 26, right: 26, display: "flex", gap: 14 }}>
          {["Zoom", "Share", "Attach"].map((item) => (
            <div
              key={item}
              style={{
                flex: 1,
                textAlign: "center",
                padding: "14px 0",
                borderRadius: 18,
                background: "rgba(255,255,255,0.08)",
                color: "#f8fbff",
                fontWeight: 700,
                fontSize: 20,
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SummaryUi() {
  return (
    <div style={{ height: "100%", background: "linear-gradient(180deg, #f5f9ff 0%, #edf5ff 100%)", padding: 34 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 26 }}>
        <img src={img("/app-icon.png")} alt="SapBos app icon" style={{ width: 92, height: 92, borderRadius: 24 }} />
        <div>
          <div style={{ fontSize: 22, color: theme.muted, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>SapBos</div>
          <div style={{ fontSize: 40, color: theme.text, fontWeight: 800 }}>Built for busy service teams</div>
        </div>
      </div>
      <div style={{ display: "grid", gap: 18 }}>
        {[
          ["Contracts ready", "Live status and coverage windows"],
          ["Tickets in motion", "Priority, address, and item details"],
          ["Attachments nearby", "Open files without slowing down"],
        ].map(([title, sub]) => (
          <div key={title} style={{ padding: 24, borderRadius: 24, background: "#ffffff", border: `1px solid ${theme.line}` }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: theme.text }}>{title}</div>
            <div style={{ marginTop: 10, fontSize: 22, color: theme.muted }}>{sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScreenshotSlide({ slide, index }) {
  const baseStyle = {
    width: CANVAS_W,
    height: CANVAS_H,
    position: "relative",
    overflow: "hidden",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  };

  if (slide.layout === "hero") {
    return (
      <div
        style={{
          ...baseStyle,
          background: "linear-gradient(180deg, #f6fbff 0%, #edf6ff 100%)",
        }}
      >
        <GradientOrb style={{ width: 460, height: 460, top: -40, right: -20 }} />
        <GradientOrb style={{ width: 340, height: 340, bottom: 360, left: -120 }} color="rgba(11,23,42,0.06)" />
        <div style={{ position: "absolute", inset: 0, padding: "130px 96px 0" }}>
          <SlideCaption eyebrow={slide.eyebrow} title={slide.title} subtitle={slide.subtitle} />
        </div>
        <PhoneFrame style={{ position: "absolute", left: "50%", bottom: -210, transform: "translateX(-50%)" }}>
          {slide.renderScreen()}
        </PhoneFrame>
      </div>
    );
  }

  if (slide.layout === "left") {
    return (
      <div style={{ ...baseStyle, background: "linear-gradient(180deg, #ffffff 0%, #f2f7fe 100%)" }}>
        <GradientOrb style={{ width: 380, height: 380, top: 120, right: -80 }} />
        <div style={{ position: "absolute", top: 180, left: 90 }}>
          <SlideCaption eyebrow={slide.eyebrow} title={slide.title} subtitle={slide.subtitle} />
        </div>
        <PhoneFrame style={{ position: "absolute", right: -60, bottom: 90, transform: "rotate(5deg)" }}>
          {slide.renderScreen()}
        </PhoneFrame>
      </div>
    );
  }

  if (slide.layout === "dark") {
    return (
      <div style={{ ...baseStyle, background: "linear-gradient(180deg, #07101f 0%, #111f3b 100%)" }}>
        <GradientOrb style={{ width: 440, height: 440, top: 80, right: -60 }} color="rgba(0,123,255,0.28)" />
        <GradientOrb style={{ width: 280, height: 280, bottom: 420, left: -40 }} color="rgba(255,255,255,0.06)" />
        <div style={{ position: "absolute", top: 170, right: 90 }}>
          <SlideCaption eyebrow={slide.eyebrow} title={slide.title} subtitle={slide.subtitle} align="right" inverse />
        </div>
        <PhoneFrame style={{ position: "absolute", left: -40, bottom: 120, transform: "rotate(-4deg)" }}>
          {slide.renderScreen()}
        </PhoneFrame>
      </div>
    );
  }

  if (slide.layout === "right") {
    return (
      <div style={{ ...baseStyle, background: "linear-gradient(180deg, #eef5ff 0%, #ddeafb 100%)" }}>
        <GradientOrb style={{ width: 460, height: 460, bottom: -60, right: -40 }} />
        <div style={{ position: "absolute", top: 200, left: 90 }}>
          <SlideCaption eyebrow={slide.eyebrow} title={slide.title} subtitle={slide.subtitle} />
        </div>
        <PhoneFrame style={{ position: "absolute", right: -40, bottom: 120, transform: "rotate(4deg)" }}>
          {slide.renderScreen()}
        </PhoneFrame>
      </div>
    );
  }

  return (
    <div style={{ ...baseStyle, background: "linear-gradient(180deg, #f8fbff 0%, #edf5ff 100%)" }}>
      <GradientOrb style={{ width: 500, height: 500, top: -120, left: -100 }} />
      <div style={{ position: "absolute", top: 140, left: 90, right: 90 }}>
        <SlideCaption eyebrow={slide.eyebrow} title={slide.title} subtitle={slide.subtitle} align="center" />
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, bottom: 160, display: "flex", justifyContent: "center", gap: 18, flexWrap: "wrap" }}>
        <Pill>Service contracts</Pill>
        <Pill>Ticket details</Pill>
        <Pill>Attachments</Pill>
        <Pill>Mobile workflow</Pill>
      </div>
      <div style={{ position: "absolute", left: 90, right: 90, bottom: 420 }}>
        {slide.renderScreen()}
      </div>
      <div style={{ position: "absolute", right: 90, top: 120 }}>
        <img src={img("/app-icon.png")} alt="SapBos icon" style={{ width: 110, height: 110, borderRadius: 28, boxShadow: "0 24px 40px rgba(0,123,255,0.18)" }} />
      </div>
    </div>
  );
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [selectedSize, setSelectedSize] = useState(IPHONE_SIZES[0].label);
  const [exporting, setExporting] = useState(false);
  const exportRefs = useRef({});

  useEffect(() => {
    preloadAllImages().then(() => setReady(true));
  }, []);

  const size = useMemo(
    () => IPHONE_SIZES.find((item) => item.label === selectedSize) || IPHONE_SIZES[0],
    [selectedSize],
  );

  const exportSlide = async (slide, index) => {
    const node = exportRefs.current[slide.slug];
    if (!node) {
      return;
    }

    node.style.left = "0px";
    node.style.top = "0px";
    node.style.opacity = "1";
    node.style.zIndex = "-1";

    try {
      const options = {
        width: CANVAS_W,
        height: CANVAS_H,
        pixelRatio: 1,
        cacheBust: true,
      };

      await toPng(node, options);
      const fullSize = await toPng(node, options);
      const resized = await resizeDataUrl(fullSize, size.w, size.h);
      const filename = `${String(index + 1).padStart(2, "0")}-${slide.slug}-${size.w}x${size.h}.png`;
      downloadDataUrl(filename, resized);
    } finally {
      node.style.left = "-9999px";
      node.style.top = "0px";
      node.style.opacity = "0";
      node.style.zIndex = "0";
    }
  };

  const exportAll = async () => {
    setExporting(true);
    try {
      for (const [index, slide] of slides.entries()) {
        await exportSlide(slide, index);
        await wait(300);
      }
    } finally {
      setExporting(false);
    }
  };

  const exportDetailSlides = async () => {
    setExporting(true);
    try {
      for (const slide of DETAIL_SLIDES) {
        const index = slides.findIndex((item) => item.slug === slide.slug);
        await exportSlide(slide, index);
        await wait(300);
      }
    } finally {
      setExporting(false);
    }
  };

  if (!ready) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <div style={{ fontSize: 18, color: theme.muted }}>Preparing screenshot assets...</div>
      </main>
    );
  }

  return (
    <main style={{ padding: 28 }}>
      <div
        style={{
          maxWidth: 1480,
          margin: "0 auto",
          display: "grid",
          gap: 24,
        }}
      >
        <section
          style={{
            padding: 28,
            borderRadius: 32,
            background: "rgba(255,255,255,0.78)",
            border: "1px solid rgba(15,23,42,0.08)",
            backdropFilter: "blur(22px)",
            boxShadow: "0 28px 80px rgba(15,23,42,0.10)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 14, letterSpacing: "0.12em", textTransform: "uppercase", color: theme.accent, fontWeight: 800 }}>App Store screenshots</div>
              <h1 style={{ margin: "10px 0 8px", fontSize: 42, lineHeight: 1.05 }}>SapBos clean/minimal screenshot set</h1>
              <div style={{ fontSize: 18, color: theme.muted, maxWidth: 720 }}>
                Five exportable iPhone slides focused on service contracts, tickets, and attachment access for field teams.
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <select
                value={selectedSize}
                onChange={(event) => setSelectedSize(event.target.value)}
                style={{
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: `1px solid ${theme.line}`,
                  background: "#ffffff",
                }}
              >
                {IPHONE_SIZES.map((option) => (
                  <option key={option.label} value={option.label}>
                    {option.label} ({option.w} x {option.h})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={exporting}
                onClick={exportDetailSlides}
                style={{
                  padding: "14px 22px",
                  borderRadius: 14,
                  border: `1px solid ${theme.line}`,
                  background: "#ffffff",
                  color: theme.text,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {exporting ? "Exporting..." : "Export 2-5"}
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={exportAll}
                style={{
                  padding: "14px 22px",
                  borderRadius: 14,
                  border: "none",
                  background: theme.accent,
                  color: "#ffffff",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {exporting ? "Exporting..." : "Export all"}
              </button>
            </div>
          </div>
        </section>

        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 20,
          }}
        >
          {slides.map((slide, index) => (
            <div key={slide.slug} style={{ display: "grid", gap: 12 }}>
              <PreviewCard>
                <ScreenshotSlide slide={slide} index={index} />
              </PreviewCard>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 14, color: theme.accent, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                    Slide {index + 1}
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{slide.title.join(" ")}</div>
                </div>
                <button
                  type="button"
                  onClick={() => exportSlide(slide, index)}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 12,
                    border: `1px solid ${theme.line}`,
                    background: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Export PNG
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>

      {slides.map((slide, index) => (
        <div
          key={slide.slug}
          ref={(node) => {
            exportRefs.current[slide.slug] = node;
          }}
          style={{
            position: "absolute",
            left: -9999,
            top: 0,
            width: CANVAS_W,
            height: CANVAS_H,
            opacity: 0,
            pointerEvents: "none",
          }}
        >
          <ScreenshotSlide slide={slide} index={index} />
        </div>
      ))}
    </main>
  );
}
