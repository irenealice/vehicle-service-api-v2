const{readData,writeData}=require('../utils/fileHandler');
require('../events/eventEmitter');
const fields=['name','phone','email'];

// Validate customer details
function validateCustomer(body){
    if (!body||typeof body!=='object'||Array.isArray(body)){
        return 'Send a customer as a JSON object';
    }
    if (Object.keys(body).some(key=>!fields.includes(key))) {
        return 'Only name, phone and email are allowed';
    }
    if (fields.some(key=>typeof body[key] !== 'string' || !body[key].trim())){
        return 'Name, phone and email are required';
    }
    if (!/^\+?[0-9]{7,15}$/.test(body.phone.trim())){
        return 'Invalid phone number';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
        return 'Invalid email address';
    }
}

// Generate a unique customer ID
function nextCustomerId(customers){
    let highest=0;
    for (const customer of customers){
        const id = customer.customerId;
        if (!/^C\d+$/.test(id)){
            throw new Error('Invalid stored customer ID');
        }
        highest=Math.max(highest,Number(id.slice(1)));
    }
    if (!Number.isSafeInteger(highest + 1)){
        throw new Error('Customer ID out of range');
    }
    return 'C'+String(highest+1).padStart(3,'0');
}

// Register a new customer
async function registerCustomer(req,res){
    const problem=validateCustomer(req.body);
    if (problem){
        return res.status(400).json({
            success: false,
            message: problem
        });
    }
    const customers=await readData('customers.json');
    const email=req.body.email.trim().toLowerCase();

    // Check for duplicate email
    if (customers.some(c=>c.email.trim().toLowerCase()===email)) {
        return res.status(409).json({
            success:false,
            message:'Email already registered'
        });
    }
    const customer={
        customerId: nextCustomerId(customers),
        name: req.body.name.trim(),
        phone: req.body.phone.trim(),
        email: email
    };
    customers.push(customer);
    await writeData('customers.json',customers);

    return res.status(201).json({
        success:true,
        message:'Customer registered successfully',
        data:customer
    });
}
// Retrieve customer by ID
async function getCustomerById(req,res){
    const customers=await readData('customers.json');
    const customer=customers.find(
        c=>c.customerId===req.params.id
    );
    if (!customer){
        return res.status(404).json({
            success:false,
            message:'Customer not found'
        });
    }

    return res.status(200).json({
        success:true,
        message:'Customer found',
        data:customer
    });
}

// Process registrations one at a time
let pending=Promise.resolve();

function createCustomer(req,res){
    const result = pending.then(()=>registerCustomer(req,res));
    pending = result.catch(()=>{});
    return result;
}
module.exports = {
    createCustomer,
    getCustomerById
};