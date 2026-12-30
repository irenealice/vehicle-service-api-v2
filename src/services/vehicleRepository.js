const path = require('path');
const { readJsonArray } = require('../utils/jsonStore');

// Integration point: this reads the EXISTING Vehicle module's data.
// Override VEHICLES_FILE if your project stores vehicles somewhere else.
const VEHICLES_FILE =
  process.env.VEHICLES_FILE ||
  path.join(__dirname, '..', '..', 'data', 'vehicles.json');

async function findVehicleById(vehicleId) {
  const vehicles = await readJsonArray(VEHICLES_FILE);
  return vehicles.find(vehicle => vehicle.vehicleId === vehicleId) || null;
}

module.exports = { findVehicleById, VEHICLES_FILE };
