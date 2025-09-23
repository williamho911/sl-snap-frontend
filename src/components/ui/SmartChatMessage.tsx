import React from 'react';
import { ChevronRight } from 'lucide-react';
import { ResponseProcessor, ProcessedResponse } from '../../utils/ResponseProcessor';
import GPT5NanoRenderer from './GPT5NanoRenderer';
import type { GPT5NanoFormatted } from '../../utils/ResponseProcessor';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible';
import { DataTable } from '../../features/app/ama/components/data-table';

interface ChatMessageProps {
  message: {
    success: boolean;
    data: {
      explanation: string | any;
      key_insights?: string[];
      findings?: any[];
      format_type?: string;
    };
    model: string;
    processingTime: number;
    thinking?: string;
  };
  className?: string;
}

const SmartChatMessage: React.FC<ChatMessageProps> = ({ message, className = '' }) => {
  console.log('💬 SmartChatMessage received:', message);

  // Process the response using our smart processor
  const processedResponse: ProcessedResponse = ResponseProcessor.processResponse(message);

  console.log('🧠 Processed response:', processedResponse);

  // EMERGENCY :: cleanup - apply to all content regardless of format
  const emergencyCleanupDoubleColons = (text: string): string => {
    if (!text) return text;
    let cleaned = String(text);
    
    // Multiple aggressive passes
    cleaned = cleaned.replace(/::+/g, ':');
    cleaned = cleaned.replace(/\s*::\s*/g, ': ');
    cleaned = cleaned.replace(/([a-zA-Z])\s*::\s*/g, '$1: ');
    cleaned = cleaned.replace(/([a-zA-Z])\s*::\s*([a-zA-Z])/g, '$1: $2');
    cleaned = cleaned.replace(/^::\s*/g, '');
    cleaned = cleaned.replace(/\s*::$/g, '');
    cleaned = cleaned.replace(/Benefit Reduction::/g, 'Benefit Reduction:');
    cleaned = cleaned.replace(/Inconsistent Benefit Application::/g, 'Inconsistent Benefit Application:');
    cleaned = cleaned.replace(/Unfavorable Rates::/g, 'Unfavorable Rates:');
    cleaned = cleaned.replace(/Specific Violation::/g, 'Specific Violation:');
    cleaned = cleaned.replace(/Systemic Implication::/g, 'Systemic Implication:');
    
    return cleaned;
  };

  // Apply emergency cleanup to processed response
  if (processedResponse.isGPT5Nano && processedResponse.isFormatted) {
    const content = processedResponse.content as any;
    if (content && content.sections) {
      content.sections = content.sections.map((section: any) => ({
        ...section,
        content: Array.isArray(section.content) 
          ? section.content.map((item: any) => 
              typeof item === 'string' ? emergencyCleanupDoubleColons(item) : 
              typeof item === 'object' && item.text ? { ...item, text: emergencyCleanupDoubleColons(item.text) } : item
            )
          : [emergencyCleanupDoubleColons(String(section.content))]
      }));
    }
  }

  const renderContent = () => {
    if (processedResponse.isFormatted && processedResponse.isGPT5Nano) {
      // GPT-5 Nano rich formatting
      const content = processedResponse.content as GPT5NanoFormatted;
      return (
        <div className="gpt5-nano-message">
          <GPT5NanoRenderer sections={content.sections} />
        </div>
      );
    } else {
      // Standard formatting for all other models
      const content = (processedResponse.content as string).replace(/::/g, ':');
      return (
        <div className="standard-message">
          {processedResponse.isGPT5Nano && (
            <div className="mb-3">
              <span className="text-xs font-medium">
                GPT-5 Nano
              </span>
            </div>
          )}
          <div className="prose max-w-none">
            {content.includes('\n') || content.length > 200 ? (
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed p-4">
                {content}
              </pre>
            ) : (
              <p className="leading-relaxed">{content}</p>
            )}
          </div>
        </div>
      );
    }
  };

  const renderKeyInsights = () => {
    if (!processedResponse.keyInsights || processedResponse.keyInsights.length === 0) {
      return null;
    }

    return (
      <div className="mt-6 p-4 border rounded">
        <h4 className="font-semibold mb-3">
          Key Insights ({processedResponse.keyInsights.length})
        </h4>
        <div className="space-y-2">
          {processedResponse.keyInsights.slice(0, 3).map((insight, index) => (
            <div key={index} className="flex items-start">
              <span className="mr-3 mt-1">•</span>
              <p className="text-sm leading-relaxed">
                {insight.length > 200 ? `${insight.substring(0, 200)}...` : insight}
              </p>
            </div>
          ))}
          {processedResponse.keyInsights.length > 3 && (
            <p className="text-xs mt-2 italic">
              + {processedResponse.keyInsights.length - 3} more insights
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderTableData = () => {
    console.log('🔍 renderTableData - processedResponse.findings:', processedResponse.findings);
    console.log('🔍 renderTableData - findings type:', typeof processedResponse.findings);
    console.log('🔍 renderTableData - findings length:', processedResponse.findings?.length);
    
    if (!processedResponse.findings || processedResponse.findings.length === 0) {
      console.log('❌ No findings data to render');
      return null;
    }

    console.log('✅ Rendering findings data:', processedResponse.findings);
    return (
      <div className="mt-6">
        <Collapsible defaultOpen={false}>
          <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium py-2 group">
            <ChevronRight className="h-4 w-4 transition-transform group-data-[state=open]:rotate-90" />
            <span>Related data ({Array.isArray(processedResponse.findings) ? processedResponse.findings.length : 1} rows)</span>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-3">
              <div className="rounded-xl p-4 border">
                <DataTable 
                  data={processedResponse.findings} 
                  maxRows={20}
                  enableUIDLookup={true}
                  dataset="2025-05-07 Data"
                />
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    );
  };

  const renderMetadata = () => {
    return (
      <></>
    );
  };

  return (
    <div className={`chat-message ${className}`}>
      {/* Main content */}
      {renderContent()}
      
      {/* Key insights - only for non-GPT5Nano models */}
      {!processedResponse.isGPT5Nano && renderKeyInsights()}
      
      {/* Table data - same as other models */}
      {renderTableData()}
      
      
      {/* Metadata */}
      {renderMetadata()}
    </div>
  );
};

export default SmartChatMessage;