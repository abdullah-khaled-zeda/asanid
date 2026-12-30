// أسانيد — prayer times and qibla, computed locally. No network, no tracking.
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const sin = d => Math.sin(d * D2R), cos = d => Math.cos(d * D2R);
const tan = d => Math.tan(d * D2R);
const arcsin = x => R2D * Math.asin(x);
const arccos = x => R2D * Math.acos(x);
const arctan2 = (y, x) => R2D * Math.atan2(y, x);
const fixAngle = a => ((a % 360) + 360) % 360;
const fixHour = a => ((a % 24) + 24) % 24;

export const METHODS = {
  egypt: { name: "الهيئة المصرية العامة للمساحة", fajr: 19.5, isha: 17.5 },
  mwl: { name: "رابطة العالم الإسلامي", fajr: 18, isha: 17 },
  umm: { name: "أم القرى (مكة)", fajr: 18.5, isha: null, ishaMinutes: 90 },
  karachi: { name: "جامعة العلوم الإسلامية بكراتشي", fajr: 18, isha: 18 },
  isna: { name: "الجمعية الإسلامية لأمريكا الشمالية", fajr: 15, isha: 15 },
  dubai: { name: "الإمارات", fajr: 18.2, isha: 18.2 }
};

export const CITIES = [
  ["القاهرة", 30.0444, 31.2357], ["الإسكندرية", 31.2001, 29.9187], ["العاشر من رمضان", 30.2960, 31.7460],
  ["الزقازيق", 30.5877, 31.5020], ["المنصورة", 31.0409, 31.3785], ["أسيوط", 27.1809, 31.1837],
  ["مكة المكرمة", 21.4225, 39.8262], ["المدينة المنورة", 24.5247, 39.5692], ["الرياض", 24.7136, 46.6753],
  ["دبي", 25.2048, 55.2708], ["الدوحة", 25.2854, 51.5310], ["الكويت", 29.3759, 47.9774],
  ["عمّان", 31.9539, 35.9106], ["بيروت", 33.8938, 35.5018], ["بغداد", 33.3152, 44.3661],
  ["الخرطوم", 15.5007, 32.5599], ["تونس", 36.8065, 10.1815], ["الجزائر", 36.7538, 3.0588],
  ["الدار البيضاء", 33.5731, -7.5898], ["إستانبول", 41.0082, 28.9784], ["لندن", 51.5074, -0.1278],
  ["برلين", 52.52, 13.405], ["نيويورك", 40.7128, -74.006], ["تورونتو", 43.6532, -79.3832]
];

export function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

export function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour(arctan2(cos(e) * sin(L), cos(L)) / 15);
  const decl = arcsin(sin(e) * sin(L));
  const eqt = q / 15 - RA;
  return { decl, eqt: fixHour(eqt + 12) - 12 };
}

// altitude-based time (angle below horizon), dir = -1 before noon, +1 after
function angleTime(angle, t, lat, decl, dir) {
  const c = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
  if (c > 1 || c < -1) return NaN;
  return t + dir * arccos(c) / 15;
}

export function prayerTimes({ lat, lng, tz, date = new Date(), method = "egypt", asrFactor = 1 }) {
  const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { decl, eqt } = sunPosition(jd);
  const midDay = fixHour(12 - eqt);
  const M = METHODS[method] || METHODS.egypt;
  const dhuhr = midDay + tz - lng / 15;
  const sunrise = angleTime(0.833, midDay, lat, decl, -1) + tz - lng / 15;
  const sunset = angleTime(0.833, midDay, lat, decl, 1) + tz - lng / 15;
  const fajr = angleTime(M.fajr, midDay, lat, decl, -1) + tz - lng / 15;
  const asrAngle = -arctan2(1, asrFactor + tan(Math.abs(lat - decl)));
  const asr = angleTime(asrAngle, midDay, lat, decl, 1) + tz - lng / 15;
  let isha;
  if (M.ishaMinutes) isha = sunset + M.ishaMinutes / 60;
  else isha = angleTime(M.isha, midDay, lat, decl, 1) + tz - lng / 15;
  return { fajr, sunrise, dhuhr, asr, maghrib: sunset + 1 / 60, isha, midnight: sunset + 1 / 60 + (sunrise + 24 - (sunset + 1 / 60)) / 2 };
}

export function qiblaBearing(lat, lng) {
  const kLat = 21.4224779, kLng = 39.8251832;
  const dLng = kLng - lng;
  const y = sin(dLng), x = cos(lat) * tan(kLat) - sin(lat) * cos(dLng);
  return fixAngle(arctan2(y, x));
}

export const fmtTime = h => {
  if (!isFinite(h)) return "—";
  const t = fixHour(h);
  let hh = Math.floor(t), mm = Math.round((t - hh) * 60);
  if (mm === 60) { hh = (hh + 1) % 24; mm = 0; }
  const suffix = hh < 12 ? "ص" : "م";
  let h12 = hh % 12; if (h12 === 0) h12 = 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
};
