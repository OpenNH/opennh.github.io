// How much of a lot a building covers.
const FT = { house: 1200, duplex: 900 };
export const cover = (e, l) => e.park ? 0 : e.home === 'house' || e.home === 'duplex' ? (e.units * FT[e.home] * 2 / Math.min(e.stories, 3) + (e.shop || 0)) / (l.ac * 43560) : ((e.units || 0) * 1100 + (e.shop || 0) + (e.office || 0) + (e.ind || 0) + (e.rooms || 0) * 700 + (e.spaces || 0) * 330) / e.stories / (l.ac * 43560);
