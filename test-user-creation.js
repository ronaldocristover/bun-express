// Simple test script to test user creation
const BASE_URL = 'http://localhost:8888';

async function testUserCreation() {
  console.log('🧪 Testing user creation with validation...\n');

  // Test 1: Invalid request (missing fields)
  console.log('1. Testing with missing fields:');
  try {
    const response = await fetch(`${BASE_URL}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({})
    });
    
    const result = await response.json();
    console.log('Response:', JSON.stringify(result, null, 2));
    console.log('Status:', response.status);
  } catch (error) {
    console.log('Error:', error.message);
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Test 2: Invalid email format
  console.log('2. Testing with invalid email:');
  try {
    const response = await fetch(`${BASE_URL}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'invalid-email',
        name: 'Test User',
        password: 'Password123!'
      })
    });
    
    const result = await response.json();
    console.log('Response:', JSON.stringify(result, null, 2));
    console.log('Status:', response.status);
  } catch (error) {
    console.log('Error:', error.message);
  }

  console.log('\n' + '='.repeat(50) + '\n');

  // Test 3: Valid request
  console.log('3. Testing with valid data:');
  try {
    const response = await fetch(`${BASE_URL}/api/v1/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: `test${Date.now()}@example.com`,
        name: 'Test User',
        password: 'Password123!'
      })
    });
    
    const result = await response.json();
    console.log('Response:', JSON.stringify(result, null, 2));
    console.log('Status:', response.status);
  } catch (error) {
    console.log('Error:', error.message);
  }
}

// Run the test
testUserCreation().catch(console.error);