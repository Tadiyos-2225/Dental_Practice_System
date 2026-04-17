const { Client } = require('pg');
const dotenv = require('dotenv');
dotenv.config();

const passwords = [
    process.env.DB_PASS,
    'postgres',
    'admin',
    'password',
    'root',
    'Admin123!',
    'Admin123',
    'admin123',
    'test12345',
    'test_12345',
    process.env.DB_PASS.replace('"', ''), // Remove the quote
    ''
];

async function testConnection(password) {
    const client = new Client({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        user: process.env.DB_USER || 'postgres',
        password: password,
        database: process.env.DB_NAME || 'postgres', // Connect to default postgres DB first to check auth
    });

    try {
        await client.connect();
        console.log(`✅ Success with password: "${password}"`);
        await client.end();
        return true;
    } catch (err) {
        console.log(`❌ Failed with password: "${password}" - Error: ${err.message}`);
        return false;
    }
}

async function run() {
    for (const pw of passwords) {
        if (pw === undefined) continue;
        const success = await testConnection(pw);
        if (success) {
            console.log('\nFound working password!');
            process.exit(0);
        }
    }
    console.log('\nAll attempts failed.');
}

run();
