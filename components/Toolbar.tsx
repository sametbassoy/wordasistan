import React from 'react';
import { AIActionType } from '../types';
import { 
  Wand2, 
  AlignLeft, 
  Briefcase, 
  Coffee, 
  CheckCheck, 
  Expand, 
  List, 
  Bold,
  Italic,
  Heading1,
  Heading2,
  Quote,
  ListOrdered,
  Type
} from 'lucide-react';

interface ToolbarProps {
  onAction: (action: AIActionType) => void;
  onFormat: (type: string) => void;
  hasSelection: boolean;
  isGenerating: boolean;
}

const Toolbar: React.FC<ToolbarProps> = ({ onAction, onFormat, hasSelection, isGenerating }) => {
  
  const handleAction = (type: AIActionType) => {
    if (isGenerating) return;
    onAction(type);
  };

  const aiBtnClass = `
    p-2 rounded-md transition-all duration-200 flex items-center gap-2 text-xs sm:text-sm font-medium border
    ${isGenerating 
      ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-200 text-gray-400' 
      : 'bg-indigo-50 border-indigo-100 text-indigo-700 hover:bg-indigo-100 hover:border-indigo-200 active:scale-95 shadow-sm'
    }
  `;

  const formatBtnClass = `
    p-2 rounded-md transition-all duration-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900 active:scale-95
  `;

  return (
    <div className="sticky top-0 z-20 w-full bg-white/90 backdrop-blur-md border-b border-gray-200 px-4 py-3 shadow-sm">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Left: Standard Formatting Tools (Word-like) */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full sm:w-auto pb-2 sm:pb-0">
          <button onClick={() => onFormat('bold')} className={formatBtnClass} title="Kalın (Bold)">
            <Bold className="w-4 h-4" />
          </button>
          <button onClick={() => onFormat('italic')} className={formatBtnClass} title="İtalik (Italic)">
            <Italic className="w-4 h-4" />
          </button>
          
          <div className="w-px h-5 bg-gray-300 mx-1" />
          
          <button onClick={() => onFormat('h1')} className={formatBtnClass} title="Başlık 1">
            <Heading1 className="w-4 h-4" />
          </button>
          <button onClick={() => onFormat('h2')} className={formatBtnClass} title="Başlık 2">
            <Heading2 className="w-4 h-4" />
          </button>
          
          <div className="w-px h-5 bg-gray-300 mx-1" />

          <button onClick={() => onFormat('list')} className={formatBtnClass} title="Liste">
            <List className="w-4 h-4" />
          </button>
          <button onClick={() => onFormat('ordered-list')} className={formatBtnClass} title="Numaralı Liste">
            <ListOrdered className="w-4 h-4" />
          </button>
           <button onClick={() => onFormat('quote')} className={formatBtnClass} title="Alıntı">
            <Quote className="w-4 h-4" />
          </button>
        </div>

        {/* Right: AI Tools */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-100">
           
           <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider mr-1 hidden lg:block">AI Tools</span>

           <button 
            onClick={() => handleAction(AIActionType.CONTINUE)}
            className={aiBtnClass}
            title="İmlecin olduğu yerden devam et"
          >
            <Wand2 className="w-4 h-4" />
            <span className="hidden sm:inline">Yaz</span>
          </button>

          <button 
            onClick={() => handleAction(AIActionType.FIX_GRAMMAR)}
            disabled={!hasSelection}
            className={`${aiBtnClass} ${!hasSelection ? 'opacity-40 grayscale' : ''}`}
            title="Dil Bilgisi Düzelt"
          >
            <CheckCheck className="w-4 h-4" />
            <span className="hidden lg:inline">Düzelt</span>
          </button>

          <button 
            onClick={() => handleAction(AIActionType.CHANGE_TONE_PROFESSIONAL)}
            disabled={!hasSelection}
            className={`${aiBtnClass} ${!hasSelection ? 'opacity-40 grayscale' : ''}`}
            title="Resmiye Çevir"
          >
            <Briefcase className="w-4 h-4" />
            <span className="hidden lg:inline">Resmi</span>
          </button>

          <button 
              onClick={() => handleAction(AIActionType.EXPAND)}
              disabled={!hasSelection}
              className={`${aiBtnClass} ${!hasSelection ? 'opacity-40 grayscale' : ''}`}
              title="Genişlet"
          >
              <Expand className="w-4 h-4" />
          </button>
          
          <button 
              onClick={() => handleAction(AIActionType.SUMMARIZE)}
              disabled={!hasSelection}
              className={`${aiBtnClass} ${!hasSelection ? 'opacity-40 grayscale' : ''}`}
              title="Özetle"
          >
              <AlignLeft className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};

export default Toolbar;