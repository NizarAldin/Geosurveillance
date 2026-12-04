"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import mapboxgl from "mapbox-gl";
import type { PetaProject, PetaTitik } from "../lib/types";

const INDONESIA_CENTER: [number, number] = [118.0, -2.5];
const INDONESIA_ZOOM = 4.3;

const COLOR = { tinggi: "#bb0112", sedang: "#f97316", rendah: "#eab308", terkendali: "#15803d" } as const;

export type MapLayerOptions = {
  lighting?: "dawn" | "day" | "dusk" | "night";
  theme?: "default" | "faded" | "mono" | "ocean";
  satellite?: boolean;
  labels?: boolean;
  poi?: boolean;
};

export type GeoMapHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
  flyTo: (lat: number, lng: number, zoom?: number) => void;
};

type Props = {
  titik: PetaTitik[];
  projects: PetaProject[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
  onMapClick?: (lat: number, lng: number) => void;
  pickCenter?: { lat: number; lng: number; radiusKm?: number | null } | null;
  layerOptions?: MapLayerOptions;
  hideDetails?: boolean;
  className?: string;
  ref?: Ref<GeoMapHandle>;
};

const SOURCE_RADIUS = "geo-radius-source";
const LAYER_THEME_TINT = "geo-theme-tint";
const LAYER_LIGHTING_TINT = "geo-lighting-tint";
const LAYER_RADIUS_FILL = "geo-radius-fill";
const LAYER_RADIUS_LINE = "geo-radius-line";
const SOURCE_CASES = "geo-cases-source";
const LAYER_CASES_HALO = "geo-cases-halo";
const LAYER_CASES_CIRCLE = "geo-cases-circle";
const SOURCE_PICK = "geo-pick-source";
const LAYER_PICK_CIRCLE = "geo-pick-circle";
const LAYER_PICK_CENTER = "geo-pick-center";

function getMapboxToken(): string {
  return (process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "").trim();
}

function buildFallbackRasterStyle(opts: MapLayerOptions): mapboxgl.StyleSpecification {
  const isDark = opts.lighting === "night" || opts.lighting === "dusk";
  let tileUrl = "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png";
  let attribution = "&copy; OpenStreetMap contributors &copy; CARTO";

  if (opts.satellite) {
    tileUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
    attribution = "&copy; Esri &mdash; World Imagery";
  } else if (isDark) {
    tileUrl = "https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png";
  } else if (opts.theme === "mono" || opts.theme === "faded") {
    tileUrl = "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png";
  }

  return {
    version: 8,
    sources: {
      "raster-tiles": {
        type: "raster",
        tiles: [tileUrl],
        tileSize: 256,
        attribution,
      },
    },
    layers: [
      {
        id: "raster-base",
        type: "raster",
        source: "raster-tiles",
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  };
}

function resolveStyle(opts: MapLayerOptions): string | mapboxgl.StyleSpecification {
  const token = getMapboxToken();
  if (!token) {
    return buildFallbackRasterStyle(opts);
  }
  if (opts.satellite) {
    return "mapbox://styles/mapbox/satellite-streets-v12";
  }
  if (opts.lighting === "night" || opts.lighting === "dusk") {
    return "mapbox://styles/mapbox/dark-v11";
  }
  if (opts.theme === "mono" || opts.theme === "faded") {
    return "mapbox://styles/mapbox/light-v11";
  }
  if (opts.theme === "ocean") {
    return "mapbox://styles/mapbox/outdoors-v12";
  }
  return "mapbox://styles/mapbox/streets-v12";
}

function applyThemeAndLighting(map: mapboxgl.Map, opts: MapLayerOptions) {
  const theme = opts.theme ?? "default";
  const lighting = opts.lighting ?? "day";
  const isSat = Boolean(opts.satellite);

  // Raster base adjustments (CARTO / Esri fallback)
  if (map.getLayer("raster-base")) {
    let saturation = 0;
    let contrast = 0;
    if (!isSat) {
      if (theme === "mono") {
        saturation = -1;
        contrast = 0.14;
      } else if (theme === "faded") {
        saturation = -0.68;
        contrast = -0.14;
      } else if (theme === "ocean") {
        saturation = 0.25;
        contrast = 0.05;
      }
    }
    const bMin = lighting === "dusk" ? 0.08 : lighting === "dawn" ? 0.04 : 0;
    const bMax =
      lighting === "night" ? 0.8 : lighting === "dusk" ? 0.92 : lighting === "dawn" ? 0.96 : 1;

    map.setPaintProperty("raster-base", "raster-saturation", saturation);
    map.setPaintProperty("raster-base", "raster-contrast", contrast);
    map.setPaintProperty("raster-base", "raster-brightness-min", bMin);
    map.setPaintProperty("raster-base", "raster-brightness-max", bMax);
  }

  // Vector style adjustments for Faded (#0E7490, #475569, #64748B) when Mapbox token is active
  if (getMapboxToken() && !isSat && theme === "faded") {
    const isDark = lighting === "night" || lighting === "dusk";
    const style = map.getStyle();
    for (const lyr of style?.layers ?? []) {
      if (lyr.id.startsWith("geo-")) continue;
      if (lyr.type === "background") {
        map.setPaintProperty(lyr.id, "background-color", isDark ? "#475569" : "#64748B");
      } else if (lyr.type === "fill" && lyr.id.includes("water")) {
        map.setPaintProperty(lyr.id, "fill-color", "#0E7490");
      } else if (lyr.type === "line" && lyr.id.includes("road")) {
        map.setPaintProperty(lyr.id, "line-color", "#475569");
      }
    }
  }

  const beforeId = map.getLayer(LAYER_RADIUS_FILL) ? LAYER_RADIUS_FILL : undefined;

  const themeColor =
    !isSat && theme === "faded"
      ? "#0E7490"
      : !isSat && theme === "ocean"
        ? "#0ea5e9"
        : "#000000";
  const themeOpacity = !isSat && theme === "faded" ? 0.18 : !isSat && theme === "ocean" ? 0.14 : 0;

  if (!map.getLayer(LAYER_THEME_TINT)) {
    map.addLayer(
      {
        id: LAYER_THEME_TINT,
        type: "background",
        paint: { "background-color": themeColor, "background-opacity": themeOpacity },
      },
      beforeId,
    );
  } else {
    map.setPaintProperty(LAYER_THEME_TINT, "background-color", themeColor);
    map.setPaintProperty(LAYER_THEME_TINT, "background-opacity", themeOpacity);
  }

  const lightingColor =
    lighting === "dawn"
      ? "#f59e0b"
      : lighting === "dusk"
        ? "#6366f1"
        : lighting === "night"
          ? "#020617"
          : "#000000";
  const lightingOpacity =
    lighting === "dawn" ? 0.18 : lighting === "dusk" ? 0.25 : lighting === "night" ? 0.22 : 0;

  if (!map.getLayer(LAYER_LIGHTING_TINT)) {
    map.addLayer(
      {
        id: LAYER_LIGHTING_TINT,
        type: "background",
        paint: { "background-color": lightingColor, "background-opacity": lightingOpacity },
      },
      beforeId,
    );
  } else {
    map.setPaintProperty(LAYER_LIGHTING_TINT, "background-color", lightingColor);
    map.setPaintProperty(LAYER_LIGHTING_TINT, "background-opacity", lightingOpacity);
  }
}

function createCircleRing(lat: number, lng: number, radiusKm: number, steps = 64): number[][] {
  const coords: number[][] = [];
  const earthRadiusKm = 6371;
  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  const d = radiusKm / earthRadiusKm;

  for (let i = 0; i <= steps; i++) {
    const bearing = (i * 2 * Math.PI) / steps;
    const pLat = Math.asin(
      Math.sin(latRad) * Math.cos(d) + Math.cos(latRad) * Math.sin(d) * Math.cos(bearing),
    );
    const pLng =
      lngRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(d) * Math.cos(latRad),
        Math.cos(d) - Math.sin(latRad) * Math.sin(pLat),
      );
    coords.push([(pLng * 180) / Math.PI, (pLat * 180) / Math.PI]);
  }
  return coords;
}

function buildRadiusGeoJSON(projects: PetaProject[]): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];
  for (const p of projects) {
    if (p.pusat_latitude == null || p.pusat_longitude == null || p.radius_km == null || p.radius_km <= 0) {
      continue;
    }
    features.push({
      type: "Feature",
      properties: { id: p.id, nama: p.nama, radius_km: p.radius_km },
      geometry: {
        type: "Polygon",
        coordinates: [createCircleRing(p.pusat_latitude, p.pusat_longitude, p.radius_km)],
      },
    });
  }
  return { type: "FeatureCollection", features };
}

function buildCasesGeoJSON(titik: PetaTitik[], selectedId: number | null): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: titik.map((t) => ({
      type: "Feature",
      id: t.id,
      properties: {
        id: t.id,
        project_id: t.project_id,
        wilayah: t.wilayah,
        jumlah_kasus: t.jumlah_kasus,
        tingkat: t.tingkat,
        hasil_penyebaran: t.hasil_penyebaran,
        is_terkendali: Boolean(t.is_terkendali),
        kategori: t.kategori ?? "penyakit",
        jenis: t.jenis ?? "",
        kabupaten_kota: t.kabupaten_kota ?? "",
        provinsi: t.provinsi ?? "",
        rec_peringatan: t.rekomendasi?.peringatan ?? "",
        rec_tindakan_json: JSON.stringify(t.rekomendasi?.tindakan ?? []),
        selected: t.id === selectedId,
      },
      geometry: {
        type: "Point",
        coordinates: [t.longitude, t.latitude],
      },
    })),
  };
}

function buildPickGeoJSON(
  pickCenter?: { lat: number; lng: number; radiusKm?: number | null } | null,
): { circle: GeoJSON.FeatureCollection; point: GeoJSON.FeatureCollection } {
  if (!pickCenter) {
    return {
      circle: { type: "FeatureCollection", features: [] },
      point: { type: "FeatureCollection", features: [] },
    };
  }
  const circleFeatures: GeoJSON.Feature[] =
    pickCenter.radiusKm && pickCenter.radiusKm > 0
      ? [
          {
            type: "Feature",
            properties: {},
            geometry: {
              type: "Polygon",
              coordinates: [createCircleRing(pickCenter.lat, pickCenter.lng, pickCenter.radiusKm)],
            },
          },
        ]
      : [];
  const pointFeatures: GeoJSON.Feature[] = [
    {
      type: "Feature",
      properties: {},
      geometry: {
        type: "Point",
        coordinates: [pickCenter.lng, pickCenter.lat],
      },
    },
  ];
  return {
    circle: { type: "FeatureCollection", features: circleFeatures },
    point: { type: "FeatureCollection", features: pointFeatures },
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildHoverHtml(props: Record<string, unknown>): string {
  const wilayah = escapeHtml(String(props.wilayah ?? "-"));
  const kab = String(props.kabupaten_kota ?? "").trim();
  const prov = String(props.provinsi ?? "").trim();
  const lokasi = [kab, prov].filter(Boolean).map(escapeHtml).join(", ");
  const kategori = String(props.kategori ?? "penyakit") === "bencana" ? "Bencana" : "Penyakit";
  const jenis = String(props.jenis ?? "").trim();
  const jenisLabel = jenis ? `${kategori} · ${escapeHtml(jenis)}` : kategori;
  const jumlah = Number(props.jumlah_kasus ?? 0).toLocaleString("id-ID");
  const satuan = kategori === "Bencana" ? "kejadian" : "kasus";
  const tingkat = String(props.tingkat ?? "rendah");
  const isTerkendali = Boolean(props.is_terkendali);
  const badgeColor = isTerkendali
    ? "#15803d"
    : tingkat === "tinggi"
      ? "#bb0112"
      : tingkat === "sedang"
        ? "#f97316"
        : "#ca8a04";
  const badgeLabel = isTerkendali
    ? "Terkendali"
    : tingkat === "tinggi"
      ? "Tinggi"
      : tingkat === "sedang"
        ? "Sedang"
        : "Rendah";

  const peringatan = String(props.rec_peringatan ?? "").trim();
  let tindakanList: string[] = [];
  try {
    const parsed = JSON.parse(String(props.rec_tindakan_json ?? "[]"));
    if (Array.isArray(parsed)) {
      tindakanList = parsed.map((x) => String(x)).filter(Boolean);
    }
  } catch {
    tindakanList = [];
  }

  const peringatanHtml = peringatan
    ? `<div style="display:flex;align-items:flex-start;gap:7px;padding:7px 9px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:11px;line-height:1.45;margin-bottom:7px;">
        <span style="flex-shrink:0;font-weight:700;">&#9888;</span>
        <span>${escapeHtml(peringatan)}</span>
      </div>`
    : "";

  const tindakanHtml = tindakanList
    .slice(0, 3)
    .map(
      (item) =>
        `<div style="display:flex;align-items:flex-start;gap:7px;font-size:11px;line-height:1.45;color:#1e293b;margin-bottom:5px;">
          <span style="flex-shrink:0;color:#15803d;font-weight:700;">&#10004;</span>
          <span>${escapeHtml(item)}</span>
        </div>`,
    )
    .join("");

  return `
    <div style="font-family:Inter,system-ui,sans-serif;min-width:250px;max-width:305px;padding:2px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#0b1c30;">
          <span style="color:#0e682f;">&#128737;</span>
          <span>Rekomendasi Tindakan Publik</span>
        </div>
        <span style="padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;color:#fff;background:${badgeColor};">${badgeLabel}</span>
      </div>
      ${peringatanHtml}
      ${tindakanHtml}
      <div style="margin-top:7px;padding-top:6px;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span style="font-size:11px;font-weight:600;color:#334155;">${wilayah}${lokasi ? ` · ${lokasi}` : ""}</span>
        <span style="font-size:11px;font-weight:700;color:${badgeColor};white-space:nowrap;">${jumlah} ${satuan}</span>
      </div>
      <div style="margin-top:3px;font-size:10px;color:#64748b;">${jenisLabel} · Klik titik untuk detail lengkap</div>
    </div>
  `;
}

export default function GeoMap({
  titik,
  projects,
  selectedId = null,
  onSelect,
  onMapClick,
  pickCenter = null,
  layerOptions = {},
  hideDetails = false,
  className,
  ref,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const hoverPopupRef = useRef<mapboxgl.Popup | null>(null);
  const onSelectRef = useRef(onSelect);
  const onMapClickRef = useRef(onMapClick);
  const hideDetailsRef = useRef(hideDetails);
  const latestDataRef = useRef({ titik, projects, selectedId, pickCenter, layerOptions });
  const fittedKey = useRef<string | null>(null);
  const styleSignatureRef = useRef<string>("");
  const [mapReady, setMapReady] = useState(false);

  const hasToken = Boolean(getMapboxToken());

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    hideDetailsRef.current = hideDetails;
  }, [hideDetails]);

  latestDataRef.current = { titik, projects, selectedId, pickCenter, layerOptions };

  function fitToData() {
    const map = mapRef.current;
    if (!map) return;
    const { titik: pts, projects: projs, pickCenter: pick } = latestDataRef.current;

    const bounds = new mapboxgl.LngLatBounds();
    let hasCoords = false;

    for (const t of pts) {
      bounds.extend([t.longitude, t.latitude]);
      hasCoords = true;
    }
    for (const p of projs) {
      if (p.pusat_latitude != null && p.pusat_longitude != null) {
        bounds.extend([p.pusat_longitude, p.pusat_latitude]);
        hasCoords = true;
      }
    }
    if (pick) {
      bounds.extend([pick.lng, pick.lat]);
      hasCoords = true;
    }

    if (!hasCoords) {
      map.flyTo({ center: INDONESIA_CENTER, zoom: INDONESIA_ZOOM, duration: 500 });
      return;
    }

    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    if (Math.abs(ne.lng - sw.lng) < 0.001 && Math.abs(ne.lat - sw.lat) < 0.001) {
      map.flyTo({ center: [ne.lng, ne.lat], zoom: 11, duration: 500 });
      return;
    }

    map.fitBounds(bounds, { padding: 64, maxZoom: 12, duration: 600 });
  }

  useImperativeHandle(ref, () => ({
    zoomIn: () => mapRef.current?.zoomIn({ duration: 250 }),
    zoomOut: () => mapRef.current?.zoomOut({ duration: 250 }),
    reset: fitToData,
    flyTo: (lat: number, lng: number, zoom = 12) => {
      mapRef.current?.flyTo({ center: [lng, lat], zoom, duration: 600 });
    },
  }));

  function syncSourcesAndLayers(map: mapboxgl.Map) {
    const { titik: pts, projects: projs, selectedId: selId, pickCenter: pick, layerOptions: opts } =
      latestDataRef.current;

    const showPoi = opts.poi !== false;

    applyThemeAndLighting(map, opts);

    const radiusData = buildRadiusGeoJSON(projs);
    const casesData = buildCasesGeoJSON(pts, selId ?? null);
    const pickData = buildPickGeoJSON(pick);

    const existingRadius = map.getSource(SOURCE_RADIUS) as mapboxgl.GeoJSONSource | undefined;
    if (existingRadius) {
      existingRadius.setData(radiusData);
    } else {
      map.addSource(SOURCE_RADIUS, { type: "geojson", data: radiusData });
      map.addLayer({
        id: LAYER_RADIUS_FILL,
        type: "fill",
        source: SOURCE_RADIUS,
        paint: {
          "fill-color": COLOR.tinggi,
          "fill-opacity": 0.07,
        },
      });
      map.addLayer({
        id: LAYER_RADIUS_LINE,
        type: "line",
        source: SOURCE_RADIUS,
        paint: {
          "line-color": COLOR.tinggi,
          "line-width": 1.5,
          "line-dasharray": [3, 3],
          "line-opacity": 0.75,
        },
      });
    }

    const existingCases = map.getSource(SOURCE_CASES) as mapboxgl.GeoJSONSource | undefined;
    if (existingCases) {
      existingCases.setData(casesData);
    } else {
      map.addSource(SOURCE_CASES, { type: "geojson", data: casesData });
      map.addLayer({
        id: LAYER_CASES_HALO,
        type: "circle",
        source: SOURCE_CASES,
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "selected"], true],
            17,
            ["==", ["get", "hasil_penyebaran"], true],
            13,
            0,
          ],
          "circle-color": "transparent",
          "circle-stroke-width": [
            "case",
            ["==", ["get", "selected"], true],
            3,
            ["==", ["get", "hasil_penyebaran"], true],
            2,
            0,
          ],
          "circle-stroke-color": [
            "case",
            ["==", ["get", "selected"], true],
            "#0b1c30",
            "#f97316",
          ],
          "circle-stroke-opacity": 0.85,
        },
      });
      map.addLayer({
        id: LAYER_CASES_CIRCLE,
        type: "circle",
        source: SOURCE_CASES,
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "jumlah_kasus"],
            1,
            6.5,
            50,
            9,
            125,
            12,
            200,
            15,
          ],
          "circle-color": [
            "case",
            ["==", ["get", "is_terkendali"], true],
            COLOR.terkendali,
            [
              "match",
              ["get", "tingkat"],
              "tinggi",
              COLOR.tinggi,
              "sedang",
              COLOR.sedang,
              COLOR.rendah,
            ],
          ],
          "circle-opacity": 0.94,
          "circle-stroke-width": [
            "case",
            ["==", ["get", "selected"], true],
            3,
            2,
          ],
          "circle-stroke-color": [
            "case",
            ["==", ["get", "selected"], true],
            "#0b1c30",
            "#ffffff",
          ],
        },
      });
    }

    // Pick center preview (used in Project Design Lokasi wizard)
    const existingPick = map.getSource(SOURCE_PICK) as mapboxgl.GeoJSONSource | undefined;
    const pickCircleSourceId = `${SOURCE_PICK}-circle`;
    const existingPickCircle = map.getSource(pickCircleSourceId) as mapboxgl.GeoJSONSource | undefined;

    if (existingPickCircle) {
      existingPickCircle.setData(pickData.circle);
    } else {
      map.addSource(pickCircleSourceId, { type: "geojson", data: pickData.circle });
      map.addLayer({
        id: LAYER_PICK_CIRCLE,
        type: "fill",
        source: pickCircleSourceId,
        paint: {
          "fill-color": "#0e682f",
          "fill-opacity": 0.14,
        },
      });
      map.addLayer({
        id: `${LAYER_PICK_CIRCLE}-line`,
        type: "line",
        source: pickCircleSourceId,
        paint: {
          "line-color": "#0e682f",
          "line-width": 2,
          "line-dasharray": [3, 2],
        },
      });
    }

    if (existingPick) {
      existingPick.setData(pickData.point);
    } else {
      map.addSource(SOURCE_PICK, { type: "geojson", data: pickData.point });
      map.addLayer({
        id: LAYER_PICK_CENTER,
        type: "circle",
        source: SOURCE_PICK,
        paint: {
          "circle-radius": 8,
          "circle-color": "#0e682f",
          "circle-stroke-width": 3,
          "circle-stroke-color": "#ffffff",
        },
      });
    }

    // Visibility toggles from LayerPanel
    const visibility = showPoi ? "visible" : "none";
    for (const layerId of [LAYER_RADIUS_FILL, LAYER_RADIUS_LINE, LAYER_CASES_HALO, LAYER_CASES_CIRCLE]) {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, "visibility", visibility);
      }
    }

    // Place labels toggle on Mapbox vector styles
    if (getMapboxToken() && opts.labels !== undefined) {
      const style = map.getStyle();
      for (const lyr of style?.layers ?? []) {
        if (lyr.type === "symbol" && (lyr.id.includes("label") || lyr.id.includes("place"))) {
          map.setLayoutProperty(lyr.id, "visibility", opts.labels ? "visible" : "none");
        }
      }
    }
  }

  // Initialize Mapbox GL JS once
  useEffect(() => {
    if (!container.current) return;
    let cancelled = false;

    const token = getMapboxToken();
    if (token) {
      mapboxgl.accessToken = token;
    }

    const initialStyle = resolveStyle(latestDataRef.current.layerOptions);
    styleSignatureRef.current = JSON.stringify({
      lighting: latestDataRef.current.layerOptions.lighting ?? "day",
      theme: latestDataRef.current.layerOptions.theme ?? "default",
      satellite: Boolean(latestDataRef.current.layerOptions.satellite),
    });

    const map = new mapboxgl.Map({
      container: container.current,
      style: initialStyle,
      center: INDONESIA_CENTER,
      zoom: INDONESIA_ZOOM,
      attributionControl: true,
    });

    const hoverPopup = new mapboxgl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 14,
      maxWidth: "330px",
    });

    mapRef.current = map;
    hoverPopupRef.current = hoverPopup;

    map.on("load", () => {
      if (cancelled) return;
      syncSourcesAndLayers(map);
      setMapReady(true);
    });

    map.on("style.load", () => {
      if (cancelled) return;
      syncSourcesAndLayers(map);
    });

    map.on("mouseenter", LAYER_CASES_CIRCLE, (e) => {
      if (hideDetailsRef.current) return;
      map.getCanvas().style.cursor = "pointer";
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      const coords = feature.geometry.coordinates as [number, number];
      const props = (feature.properties ?? {}) as Record<string, unknown>;
      hoverPopup.setLngLat(coords).setHTML(buildHoverHtml(props)).addTo(map);
    });

    map.on("mousemove", LAYER_CASES_CIRCLE, (e) => {
      if (hideDetailsRef.current) return;
      const feature = e.features?.[0];
      if (!feature || feature.geometry.type !== "Point") return;
      const coords = feature.geometry.coordinates as [number, number];
      const props = (feature.properties ?? {}) as Record<string, unknown>;
      hoverPopup.setLngLat(coords).setHTML(buildHoverHtml(props));
    });

    map.on("mouseleave", LAYER_CASES_CIRCLE, () => {
      map.getCanvas().style.cursor = onMapClickRef.current ? "crosshair" : "";
      hoverPopup.remove();
    });

    map.on("click", LAYER_CASES_CIRCLE, (e) => {
      if (hideDetailsRef.current) return;
      const feature = e.features?.[0];
      const id = Number(feature?.properties?.id);
      if (Number.isFinite(id) && id > 0) {
        onSelectRef.current?.(id);
      }
    });

    map.on("click", (e) => {
      if (!onMapClickRef.current) return;
      // Only trigger pick-location click if not clicking on an existing case dot
      const hits = map.getLayer(LAYER_CASES_CIRCLE)
        ? map.queryRenderedFeatures(e.point, { layers: [LAYER_CASES_CIRCLE] })
        : [];
      if (hits.length === 0) {
        onMapClickRef.current(Number(e.lngLat.lat.toFixed(5)), Number(e.lngLat.lng.toFixed(5)));
      }
    });

    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container.current);

    return () => {
      cancelled = true;
      observer.disconnect();
      hoverPopup.remove();
      map.remove();
      mapRef.current = null;
      hoverPopupRef.current = null;
      fittedKey.current = null;
      setMapReady(false);
    };
  }, []);

  // Update cursor when onMapClick changes
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    map.getCanvas().style.cursor = onMapClick ? "crosshair" : "";
  }, [mapReady, onMapClick]);

  // Handle LayerPanel style switches
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const nextSig = JSON.stringify({
      lighting: layerOptions.lighting ?? "day",
      theme: layerOptions.theme ?? "default",
      satellite: Boolean(layerOptions.satellite),
    });
    if (nextSig !== styleSignatureRef.current) {
      styleSignatureRef.current = nextSig;
      map.setStyle(resolveStyle(layerOptions));
    } else {
      syncSourcesAndLayers(map);
    }
  }, [mapReady, layerOptions]);

  // Update GeoJSON data whenever points, projects, pickCenter, or selection changes
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (!map.isStyleLoaded()) return;

    syncSourcesAndLayers(map);

    const key = `${titik.map((t) => `${t.id}:${t.tingkat}:${t.jumlah_kasus}`).join(",")}|${projects.map((p) => p.id).join(",")}|${pickCenter ? `${pickCenter.lat},${pickCenter.lng}` : ""}`;
    if (key !== fittedKey.current) {
      fittedKey.current = key;
      fitToData();
    }
  }, [mapReady, titik, projects, selectedId, pickCenter]);

  // Fly to selected case marker
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || selectedId == null) return;
    const target = titik.find((t) => t.id === selectedId);
    if (target) {
      map.flyTo({
        center: [target.longitude, target.latitude],
        zoom: Math.max(map.getZoom(), 11),
        duration: 600,
      });
    }
  }, [mapReady, selectedId, titik]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }} className={className}>
      <div ref={container} style={{ width: "100%", height: "100%" }} />
      {!hasToken ? (
        <div
          style={{
            position: "absolute",
            right: 12,
            bottom: 28,
            zIndex: 2,
            padding: "4px 10px",
            borderRadius: 6,
            background: "rgba(15, 23, 42, 0.78)",
            color: "#e2e8f0",
            fontSize: 10,
            pointerEvents: "none",
          }}
        >
          Mapbox GL · Set NEXT_PUBLIC_MAPBOX_TOKEN untuk style Mapbox penuh
        </div>
      ) : null}
    </div>
  );
}
