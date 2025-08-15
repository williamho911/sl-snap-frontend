// Simple test script to verify both thinking and chat APIs work
const testThinkingAPI = async () => {
  try {
    console.log('🧠 Testing thinking API...')
    const thinkingResponse = await fetch('http://localhost:8502/api/thinking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer cmrs2024',
      },
      body: JSON.stringify({
        question: 'What are the main customer complaints about our mobile app?',
        history: [],
        model: 'gemini-2.5-pro',
        context: {
          filters: {
            dataset: '[Legacy] 2025-05-07 Data',
            responseFormat: 'json',
            timeRange: 'all-time',
            sentiments: ['positive', 'neutral', 'negative']
          }
        },
        tenantId: 'test-tenant',
        userId: 'test-user',
      }),
    })

    if (!thinkingResponse.ok) {
      console.error('❌ Thinking API failed:', thinkingResponse.status, thinkingResponse.statusText)
      return
    }

    const thinkingData = await thinkingResponse.json()
    console.log('✅ Thinking API success:', {
      success: thinkingData.success,
      hasThinking: !!thinkingData.thinking,
      thinkingLength: thinkingData.thinking?.length,
      processingTime: thinkingData.processingTime,
      model: thinkingData.model
    })

  } catch (error) {
    console.error('❌ Thinking API error:', error.message)
  }
}

const testChatAPI = async () => {
  try {
    console.log('💬 Testing chat API...')
    const chatResponse = await fetch('http://localhost:8502/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer cmrs2024',
      },
      body: JSON.stringify({
        question: 'What are the main customer complaints about our mobile app?',
        history: [],
        model: 'gemini-2.5-pro',
        responseFormat: 'json',
        context: {
          filters: {
            dataset: '[Legacy] 2025-05-07 Data',
            responseFormat: 'json',
            timeRange: 'all-time',
            sentiments: ['positive', 'neutral', 'negative']
          }
        },
        tenantId: 'test-tenant',
        userId: 'test-user',
      }),
    })

    if (!chatResponse.ok) {
      console.error('❌ Chat API failed:', chatResponse.status, chatResponse.statusText)
      return
    }

    const chatData = await chatResponse.json()
    console.log('✅ Chat API success:', {
      success: chatData.success,
      hasAnswer: !!chatData.answer,
      answerLength: JSON.stringify(chatData.answer)?.length,
      processingTime: chatData.processingTime,
      model: chatData.model
    })

  } catch (error) {
    console.error('❌ Chat API error:', error.message)
  }
}

// Run both tests
const runTests = async () => {
  console.log('🚀 Starting API tests...\n')
  
  await testThinkingAPI()
  console.log('\n')
  await testChatAPI()
  
  console.log('\n✨ API tests completed')
}

runTests()