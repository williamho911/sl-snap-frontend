// ResponseProcessor.ts - Handles different response formats from different models

export interface StandardResponse {
  success: boolean;
  data: {
    explanation: string | any;
    key_insights?: string[];
    findings?: any[];
    format_type?: string;
  };
  model: string;
  processingTime: number;
}

export interface GPT5NanoSection {
  type: 'header' | 'footer' | 'section_heading' | 'numbered_item' | 'bullet_list' | 'paragraph';
  content: any[];
}

export interface GPT5NanoFormatted {
  formatted: boolean;
  format_type: string;
  sections: GPT5NanoSection[];
  raw_text: string;
}

export interface ProcessedResponse {
  isGPT5Nano: boolean;
  isFormatted: boolean;
  content: GPT5NanoFormatted | string;
  keyInsights: string[];
  findings: any[];
  model: string;
  processingTime: number;
}

export class ResponseProcessor {
  
  /**
   * Main processor - determines response type and processes accordingly
   */
  static processResponse(response: StandardResponse): ProcessedResponse {
    console.log('🔄 Processing response:', response);
    console.log('🔄 Response data structure:', {
      hasData: !!response.data,
      dataType: typeof response.data,
      dataKeys: response.data ? Object.keys(response.data) : [],
      hasNestedData: !!(response.data as any)?.data,
      nestedDataKeys: (response.data as any)?.data ? Object.keys((response.data as any).data) : [],
      responseType: (response.data as any)?.type
    });
    
    const isGPT5Nano = response.model === 'gpt-5-nano' || response.model === 'gpt-5nano';
    const hasFormatType = response.data.format_type === 'gpt5_nano_rich';
    
    // Check if it's a properly formatted GPT-5 Nano response
    const isGPT5NanoFormatted = 
      isGPT5Nano &&
      hasFormatType &&
      typeof response.data.explanation === 'object' &&
      response.data.explanation !== null &&
      response.data.explanation.formatted === true &&
      response.data.explanation.format_type === 'gpt5_nano_rich' &&
      Array.isArray(response.data.explanation.sections);

    console.log('🤖 Model:', response.model);
    console.log('🏷️ Format type:', response.data.format_type);
    console.log('📊 Is GPT-5 Nano formatted:', isGPT5NanoFormatted);

    if (isGPT5NanoFormatted) {
      return this.processGPT5NanoResponse(response);
    } else {
      return this.processStandardResponse(response);
    }
  }

  /**
   * Process GPT-5 Nano formatted response
   */
  private static processGPT5NanoResponse(response: StandardResponse): ProcessedResponse {
    console.log('🎨 Processing GPT-5 Nano formatted response');
    
    const explanation = response.data.explanation as GPT5NanoFormatted;
    
    // Validate the structure
    if (!this.validateGPT5NanoStructure(explanation)) {
      console.warn('⚠️ Invalid GPT-5 Nano structure, falling back to standard processing');
      return this.processStandardResponse(response);
    }

    // Clean up :: patterns in all sections as backup
    const cleanupDoubleColons = (text: string): string => {
      if (!text) return text;
      return String(text)
        .replace(/::+/g, ':')
        .replace(/\s*::\s*/g, ': ')
        .replace(/([a-zA-Z])\s*::\s*/g, '$1: ')
        .replace(/\s*::\s*([a-zA-Z])/g, ' $1')
        .replace(/^::\s*/g, '')
        .replace(/\s*::$/g, '');
    };

    // Clean sections content
    const cleanedSections = explanation.sections.map(section => ({
      ...section,
      content: Array.isArray(section.content) 
        ? section.content.map(item => 
            typeof item === 'string' ? cleanupDoubleColons(item) : item
          )
        : [cleanupDoubleColons(String(section.content))]
    }));

    const cleanedExplanation = {
      ...explanation,
      sections: cleanedSections,
      raw_text: explanation.raw_text ? cleanupDoubleColons(explanation.raw_text) : explanation.raw_text
    };

    return {
      isGPT5Nano: true,
      isFormatted: true,
      content: cleanedExplanation,
      keyInsights: response.data.key_insights || [],
      findings: response.data.findings || [],
      model: response.model,
      processingTime: response.processingTime
    };
  }

  /**
   * Process standard response (all other models)
   */
  private static processStandardResponse(response: StandardResponse): ProcessedResponse {
    console.log('📝 Processing standard response');
    console.log('📝 Full response structure:', JSON.stringify(response, null, 2));
    
    let content: string;
    let findings: any[] = [];
    
    // Check if this is an enhanced chat response with final_answer_with_related_data or answer_complete
    if (response.data && 
        typeof response.data === 'object' && 
        ((response.data as any).type === 'final_answer_with_related_data' || 
         (response.data as any).type === 'answer_complete')) {
      
      const enhancedData = response.data as any;
      console.log('🔄 Detected enhanced chat response with related data');
      
      // Extract main content
      content = enhancedData.main_text || 'Enhanced analysis completed';
      
      // Extract related data for the expandable section
      if (enhancedData.data && Array.isArray(enhancedData.data)) {
        // Process each item in the data array
        const processedFindings = enhancedData.data.map(item => {
          // Handle object-based answer format (new Streamlit-style API)
          if (item.answer && typeof item.answer === 'object' && item.answer !== null) {
            const answerObj = item.answer as any;
            
            // Try multiple possible field names for the display text
            const displayText = answerObj.executive_summary || 
                               answerObj.insight || 
                               answerObj.headline || 
                               answerObj.summary ||
                               answerObj.trend || 
                               answerObj.main_text ||
                               answerObj.implication ||
                               'Analysis result';
            
            return {
              answer: displayText,
              UIDs: (item.UIDs || []).map((uid: any) => String(uid))
            };
          }
          
          // Check if the answer field contains a JSON string that needs parsing (legacy format)
          if (item.answer && typeof item.answer === 'string') {
            try {
              // First, try to clean and extract just the JSON part
              let jsonString = item.answer.trim();
              
              // Look for JSON object pattern that starts with {'answer': and ends with valid JSON
              const jsonMatch = jsonString.match(/\{'answer':\s*'[^']*(?:\\'[^']*)*',\s*'UIDs':\s*\[[^\]]*\]\}/);
              
              if (jsonMatch) {
                jsonString = jsonMatch[0];
                // Replace single quotes with double quotes for valid JSON
                jsonString = jsonString.replace(/'/g, '"');
                
                console.log('📊 Extracted JSON string:', jsonString.substring(0, 200) + '...');
                
                const parsedAnswer = JSON.parse(jsonString);
                if (parsedAnswer && parsedAnswer.answer && parsedAnswer.UIDs) {
                  return {
                    answer: parsedAnswer.answer,
                    UIDs: (parsedAnswer.UIDs || []).map((uid: any) => String(uid))
                  };
                }
              } else {
                // Fallback: try to extract UIDs from the string using regex
                const uidMatch = jsonString.match(/UIDs['"]\s*:\s*\[([^\]]+)\]/);
                if (uidMatch) {
                  const uidsString = uidMatch[1];
                  const uids = uidsString.split(',').map(uid => uid.trim().replace(/['"]/g, ''));
                  
                  // Extract a reasonable answer text (first part of the content)
                  const answerText = jsonString.substring(0, Math.min(500, jsonString.length)).replace(/[{}'"]/g, '');
                  
                  return {
                    answer: `Data analysis result (${uids.length} supporting records)`,
                    UIDs: uids.filter(uid => uid.length > 0)
                  };
                }
              }
            } catch (e) {
              console.log('📊 Failed to parse JSON in answer field:', e);
              console.log('📊 Raw answer field (first 200 chars):', item.answer.substring(0, 200));
              
              // Last fallback: try to extract UIDs using a more flexible regex
              const uidMatch = item.answer.match(/\[(\d+(?:\s*,\s*\d+)*)\]/);
              if (uidMatch) {
                const uids = uidMatch[1].split(',').map(uid => uid.trim());
                return {
                  answer: "Dataset analysis with supporting records",
                  UIDs: uids
                };
              }
              
              // If all parsing fails, return the original item
              return item;
            }
          }
          return item;
        });
        
        findings = processedFindings;
        console.log(`📊 Found ${findings.length} related data items (processed):`, findings);
        console.log(`📊 First item structure:`, findings[0]);
        console.log(`📊 UIDs in first item:`, findings[0]?.UIDs);

      // Handle segmentAnalysis array (triple-nested JSON strings)
      // Check both direct location and nested location for segmentAnalysis
      } else if ((enhancedData.segmentAnalysis && Array.isArray(enhancedData.segmentAnalysis)) ||
                (enhancedData.data && enhancedData.data.segmentAnalysis && Array.isArray(enhancedData.data.segmentAnalysis))) {
        
        // Get segmentAnalysis from the correct location
        const segmentAnalysisData = enhancedData.segmentAnalysis || enhancedData.data.segmentAnalysis;
        console.log('📊 Processing segmentAnalysis data:', segmentAnalysisData.length, 'segments');
        console.log('📊 SegmentAnalysis location:', enhancedData.segmentAnalysis ? 'direct' : 'nested');
        
        try {
          const processedSegments = segmentAnalysisData.flatMap(segment => {
            console.log('📊 Processing segment (first 200 chars):', segment.substring(0, 200));
            
            try {
              // First, try to fix the JSON structure if it's truncated
              let cleanedSegment = segment.trim();
              
              // Check if the segment ends properly - if not, try to fix it
              if (!cleanedSegment.endsWith(']')) {
                console.log('📊 Segment appears truncated, attempting to fix...');
                // Find the last valid closing bracket and truncate there
                const lastBracket = cleanedSegment.lastIndexOf('}');
                if (lastBracket > 0) {
                  cleanedSegment = cleanedSegment.substring(0, lastBracket + 1);
                  // Add proper closing brackets
                  cleanedSegment += '\n  }\n]"]';
                }
              }
              
              // Parse the outer array
              const outerParsed = JSON.parse(cleanedSegment);
              
              if (!Array.isArray(outerParsed) || outerParsed.length === 0) {
                console.log('📊 Outer parsed is not a valid array');
                return [];
              }
              
              // Get the inner JSON string
              let innerJsonString = outerParsed[0];
              
              // Clean up the JSON string - handle escaped quotes and unicode
              innerJsonString = innerJsonString
                .replace(/\\"/g, '"')  // Fix escaped quotes
                .replace(/\\\\/g, '\\')  // Fix escaped backslashes
                .replace(/\\n/g, '\n')  // Fix newlines
                .replace(/\\r/g, '\r')  // Fix carriage returns
                .replace(/\\t/g, '\t');  // Fix tabs
              
              console.log('📊 Cleaned inner JSON (first 300 chars):', innerJsonString.substring(0, 300));
              
              const innerParsed = JSON.parse(innerJsonString);
              
              if (!Array.isArray(innerParsed)) {
                console.log('📊 Inner parsed is not an array');
                return [];
              }
              
              return innerParsed.map(item => {
                if (item.answer && typeof item.answer === 'object' && item.answer !== null) {
                  const answerObj = item.answer;
                  
                  // Extract display text from answer object
                  const displayText = answerObj.executive_summary || 
                                     answerObj.insight || 
                                     answerObj.headline || 
                                     answerObj.summary ||
                                     answerObj.trend || 
                                     answerObj.main_text ||
                                     answerObj.implication ||
                                     'Analysis result';
                  
                  // Normalize UIDs to strings
                  const normalizedUIDs = Array.isArray(item.UIDs) ? 
                    item.UIDs.map((uid: any) => String(uid)) : [];
                  
                  console.log('📊 Processed item:', { 
                    answer: displayText.substring(0, 100) + '...', 
                    UIDs: normalizedUIDs 
                  });
                  
                  return {
                    answer: displayText,
                    UIDs: normalizedUIDs
                  };
                }
                return item;
              });
              
            } catch (segmentError) {
              console.error('📊 Error processing segment:', segmentError);
              console.error('📊 Segment content (first 500 chars):', segment.substring(0, 500));
              
              // Try regex-based extraction as final fallback
              try {
                console.log('📊 Attempting regex-based extraction...');
                
                // Extract fields from the escaped JSON string
                const summaryMatch = segment.match(/\\\"executive_summary\\\":\s*\\\"([^\\\"]+(?:\\\\.[^\\\"]*)*)\\\"/);
                const trendMatch = segment.match(/\\\"trend\\\":\s*\\\"([^\\\"]+(?:\\\\.[^\\\"]*)*)\\\"/);
                const insightMatch = segment.match(/\\\"insight\\\":\s*\\\"([^\\\"]+(?:\\\\.[^\\\"]*)*)\\\"/);
                const implicationMatch = segment.match(/\\\"implication\\\":\s*\\\"([^\\\"]+(?:\\\\.[^\\\"]*)*)\\\"/);
                
                // Extract UIDs using the correct pattern
                const uidsMatch = segment.match(/\\\"UIDs\\\":\s*\[([^\]]+)\]/);
                
                let displayText = 'Analysis result';
                let uids: string[] = [];
                
                // Get the best available text field
                if (summaryMatch) {
                  displayText = summaryMatch[1];
                } else if (trendMatch) {
                  displayText = trendMatch[1];
                } else if (insightMatch) {
                  displayText = insightMatch[1];
                } else if (implicationMatch) {
                  displayText = implicationMatch[1];
                }
                
                // Extract UIDs
                if (uidsMatch) {
                  const uidsString = uidsMatch[1];
                  const individualUIDs = uidsString.match(/\\\"([^\\\"]+)\\\"/g);
                  if (individualUIDs) {
                    uids = individualUIDs.map(uid => uid.replace(/\\\"/g, ''));
                  }
                }
                
                if (displayText !== 'Analysis result' && uids.length > 0) {
                  console.log('📊 Regex extraction successful:', { 
                    summary: displayText.substring(0, 100) + '...', 
                    uids 
                  });
                  
                  return [{
                    answer: displayText,
                    UIDs: uids
                  }];
                }
                
                console.log('📊 Regex extraction failed - no valid data found');
                console.log('📊 Summary match:', !!summaryMatch);
                console.log('📊 UIDs match:', !!uidsMatch);
                return [];
                
              } catch (fallbackError) {
                console.error('📊 Fallback parsing also failed:', fallbackError);
                return [];
              }
            }
          });
          
          findings = processedSegments.filter(item => item && item.answer && item.UIDs && item.UIDs.length > 0);
          console.log(`📊 Found ${findings.length} processed segment analysis items:`, findings);
          
        } catch (analysisError) {
          console.error('📊 Error processing segmentAnalysis:', analysisError);
          findings = [];
        }
      } else if (enhancedData.data) {
        console.log(`📊 Enhanced data is not array:`, typeof enhancedData.data, enhancedData.data);
      }
      
    } else {
      // Standard response processing
      if (typeof response.data.explanation === 'string') {
        content = response.data.explanation;
      } else if (response.data.explanation) {
        // If it's an object but not GPT-5 Nano format, check if it contains data
        const explObj = response.data.explanation;
        
        // Handle case where GPT-5 Nano might return JSON array directly in explanation
        if (Array.isArray(explObj)) {
          console.log('📊 Found array data in explanation:', explObj);
          findings = explObj;
          content = `Found ${explObj.length} related data items`;
        } else if (explObj && typeof explObj === 'object' && explObj.data && Array.isArray(explObj.data)) {
          console.log('📊 Found nested data in explanation:', explObj.data);
          findings = explObj.data;
          content = explObj.main_text || explObj.content || `Found ${explObj.data.length} related data items`;
        } else {
          content = JSON.stringify(explObj, null, 2);
        }
      } else {
        content = 'No content available';
      }
      
      // Also check if findings are already present
      if (findings.length === 0) {
        findings = response.data.findings || [];
      }
    }

    return {
      isGPT5Nano: response.model === 'gpt-5-nano' || response.model === 'gpt-5nano',
      isFormatted: false,
      content: content,
      keyInsights: response.data.key_insights || [],
      findings: findings,
      model: response.model,
      processingTime: response.processingTime
    };
  }

  /**
   * Validate GPT-5 Nano response structure
   */
  private static validateGPT5NanoStructure(explanation: any): explanation is GPT5NanoFormatted {
    if (!explanation || typeof explanation !== 'object') {
      console.log('❌ Not an object');
      return false;
    }

    if (!explanation.formatted || explanation.format_type !== 'gpt5_nano_rich') {
      console.log('❌ Not properly marked as formatted');
      return false;
    }

    if (!Array.isArray(explanation.sections)) {
      console.log('❌ Sections is not an array');
      return false;
    }

    if (explanation.sections.length === 0) {
      console.log('❌ No sections found');
      return false;
    }

    // Validate each section has required fields
    for (let i = 0; i < explanation.sections.length; i++) {
      const section = explanation.sections[i];
      if (!section.type || !section.content) {
        console.log(`❌ Section ${i} missing type or content:`, section);
        return false;
      }
    }

    console.log('✅ GPT-5 Nano structure is valid');
    return true;
  }

  /**
   * Extract preview text from GPT-5 Nano content (for notifications, etc.)
   */
  static extractPreview(processedResponse: ProcessedResponse, maxLength: number = 150): string {
    if (!processedResponse.isFormatted) {
      const content = processedResponse.content as string;
      return content.length > maxLength ? `${content.substring(0, maxLength)}...` : content;
    }

    const formatted = processedResponse.content as GPT5NanoFormatted;
    
    // Try to get header first
    const headerSection = formatted.sections.find(s => s.type === 'header');
    if (headerSection && headerSection.content.length > 0) {
      const headerText = headerSection.content[0];
      return headerText.length > maxLength ? `${headerText.substring(0, maxLength)}...` : headerText;
    }

    // Fall back to raw text
    const rawText = formatted.raw_text || 'GPT-5 Nano response';
    return rawText.length > maxLength ? `${rawText.substring(0, maxLength)}...` : rawText;
  }
}