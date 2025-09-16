import React from 'react';
import { GPT5NanoSection } from '../../utils/ResponseProcessor';

interface GPT5NanoRendererProps {
  sections: GPT5NanoSection[];
  className?: string;
}

const GPT5NanoRenderer: React.FC<GPT5NanoRendererProps> = ({ 
  sections, 
  className = '' 
}) => {
  console.log('🎨 Rendering GPT-5 Nano content with', sections.length, 'sections');

  // Universal function to clean up :: patterns
  const cleanupDoubleColons = (text: string): string => {
    return String(text)
      .replace(/::+/g, ':') // Replace multiple :: with single :
      .replace(/\s*::\s*/g, ': ') // Replace :: with single : + space
      .replace(/::$/g, ':') // Replace trailing :: with single :
      .replace(/^::\s*/g, '') // Remove :: at start
      .replace(/\s*::$/g, '') // Remove :: at end
      .replace(/::\s/g, ': ') // Handle :: followed by space
      .replace(/\s::/g, ' :') // Handle space followed by ::
      .replace(/([a-zA-Z])::([a-zA-Z])/g, '$1: $2') // Handle text::text pattern
      .replace(/([a-zA-Z])::\s/g, '$1: ') // Handle text:: pattern
      .replace(/([a-zA-Z])::$/g, '$1:') // Handle text:: at end
  };

  const getIcon = (text: string): string => {
    const lowerText = text.toLowerCase();
    if (lowerText.includes('executive')) return '🎯';
    if (lowerText.includes('data')) return '📋';
    if (lowerText.includes('key') || lowerText.includes('observation')) return '🔍';
    if (lowerText.includes('implication') || lowerText.includes('recommendation') || lowerText.includes('conclusion')) return '📈';
    if (lowerText.includes('risk')) return '⚠️';
    if (lowerText.includes('strategic')) return '🎯';
    if (lowerText.includes('metric') || lowerText.includes('kpi')) return '📊';
    return '📌';
  };

  const renderSection = (section: GPT5NanoSection, index: number) => {
    if (!section || !section.type) {
      console.warn('Invalid section at index', index, ':', section);
      return null;
    }

    const content = Array.isArray(section.content) ? section.content : [section.content];

    switch (section.type) {
      case 'header':
        const headerContent = cleanupDoubleColons(content.join(' '));
          
        return (
          <div key={index} className="mb-6">
            <h1 className="text-2xl font-bold mb-3">
              Executive Summary
            </h1>
            <p className="text-lg leading-relaxed">
              {headerContent}
            </p>
          </div>
        );

      case 'footer':
        const footerContent = cleanupDoubleColons(content.join(' '));
          
        return (
          <div key={index} className="mt-8">
            <h3 className="text-lg font-bold mb-3">Key Recommendations</h3>
            <p className="leading-relaxed">
              {footerContent}
            </p>
          </div>
        );

      case 'section_heading':
        const headingText = cleanupDoubleColons(content[0] || '');

        return (
          <div key={index} className="mt-8 mb-4">
            <h2 className="text-xl font-bold">
              {headingText}
            </h2>
          </div>
        );

      case 'numbered_item':
        const item = content[0];
        let number = '1';
        let text = item;
        
        if (typeof item === 'object' && item.number && item.text) {
          number = item.number;
          text = item.text;
        }
        
        // Clean up :: in the text
        text = cleanupDoubleColons(text);
        
        return (
          <div key={index} className="mb-4 ml-6">
            <div className="flex items-start">
              <span className="font-bold mr-3 mt-1">{number}.</span>
              <div>
                <h3 className="font-bold text-base mb-2">{text}</h3>
              </div>
            </div>
          </div>
        );

      case 'bullet_list':
        return (
          <div key={index} className="my-4 ml-6">
            {content.map((bullet, bulletIndex) => {
              // Clean up :: in bullet text
              const cleanBullet = cleanupDoubleColons(bullet);
                
              return (
                <div key={bulletIndex} className="flex items-start mb-3">
                  <span className="mr-3 mt-1">•</span>
                  <p className="leading-relaxed m-0 flex-1">
                    {cleanBullet}
                  </p>
                </div>
              );
            })}
          </div>
        );

      case 'paragraph':
        return (
          <div key={index} className="my-4">
            {content.map((paragraph, pIndex) => {
              if (!paragraph) return null;
              
              // Apply simple text formatting without colors and aggressive :: cleanup
              let formattedText = cleanupDoubleColons(paragraph)
                // Apply formatting after cleanup
                .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold">$1</strong>')
                .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')

              // Highlight important keywords with just bold formatting
              const keywords = [
                'observations?:', 'implications?:', 'recommendations?:', 
                'short[\\s-]?term', 'medium[\\s-]?term', 'long[\\s-]?term', 
                'risks?:', 'conclusions?:', 'key themes?', 'strategic', 'kpis?'
              ];
              
              keywords.forEach(keyword => {
                const regex = new RegExp(`(${keyword})`, 'gi');
                formattedText = formattedText.replace(
                  regex, 
                  '<strong>$1</strong>'
                );
              });

              return (
                <p
                  key={pIndex}
                  className="mb-3 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: formattedText }}
                />
              );
            })}
          </div>
        );

      default:
        console.warn('Unknown section type:', section.type);
        return (
          <div key={index} className="my-4 p-4 border-l-4">
            <p className="font-medium">Unknown section type: {section.type}</p>
            <pre className="text-xs mt-2 overflow-x-auto">
              {JSON.stringify(section, null, 2)}
            </pre>
          </div>
        );
    }
  };

  return (
    <div className={`gpt5-nano-content max-w-none ${className}`}>
      <div className="space-y-2">
        {sections.map((section, index) => {
          // Apply final :: cleanup right before rendering
          const cleanedSection = {
            ...section,
            content: Array.isArray(section.content) 
              ? section.content.map(item => 
                  typeof item === 'string' 
                    ? item.replace(/::/g, ':')
                    : typeof item === 'object' && item.text 
                      ? { ...item, text: item.text.replace(/::/g, ':') }
                      : item
                )
              : [String(section.content).replace(/::/g, ':')]
          };
          return renderSection(cleanedSection, index);
        })}
      </div>
    </div>
  );
};

export default GPT5NanoRenderer;