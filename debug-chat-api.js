// Debug script to test the chat API flow
const axios = require('axios');

const API_PASSWORD = 'cmrs2024';
const POC_API_BASE = 'http://localhost:8502';
const BACKEND_API_BASE = 'http://localhost:3000/api/ama';

async function testPocApiDirectly() {
  console.log('🔍 Testing POC API directly...');
  
  try {
    // Test health endpoint
    const healthResponse = await axios.get(`${POC_API_BASE}/health`);
    console.log('✅ POC Health:', healthResponse.data);
    
    // Test chat endpoint
    const chatRequest = {
      question: 'What are the main sentiment trends?',
      history: [],
      model: 'gemini-2.5-pro',
      responseFormat: 'JSON',
      context: {
        filters: {
          dataset: '2025-06-25 Data (SC)',
          responseFormat: 'JSON',
          timeRange: 'all-time',
          sentiments: ['positive', 'neutral', 'negative'],
          categories: ['service', 'features', 'pricing', 'support'],
          products: ['cards', 'loans', 'savings', 'investment']
        }
      },
      tenantId: 'test-tenant',
      userId: 'test-user'
    };
    
    const chatResponse = await axios.post(`${POC_API_BASE}/api/chat`, chatRequest, {
      headers: {
        'Authorization': `Bearer ${API_PASSWORD}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ POC Chat Response:', JSON.stringify(chatResponse.data, null, 2));
    
  } catch (error) {
    console.error('❌ POC API Error:', error.response?.data || error.message);
  }
}

async function testBackendApi() {
  console.log('🔍 Testing Backend API...');
  
  try {
    // Test models endpoint
    const modelsResponse = await axios.get(`${BACKEND_API_BASE}/models`);
    console.log('✅ Backend Models:', modelsResponse.data);
    
    // Test datasets endpoint  
    const datasetsResponse = await axios.get(`${BACKEND_API_BASE}/datasets`);
    console.log('✅ Backend Datasets:', datasetsResponse.data);
    
    // Test chat endpoint
    const chatRequest = {
      question: 'What are the main sentiment trends?',
      history: [],
      model: 'GEMINI',
      responseFormat: 'JSON',
      context: {
        filters: {
          dataset: '2025-06-25 Data (SC)',
          responseFormat: 'JSON',
          timeRange: 'all-time',
          sentiments: ['positive', 'neutral', 'negative'],
          categories: ['service', 'features', 'pricing', 'support'],
          products: ['cards', 'loans', 'savings', 'investment']
        }
      }
    };
    
    const chatResponse = await axios.post(`${BACKEND_API_BASE}/chat`, chatRequest, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Backend Chat Response:', JSON.stringify(chatResponse.data, null, 2));
    
  } catch (error) {
    console.error('❌ Backend API Error:', error.response?.data || error.message);
  }
}

async function main() {
  console.log('🚀 Starting API Debug Tests...\n');
  
  await testPocApiDirectly();
  console.log('\n' + '='.repeat(50) + '\n');
  await testBackendApi();
  
  console.log('\n✨ Debug tests completed!');
}

main().catch(console.error);