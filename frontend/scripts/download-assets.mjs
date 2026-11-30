// Downloads the Figma design assets into public/assets.
// Usage: npm run assets
// NOTE: the Figma asset links are temporary (7 days). If they have expired,
// re-export the layers from Figma and save them with the same file names.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const base = "https://www.figma.com/api/mcp/asset";
const prefixes = {
  account: "c13055f2-528c-4ae5-a16e-df7394837a97",
  projects: "d709a52a-8bf1-4bb1-9686-054c39fd4947",
  landing: "41b1bb62-3c38-48c8-ae78-63ee0b198a33",
  auth: "b97b960a-3a6a-477f-94c3-b1bb705ea7fb",
  dashboard: "896cf694-ac0c-4602-b1b1-ec2f026c1ad4",
  peta: "d9e410f3-810b-4690-bf77-04155bbdd068",
};

// [file name, prefix, remote file]
const assets = [
  // landing page
  ["logo.svg", "landing", "c4f50.svg"],
  ["topographic-base.png", "landing", "fa655.png"],
  ["map-frame.svg", "landing", "9d564.svg"],
  ["icon-phone.svg", "landing", "b4bc5.svg"],
  ["icon-step-1.svg", "landing", "953be.svg"],
  ["icon-step-2.svg", "landing", "694ef.svg"],
  ["icon-step-3.svg", "landing", "a5bb5.svg"],
  ["icon-badge.svg", "landing", "ee6e7.svg"],
  ["icon-map.svg", "landing", "27ca4.svg"],
  ["icon-arrow.svg", "landing", "3a883.svg"],
  // login + register
  ["auth-background.png", "auth", "8df0f.png"],
  // shared app shell (dashboard + peta)
  ["nav-home-active.svg", "dashboard", "5f848.svg"],
  ["nav-home.svg", "peta", "948c2.svg"],
  ["nav-map.svg", "dashboard", "4cdde.svg"],
  ["nav-map-active.svg", "peta", "cf911.svg"],
  ["nav-project.svg", "dashboard", "6c107.svg"],
  ["nav-logout.svg", "dashboard", "da2a6.svg"],
  ["avatar-user.svg", "dashboard", "466f6.svg"],
  ["icon-person.svg", "dashboard", "32fcb.svg"],
  ["section-icon.svg", "dashboard", "aa7a6.svg"],
  // dashboard
  ["dash-icon-layer.svg", "dashboard", "eb1e7.svg"],
  ["dash-icon-pin.svg", "dashboard", "24f35.svg"],
  ["stat-icon-total.svg", "dashboard", "80c10.svg"],
  ["stat-foot-check.svg", "dashboard", "d01b7.svg"],
  ["stat-icon-alert.svg", "dashboard", "49b6d.svg"],
  ["stat-foot-trend.svg", "dashboard", "98ef7.svg"],
  ["stat-icon-siaga.svg", "dashboard", "dac2f.svg"],
  ["stat-foot-shield.svg", "dashboard", "bf03a.svg"],
  ["stat-icon-aman.svg", "dashboard", "c3f9d.svg"],
  ["stat-foot-ok.svg", "dashboard", "70c9b.svg"],
  ["icon-people.svg", "dashboard", "4a9d9.svg"],
  ["map-landform.svg", "dashboard", "54f64.svg"],
  ["map-warning.svg", "dashboard", "5ff4f.svg"],
  ["map-pin-coords.svg", "dashboard", "dab8a.svg"],
  ["map-north.svg", "dashboard", "2aa5c.svg"],
  ["map-layers.svg", "dashboard", "f9dff.svg"],
  ["cat-icon-disease.svg", "dashboard", "92ded.svg"],
  ["cat-icon-disaster.svg", "dashboard", "1358e.svg"],
  ["icon-navigate-next.svg", "dashboard", "1d660.svg"],
  // peta
  ["icon-search.svg", "peta", "1c258.svg"],
  ["select-arrow.svg", "peta", "2ac00.svg"],
  ["table-icon-disease.svg", "peta", "fb1cb.svg"],
  ["map-ctrl-compass.svg", "peta", "8c42f.svg"],
  ["map-ctrl-plus.svg", "peta", "6b68f.svg"],
  ["map-ctrl-minus.svg", "peta", "d1ace.svg"],
  ["map-ctrl-layers.svg", "peta", "06f16.svg"],
  ["legend-icon.svg", "peta", "a3af4.svg"],
  ["popup-shield.svg", "peta", "8a213.svg"],
  ["popup-alert.svg", "peta", "b7560.svg"],
  ["popup-check.svg", "peta", "978a0.svg"],
  ["popup-medical.svg", "peta", "e4aef.svg"],
  ["sync-icon.svg", "peta", "e741b.svg"],
  ["fullscreen-icon.svg", "peta", "d0783.svg"],
  ["verified-icon.svg", "peta", "31df8.svg"],
  ["footer-logo-icon.svg", "peta", "8fc83.svg"],
  ["footer-bnpb.svg", "peta", "791a5.svg"],
  ["footer-kemenkes.svg", "peta", "32d98.svg"],
  ["footer-mail.svg", "peta", "80d64.svg"],
  ["scene-globe.svg", "peta", "2b95c.svg"],
  ["scene-3d.svg", "peta", "6eb09.svg"],
  ["scene-markers.svg", "peta", "bf9bf.svg"],
  ["scene-data.svg", "peta", "9881d.svg"],
  ["scene-wind.svg", "peta", "2315a.svg"],
  ["scene-nav.svg", "peta", "9e028.svg"],
  ["filter-chevron.svg", "peta", "358fd.svg"],
  ["light-dawn.svg", "peta", "c3ec4.svg"],
  ["light-day.svg", "peta", "10551.svg"],
  ["light-dusk.svg", "peta", "4f99e.svg"],
  ["light-night.svg", "peta", "615ec.svg"],
  ["toggle-satellite.svg", "peta", "c93c0.svg"],
  ["toggle-labels.svg", "peta", "08fdc.svg"],
  ["toggle-poi.svg", "peta", "52c32.svg"],
  ["nav-project-active.svg", "projects", "a6b9f.svg"],
  ["project-filter.svg", "projects", "814e6.svg"],
  ["project-search.svg", "projects", "2a3f5.svg"],
  ["project-more.svg", "projects", "2a0c7.svg"],
  ["project-clock.svg", "projects", "93aaf.svg"],
  ["project-person.svg", "projects", "b0cf3.svg"],
  ["avatar-placeholder.svg", "account", "30d0c.svg"],
  ["icon-pencil.svg", "account", "ee47e.svg"],
  ["icon-person-circle.svg", "account", "bd71c.svg"],
  ["icon-lock-chevron.svg", "account", "db589.svg"],
];

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "assets");
await mkdir(outDir, { recursive: true });

let failed = 0;
for (const [name, prefix, remote] of assets) {
  const res = await fetch(`${base}/${prefixes[prefix]}/${remote}`);
  if (!res.ok) {
    console.error(`x ${name} (HTTP ${res.status})`);
    failed++;
    continue;
  }
  await writeFile(join(outDir, name), Buffer.from(await res.arrayBuffer()));
  console.log(`ok ${name}`);
}
console.log(`${assets.length - failed}/${assets.length} downloaded`);
if (failed) process.exit(1);
