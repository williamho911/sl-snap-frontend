// Test script to verify real-time streaming thinking functionality
const API_PASSWORD = 'cmrs2024';
const POC_API_BASE = 'http://localhost:8502';

async function testStreamingThinking() {
  console.log('🌊 Testing Real-time Streaming Thinking Feature...\n');
  
  try {
    const chatRequest = {
      question: 'Analyze the sentiment patterns in this dataset step by step',
      history: [],
      model: 'gemini-2.5-pro',
      responseFormat: 'JSON',
      context: {
        filters: {
          dataset: '[Legacy] 2025-05-07 Data',
          responseFormat: 'JSON',
          timeRange: 'all-time',
          sentiments: ['positive', 'neutral', 'negative']
        }
      },
      tenantId: 'test-tenant',
      userId: 'test-user'
    };
    
    console.log('📤 Starting streaming request to POC API...');
    
    const response = await fetch(`${POC_API_BASE}/api/chat/stream`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_PASSWORD}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(chatRequest)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
      throw new Error('Response body is not readable');
    }

    let buffer = '';
    let thinkingChunks = 0;
    let responseChunks = 0;

    console.log('🌊 Starting to receive streaming chunks...\n');

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      
      // Keep the last incomplete line in the buffer
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const chunk = JSON.parse(line.substring(6));
            
            switch (chunk.type) {
              case 'status':
                console.log(`🔄 Status: ${chunk.message}`);
                if (chunk.dataset_rows) {
                  console.log(`📊 Dataset rows: ${chunk.dataset_rows}`);
                }
                break;
                
              case 'thinking':
                thinkingChunks++;
                console.log(`🧠 Thinking #${thinkingChunks} (${chunk.content?.length || 0} chars): ${chunk.content?.substring(0, 100)}...`);
                break;
                
              case 'response':
                responseChunks++;
                console.log(`💬 Response #${responseChunks}: ${chunk.content?.substring(0, 100)}...`);
                break;
                
              case 'complete':
                console.log(`\n✅ Streaming completed in ${chunk.processingTime}ms`);
                console.log(`📊 Total thinking chunks: ${thinkingChunks}`);
                console.log(`📊 Total response chunks: ${responseChunks}`);
                break;
                
              case 'error':
                console.error(`❌ Error: ${chunk.error}`);
                break;
            }
          } catch (parseError) {
            console.warn('⚠️  Failed to parse chunk:', parseError);
          }
        }
      }
    }
    
    console.log('\n🎉 Streaming test completed!');
    
  } catch (error) {
    console.error('❌ Streaming test failed:', error.message);
  }
}

testStreamingThinking();