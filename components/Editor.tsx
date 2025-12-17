import React, { useRef, useEffect } from 'react';

interface EditorProps {
  content: string;
  setContent: (val: string) => void;
  onSelectionChange: (start: number, end: number) => void;
  isGenerating: boolean;
}

const Editor: React.FC<EditorProps> = ({ content, setContent, onSelectionChange, isGenerating }) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [content]);

  const handleSelect = () => {
    if (textareaRef.current) {
      onSelectionChange(
        textareaRef.current.selectionStart,
        textareaRef.current.selectionEnd
      );
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
  };

  return (
    <div className="bg-white min-h-[100vh] sm:min-h-[1100px] shadow-sm sm:shadow-md border border-gray-200 px-8 py-10 sm:px-12 sm:py-16 relative">
      <textarea
        ref={textareaRef}
        value={content}
        onChange={handleChange}
        onSelect={handleSelect}
        placeholder="Yazmaya başlayın..."
        className="w-full h-full min-h-[800px] resize-none border-none outline-none text-gray-800 text-lg leading-relaxed font-serif-custom bg-transparent placeholder-gray-300 overflow-hidden"
        spellCheck={false}
        disabled={isGenerating}
      />
    </div>
  );
};

export default Editor;