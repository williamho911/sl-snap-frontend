// Simple debug script to check if thinking is working at all
const API_PASSWORD = 'cmrs2024';
const POC_API_BASE = 'http://localhost:8502';

async function debugThinking() {
  console.log('🔍 Debug: Testing basic thinking functionality...\n');
  
  try {
    // Test regular chat endpoint first
    console.log('1. Testing regular /api/chat endpoint...');
    const regularResponse = await fetch(`${POC_API_BASE}/api/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_PASSWORD}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        question: 'What insights can you find?',
        history: [],
        model: 'gemini-2.5-pro',
        responseFormat: 'JSON',
        context: {
          filters: {
            dataset: '[Legacy] 2025-05-07 Data',
            responseFormat: 'JSON',
            timeRange: 'all-time'
          }
        },
        tenantId: 'test-tenant',
        userId: 'test-user'
      })
    });

    if (regularResponse.ok) {
      const data = await regularResponse.json();
      console.log('✅ Regular response received');
      console.log('🧠 Has thinking?', !!data.thinking);
      if (data.thinking) {
        console.log('💭 Thinking preview:', data.thinking.substring(0, 200) + '...');
      }
      console.log('💬 Answer preview:', JSON.stringify(data.answer).substring(0, 200) + '...');
    } else {
      console.log('❌ Regular API failed:', regularResponse.status);
    }

    console.log('\n2. Testing streaming /api/chat/stream endpoint...');
    
    // Test streaming endpoint
    const streamResponse = await fetch(`${POC_API_BASE}/api/chat/stream`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_PASSWORD}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        question: 'What insights can you find?',
        history: [],
        model: 'gemini-2.5-pro',
        responseFormat: 'JSON',
        context: {
          filters: {
            dataset: '[Legacy] 2025-05-07 Data',
            responseFormat: 'JSON',
            timeRange: 'all-time'
          }
        },
        tenantId: 'test-tenant',
        userId: 'test-user'
      })
    });

    if (!streamResponse.ok) {
      console.log('❌ Streaming API failed:', streamResponse.status);
      return;
    }

    const reader = streamResponse.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      console.log('❌ No reader available');
      return;
    }

    let buffer = '';
    let hasThinking = false;
    let hasResponse = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const chunk = JSON.parse(line.substring(6));
            
            if (chunk.type === 'thinking') {
              hasThinking = true;
              console.log(`🧠 Got thinking chunk: ${chunk.content?.length || 0} chars`);
            } else if (chunk.type === 'response') {
              hasResponse = true;
              console.log(`💬 Got response chunk: ${chunk.content?.length || 0} chars`);
            } else if (chunk.type === 'complete') {
              console.log(`✅ Stream completed`);
            }
          } catch (e) {
            console.log('⚠️ Parse error:', e.message);
          }
        }
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`   Thinking chunks received: ${hasThinking ? 'YES' : 'NO'}`);
    console.log(`   Response chunks received: ${hasResponse ? 'YES' : 'NO'}`);
    
  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }
}

debugThinking();