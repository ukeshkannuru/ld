export const DEFAULT_RATES = {
  "Mini Truck": { base: 750, baseKm: 10, perKm: 12, perKg: 3, vehicle: 100 },
  "Tata 407": { base: 900, baseKm: 10, perKm: 15, perKg: 3.5, vehicle: 175 },
  "Pickup": { base: 650, baseKm: 10, perKm: 11, perKg: 2.5, vehicle: 80 },
  "6-Wheeler": { base: 1200, baseKm: 10, perKm: 20, perKg: 4, vehicle: 300 },
  "10-Wheeler": { base: 1700, baseKm: 10, perKm: 28, perKg: 5, vehicle: 450 },
  "Container": { base: 2300, baseKm: 10, perKm: 35, perKg: 6, vehicle: 650 }
};

export function fare(distance, weight, type, settings = {}) {
  const r = { ...DEFAULT_RATES[type] || DEFAULT_RATES["Mini Truck"], ...(settings.rates?.[type] || {}) };
  const d = Math.max(0, Number(distance) || 0);
  const w = Math.max(0, Number(weight) || 0);
  const baseKm = Number(r.baseKm ?? 10);
  const extraKm = Math.max(0, d - baseKm);
  const baseFare = Number(r.base || 0);
  const distanceCharge = extraKm * Number(r.perKm || 0);
  const weightCharge = w * Number(r.perKg || 0);
  const vehicleCharge = Number(r.vehicle || 0);
  const subtotal = baseFare + distanceCharge + weightCharge + vehicleCharge;
  const platformFee = settings.platformFee !== undefined
    ? Number(settings.platformFee)
    : subtotal * (Number(settings.platformRate ?? 2) / 100);
  const gst = (subtotal + platformFee) * (Number(settings.gstRate ?? 5) / 100);
  const total = Math.ceil(subtotal + platformFee + gst);

  return {
    distanceKm: Number(d.toFixed(2)),
    extraKm: Number(extraKm.toFixed(2)),
    baseKm,
    weightKg: w,
    truckType: type,
    baseFare: Number(baseFare.toFixed(2)),
    distanceCharge: Number(distanceCharge.toFixed(2)),
    weightCharge: Number(weightCharge.toFixed(2)),
    vehicleCharge: Number(vehicleCharge.toFixed(2)),
    platformFee: Number(platformFee.toFixed(2)),
    gst: Number(gst.toFixed(2)),
    platformRate: Number(settings.platformRate ?? 2),
    gstRate: Number(settings.gstRate ?? 5),
    perKm: Number(r.perKm || 0),
    perKg: Number(r.perKg || 0),
    subtotal: Number(subtotal.toFixed(2)),
    total
  };
}
