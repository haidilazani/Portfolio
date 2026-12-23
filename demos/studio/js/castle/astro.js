// Real sky for Kuala Lumpur. Pure functions (no DOM) so they can be unit tested.
// The castle asks "where are the sun and moon right now, and how full is the moon?"
// and this answers from the date alone: no network, no data.

export const KL = { lat: 3.139, lon: 101.687 };
const RAD = Math.PI / 180;
const SYNODIC = 29.530588853; // days
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14); // a known new moon

/** Moon age as a fraction of the cycle: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonPhase(date = new Date()) {
  const days = (date.getTime() - NEW_MOON_REF) / 86400000;
  return (((days / SYNODIC) % 1) + 1) % 1;
}

/** Fraction of the disc that is lit, 0..1. */
export const moonIllumination = (phase) => (1 - Math.cos(phase * 2 * Math.PI)) / 2;

export function moonName(phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.03 || p > 0.97) return 'new moon';
  if (p < 0.22) return 'waxing crescent';
  if (p < 0.28) return 'first quarter';
  if (p < 0.47) return 'waxing gibbous';
  if (p < 0.53) return 'full moon';
  if (p < 0.72) return 'waning gibbous';
  if (p < 0.78) return 'last quarter';
  return 'waning crescent';
}

const dayOfYear = (d) => Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);

/** Sun declination in radians (good to about a degree, plenty for a painting). */
export function declination(date) {
  return 23.44 * RAD * Math.sin(((2 * Math.PI) / 365) * (284 + dayOfYear(date)));
}

/** True solar hour angle in radians: 0 at solar noon, negative in the morning. */
export function hourAngle(date, lon = KL.lon) {
  const n = dayOfYear(date);
  const b = ((2 * Math.PI) / 365) * (n - 81);
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const solar = utcHours + lon / 15 + eot / 60;
  return (((solar - 12) * 15 * RAD + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
}

/** sin(altitude) of a body at hour angle H and declination dec, seen from latitude lat. */
export function sinAltitude(H, dec, lat = KL.lat) {
  return Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(H);
}

/**
 * Put a body on the stage. The camera faces one way, so the real azimuth is squeezed into a
 * left-to-right arc: morning on the left, evening on the right, altitude kept honest.
 * Returns a unit vector (x right, y up, z into the screen).
 */
export function stageDir(H, sinAlt, squeeze = false) {
  let alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  // The camera looks level, so a moon overhead would sit off the top of the screen all night.
  // Squeeze its climb into the upper third of the frame (order and rise/set times stay real).
  if (squeeze && alt > 0) {
    alt = 22 * RAD * Math.tanh(alt / (38 * RAD));
    sinAlt = Math.sin(alt);
  }
  const c = Math.cos(alt);
  const hx = Math.sin(H) * 0.62;
  const len = Math.hypot(hx, 1);
  return [(hx / len) * c, sinAlt, (1 / len) * c];
}

/**
 * Everything the shader needs about the sky at a moment.
 * `hours` overrides the clock (0..24 solar-ish local hours) for the time-travel control.
 */
export function skyAt(date = new Date(), hours = null) {
  const d = hours == null ? date : new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0) + ((hours - 8 + 24) % 24) * 3600000);
  const dec = declination(d);
  const Hs = hourAngle(d);
  const phase = moonPhase(d);
  // The moon trails the sun by `phase` of a turn (full moon rises as the sun sets).
  const Hm = ((Hs - phase * 2 * Math.PI + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  const decMoon = dec * Math.cos(phase * 2 * Math.PI);
  const sunSin = sinAltitude(Hs, dec);
  const moonSin = sinAltitude(Hm, decMoon);
  return {
    sun: stageDir(Hs, sunSin),
    moon: stageDir(Hm, moonSin, true),
    sunAlt: Math.asin(sunSin) / RAD,
    moonAlt: Math.asin(moonSin) / RAD,
    phase,
    illumination: moonIllumination(phase),
    phaseName: moonName(phase),
    /** 0 deep night .. 1 full day, matching the shader's own curve. */
    day: smooth(-0.1, 0.22, sunSin),
    isNight: sunSin < -0.1,
  };
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** "Good evening"-style label from the sky itself, so dawn and dusk read right. */
export function skyWord(sky) {
  if (sky.day > 0.85) return 'day';
  if (sky.day > 0.15) return sky.sun[0] < 0 ? 'morning light' : 'golden hour';
  if (sky.sunAlt > -12) return sky.sun[0] < 0 ? 'first light' : 'dusk';
  return 'night';
}
