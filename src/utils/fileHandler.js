const fs = require('fs').promises;
const path = require('path');

const dataPath = path.join(__dirname, '../data');

async function readData(filename) {
    const filePath = path.join(dataPath, filename);

    try {
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        throw error;
    }
}

async function writeData(filename, data) {
    const filePath = path.join(dataPath, filename);

    await fs.writeFile(
        filePath,
        JSON.stringify(data, null, 4)
    );
}

module.exports = {
    readData,
    writeData
};