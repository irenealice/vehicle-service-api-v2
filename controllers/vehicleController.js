const {readData,writeData}=require('../utils/fileHandler');
require('../events/eventEmitter');

const editable=[
    'registrationNumber',
    'model',
    'fuelType',
    'odometer'
];

const fuelTypes=[
    'Petrol',
    'Diesel',
    'Electric',
    'Hybrid',
    'CNG'
];
// Normalize vehicle registration number
const normalize=number=>number.trim().toUpperCase();
// Validate vehicle details
function validateVehicle(body,creating){
    if (!body||typeof body!=='object'||Array.isArray(body)){
        return 'Send a vehicle as a JSON object';
    }
    const allowed=creating
        ? ['customerId', ...editable]
        : editable;

    const keys=Object.keys(body);
    if (keys.length===0){
        return 'Provide at least one vehicle field';
    }

    if (keys.some(key=>!allowed.includes(key))){
        return 'Only these fields are allowed: '+allowed.join(',');
    }

    for (const key of creating ? allowed : keys) {
        if (key==='odometer') {
            if (!Number.isFinite(body.odometer)||body.odometer<0){
                return 'Odometer must be a nonnegative number';
            }
        }
        else if(typeof body[key]!=='string'||!body[key].trim()){
            return key+'must be a nonempty string';
        }
    }

    if(keys.includes('fuelType') && !fuelTypes.includes(body.fuelType.trim())){
        return 'Invalid fuel type';
    }
}

// Generate unique vehicle ID
function nextVehicleId(vehicles) {
    let highest=0;
    for (const vehicle of vehicles){
        const id=vehicle.vehicleId;
        if (!/^V\d+$/.test(id)){
            throw new Error('Invalid stored vehicle ID');
        }
        highest = Math.max(highest, Number(id.slice(1)));
    }
    if (!Number.isSafeInteger(highest+1)){
        throw new Error('Vehicle ID out of range');
    }
    return 'V'+String(highest+1).padStart(3,'0');
}

// Check whether customer exists
async function customerExists(id){
    const customers=await readData('customers.json');
    return customers.some(c=>c.customerId===id);
}

// Common error response
function fail(res,status,message){
    return res.status(status).json({
        success:false,
        message:message
    });
}

// Register or update a vehicle
async function saveVehicle(req,res,creating){
    const problem=validateVehicle(req.body,creating);
    if (problem){
        return fail(res,400,problem);
    }
    const vehicles=await readData('vehicles.json');
    let vehicle;
    if (creating){
        const customerId=req.body.customerId.trim();
        if (!(await customerExists(customerId))){
            return fail(res,404,'Customer not found');
        }
        vehicle = {
            vehicleId:nextVehicleId(vehicles),
            customerId:customerId
        };

    } else{
        vehicle=vehicles.find(
            v=>v.vehicleId===req.params.id
        );

        if (!vehicle) {
            return fail(res, 404, 'Vehicle not found');
        }

        // Prevent decreasing odometer readings
        if (
            Object.hasOwn(req.body, 'odometer') &&
            req.body.odometer < vehicle.odometer
        ) {
            return fail(res, 409, 'Odometer cannot decrease');
        }
    }

    // Check for duplicate registration numbers
    if (Object.hasOwn(req.body, 'registrationNumber')) {
        const registration = normalize(
            req.body.registrationNumber
        );

        const taken = vehicles.some(v =>
            v.vehicleId !== vehicle.vehicleId &&
            normalize(v.registrationNumber) === registration
        );

        if (taken) {
            return fail(
                res,
                409,
                'Registration number already in use'
            );
        }

        vehicle.registrationNumber = registration;
    }

    if (Object.hasOwn(req.body, 'model')) {
        vehicle.model = req.body.model.trim();
    }

    if (Object.hasOwn(req.body, 'fuelType')) {
        vehicle.fuelType = req.body.fuelType.trim();
    }

    if (Object.hasOwn(req.body, 'odometer')) {
        vehicle.odometer = req.body.odometer;
    }

    if (creating) {
        vehicles.push(vehicle);
    }

    await writeData('vehicles.json', vehicles);

    return res.status(creating ? 201 : 200).json({
        success: true,
        message: creating
            ? 'Vehicle registered successfully'
            : 'Vehicle updated successfully',
        data: vehicle
    });
}

// Retrieve all vehicles
async function getAllVehicles(req, res) {
    const vehicles = await readData('vehicles.json');

    return res.status(200).json({
        success: true,
        message: 'Vehicles retrieved successfully',
        data: vehicles
    });
}

// Retrieve vehicle by ID
async function getVehicleById(req, res) {
    const vehicles = await readData('vehicles.json');

    const vehicle = vehicles.find(
        v => v.vehicleId === req.params.id
    );

    if (!vehicle) {
        return fail(res, 404, 'Vehicle not found');
    }

    return res.status(200).json({
        success: true,
        message: 'Vehicle found',
        data: vehicle
    });
}

// Retrieve vehicles belonging to a customer
async function getVehiclesByCustomer(req, res) {
    const { customerId } = req.params;

    if (!(await customerExists(customerId))) {
        return fail(res, 404, 'Customer not found');
    }

    const vehicles = await readData('vehicles.json');

    const owned = vehicles.filter(
        v => v.customerId === customerId
    );

    return res.status(200).json({
        success: true,
        message: 'Customer vehicles retrieved',
        data: owned
    });
}

// Process vehicle changes one at a time
let pending = Promise.resolve();

function queueSave(req, res, creating) {
    const result = pending.then(() =>
        saveVehicle(req, res, creating)
    );

    pending = result.catch(() => {});

    return result;
}

// Export controller functions
module.exports = {
    createVehicle: (req, res) => queueSave(req, res, true),
    getAllVehicles,
    getVehicleById,
    getVehiclesByCustomer,
    updateVehicle: (req, res) => queueSave(req, res, false)
};