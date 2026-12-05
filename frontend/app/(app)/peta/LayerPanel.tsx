"use client";

/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import type { MapLayerOptions } from "../../_components/GeoMap";
import styles from "./peta.module.css";

const lighting = [
  { id: "dawn", label: "Dawn", icon: "/assets/light-dawn.svg" },
  { id: "day", label: "Day", icon: "/assets/light-day.svg" },
  { id: "dusk", label: "Dusk", icon: "/assets/light-dusk.svg" },
  { id: "night", label: "Night", icon: "/assets/light-night.svg" },
] as const;

const themes = [
  { id: "default", label: "Default", dots: ["#3b82f6", "#ffffff", "#34d399"] },
  { id: "faded", label: "Faded", dots: ["#64748b", "#475569", "#0e7490"] },
  { id: "mono", label: "Mono", dots: ["#cbd5e1", "#64748b", "#ffffff"] },
  { id: "ocean", label: "Ocean", dots: ["#22d3ee", "#0ea5e9", "#2563eb"] },
] as const;

const toggles = [
  { id: "satellite", label: "Satellite", icon: "/assets/toggle-satellite.svg" },
  { id: "labels", label: "Place Labels", icon: "/assets/toggle-labels.svg" },
  { id: "poi", label: "Hotspots / POI", icon: "/assets/toggle-poi.svg" },
] as const;

type Props = {
  value: Required<MapLayerOptions>;
  onChange: (next: Required<MapLayerOptions>) => void;
  style?: CSSProperties;
};

export default function LayerPanel({ value, onChange, style }: Props) {
  return (
    <aside className={styles.layerPanel} style={style}>
      <section className={styles.panelSection}>
        <h4 className={styles.panelHeading}>LIGHTING</h4>
        <div className={styles.lightGrid}>
          {lighting.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange({ ...value, lighting: item.id })}
              aria-pressed={value.lighting === item.id}
              className={`${styles.lightButton} ${value.lighting === item.id ? styles.lightButtonActive : ""}`}
            >
              <img src={item.icon} alt="" width={14} height={14} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={`${styles.panelSection} ${styles.panelDivider}`}>
        <h4 className={styles.panelHeading}>COLOR THEME</h4>
        <div className={styles.themeGrid}>
          {themes.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange({ ...value, theme: item.id })}
              aria-pressed={value.theme === item.id}
              className={`${styles.themeButton} ${value.theme === item.id ? styles.themeButtonActive : ""}`}
            >
              <span className={styles.dots}>
                {item.dots.map((color, index) => (
                  <span key={index} style={{ background: color }} />
                ))}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={`${styles.panelSection} ${styles.panelDividerDark}`}>
        <h4 className={styles.panelHeading}>VIEW TOGGLES</h4>
        <div className={styles.toggleList}>
          {toggles.map((item) => {
            const active = Boolean(value[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                role="switch"
                aria-checked={active}
                onClick={() => onChange({ ...value, [item.id]: !active })}
                className={styles.toggleRow}
              >
                <span className={styles.toggleLabel}>
                  <img src={item.icon} alt="" width={14} height={14} />
                  <span>{item.label}</span>
                </span>
                <span className={`${styles.track} ${active ? styles.trackOn : ""}`}>
                  <span className={styles.thumb} />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
