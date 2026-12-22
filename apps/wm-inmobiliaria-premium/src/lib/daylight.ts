export const seasons = {
  invierno: { label: "Invierno", dawn: 8, dusk: 18, arc: 65, height: 0.53 },
  verano: { label: "Verano", dawn: 6, dusk: 20.5, arc: 115, height: 0.92 },
};
export type Season = keyof typeof seasons;
const directions = ["norte", "noreste", "este", "sudeste", "sur", "sudoeste", "oeste", "noroeste"];

// Qualitative southern-hemisphere model. All views use the same coordinates and daylight interval.
export function sampleDay(hour: number, season: Season) {
  const { dawn, dusk, arc, height } = seasons[season];
  if (hour <= dawn || hour >= dusk) return null;
  const fraction = (hour - dawn) / (dusk - dawn);
  const angle = arc * (1 - 2 * fraction);
  const radians = (angle * Math.PI) / 180;
  return {
    season,
    x: Math.sin(radians),
    y: -Math.cos(radians),
    direction: directions[Math.round(angle / 45 + 8) % directions.length],
    shadow: 18 + 80 * (1 - height * Math.sin(fraction * Math.PI)),
  };
}

export type LotSun = ReturnType<typeof sampleDay>;
function trajectory(season: Season) {
  return Array.from({length: 61}, (_,i) => sampleDay(6 + i/4, season)).filter(s => s !== null);
}
export const paths = { invierno: trajectory("invierno"), verano: trajectory("verano") };
