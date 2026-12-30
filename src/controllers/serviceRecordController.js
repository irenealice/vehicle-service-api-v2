const service = require('../services/serviceRecordService');

exports.create = async (req, res) => {
  const record = await service.createRecord(req.body);
  res.status(201).json({ success: true, data: record });
};
exports.getById = async (req, res) => {
  res.json({ success: true, data: await service.getRecord(req.params.id) });
};
exports.getByBooking = async (req, res) => {
  res.json({ success: true, data: await service.getByBooking(req.params.bookingId) });
};
exports.getVehicleHistory = async (req, res) => {
  res.json({ success: true, data: await service.getVehicleHistory(req.params.vehicleId) });
};
exports.update = async (req, res) => {
  res.json({ success: true, data: await service.updateRecord(req.params.id, req.body) });
};
