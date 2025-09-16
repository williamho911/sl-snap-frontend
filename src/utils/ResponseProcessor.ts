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
    
    const isGPT5Nano = response.model === 'gpt-5-nano';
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
    
    let content: string;
    
    if (typeof response.data.explanation === 'string') {
      content = response.data.explanation;
    } else if (response.data.explanation) {
      // If it's an object but not GPT-5 Nano format, stringify it
      content = JSON.stringify(response.data.explanation, null, 2);
    } else {
      content = 'No content available';
    }

    return {
      isGPT5Nano: response.model === 'gpt-5-nano',
      isFormatted: false,
      content: content,
      keyInsights: response.data.key_insights || [],
      findings: response.data.findings || [],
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