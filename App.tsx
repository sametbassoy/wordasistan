import React, { useState, useEffect } from 'react';
import { streamEdit, sendChatMessage } from './services/geminiService';
import Editor from './components/Editor';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import { AIActionType, ChatMessage, EditorState } from './types';
import { MessageSquare, AlertCircle } from 'lucide-react';

const INITIAL_CONTENT = `# Gemini ile Geleceğin Yazma Deneyimi

Lumina, Gemini 2.5 Flash modelini kullanarak size yardımcı olan minimalist bir editördür.

## Nasıl Kullanılır?
1. Bir cümle yazın ve yukarıdaki "Yaz" butonuna tıklayın.
2. Bir metin seçin ve "Düzelt" veya "Resmi" gibi araçları kullanın.
3. Sol üstteki formatlama araçlarını kullanarak metni biçimlendirin.
4. Sağ alttaki sohbet ikonuna tıklayarak bu belge hakkında Gemini ile konuşun.

Denemek için burayı silip yazmaya başlayabilirsiniz...`;

function App() {
  // Editor State
  const [editorState, setEditorState] = useState<EditorState>({
    content: INITIAL_CONTENT,
    isGenerating: false,
    selectionStart: 0,
    selectionEnd: 0
  });

  // Sidebar/Chat State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatTyping, setIsChatTyping] = useState(false);

  // Error State
  const [error, setError] = useState<string | null>(null);

  // Update selection state when user interacts with editor
  const handleSelectionChange = (start: number, end: number) => {
    setEditorState(prev => ({ ...prev, selectionStart: start, selectionEnd: end }));
  };

  // Handle Editor Content Change
  const setContent = (newContent: string) => {
    setEditorState(prev => ({ ...prev, content: newContent }));
  };

  // ----------------------------------------------------
  // FORMATTING LOGIC
  // ----------------------------------------------------
  const handleFormat = (type: string) => {
    const { content, selectionStart, selectionEnd } = editorState;
    const selectedText = content.substring(selectionStart, selectionEnd);
    let newText = "";
    let newSelectionStart = selectionStart;
    let newSelectionEnd = selectionEnd;

    // Helper to insert wrapper (e.g. **text**)
    const wrapText = (symbol: string) => {
        if (selectedText) {
            newText = content.substring(0, selectionStart) + symbol + selectedText + symbol + content.substring(selectionEnd);
            newSelectionEnd += symbol.length * 2;
        } else {
            newText = content.substring(0, selectionStart) + symbol + symbol + content.substring(selectionEnd);
            newSelectionStart += symbol.length;
            newSelectionEnd = newSelectionStart;
        }
    };

    // Helper to insert prefix at start of line (e.g. # text)
    const prefixLine = (symbol: string) => {
        // Find start of current line
        const lastNewLine = content.lastIndexOf('\n', selectionStart - 1);
        const lineStart = lastNewLine === -1 ? 0 : lastNewLine + 1;
        
        newText = content.substring(0, lineStart) + symbol + " " + content.substring(lineStart);
        // Adjust cursor logic is complex for block moves, simple implementation puts cursor at end
        newSelectionStart += symbol.length + 1;
        newSelectionEnd += symbol.length + 1;
    };

    switch (type) {
        case 'bold':
            wrapText('**');
            break;
        case 'italic':
            wrapText('_');
            break;
        case 'h1':
            prefixLine('#');
            break;
        case 'h2':
            prefixLine('##');
            break;
        case 'list':
            prefixLine('-');
            break;
        case 'ordered-list':
            prefixLine('1.');
            break;
        case 'quote':
            prefixLine('>');
            break;
        default:
            return;
    }

    setContent(newText);
    
    // Defer selection update to allow render
    setTimeout(() => {
        const textarea = document.querySelector('textarea');
        if (textarea) {
            textarea.focus();
            textarea.setSelectionRange(newSelectionStart, newSelectionEnd);
        }
    }, 0);
  };

  // ----------------------------------------------------
  // EDITOR AI LOGIC
  // ----------------------------------------------------
  const handleAIAction = async (action: AIActionType) => {
    if (!process.env.API_KEY) {
      setError("API Key bulunamadı. Lütfen .env dosyasını kontrol edin.");
      return;
    }
    
    setError(null);
    setEditorState(prev => ({ ...prev, isGenerating: true }));

    const { content, selectionStart, selectionEnd } = editorState;
    const selectedText = content.substring(selectionStart, selectionEnd);
    
    // If no selection and action is CONTINUE, select previous context
    const effectiveSelection = selectedText || (action === AIActionType.CONTINUE ? content.slice(0, selectionStart) : "");
    
    const isReplace = action !== AIActionType.CONTINUE;
    
    let prefix = content.substring(0, isReplace ? selectionStart : selectionStart);
    let suffix = content.substring(isReplace ? selectionEnd : selectionStart);

    let generatedBuffer = "";

    try {
      const stream = streamEdit(action, effectiveSelection, content);
      
      for await (const chunk of stream) {
        generatedBuffer += chunk;
        setContent(prefix + generatedBuffer + suffix);
      }

      setEditorState(prev => ({ 
        ...prev, 
        isGenerating: false,
        selectionStart: prefix.length + generatedBuffer.length,
        selectionEnd: prefix.length + generatedBuffer.length
      }));

    } catch (err: any) {
      console.error(err);
      setError("AI servisine bağlanılamadı. Lütfen tekrar deneyin.");
      setEditorState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  // ----------------------------------------------------
  // CHAT AI LOGIC
  // ----------------------------------------------------
  const handleSendMessage = async (text: string) => {
    if (!process.env.API_KEY) {
       setError("API Key bulunamadı.");
       return;
    }

    const newUserMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text };
    setChatMessages(prev => [...prev, newUserMsg]);
    setIsChatTyping(true);

    try {
      const apiHistory = chatMessages.map(m => ({ role: m.role, text: m.text }));
      const stream = sendChatMessage(apiHistory, editorState.content, text);
      
      let botResponseText = "";
      const botMsgId = (Date.now() + 1).toString();
      setChatMessages(prev => [...prev, { id: botMsgId, role: 'model', text: '' }]);

      for await (const chunk of stream) {
        botResponseText += chunk;
        setChatMessages(prev => prev.map(msg => 
          msg.id === botMsgId ? { ...msg, text: botResponseText } : msg
        ));
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Üzgünüm, bir hata oluştu." }]);
    } finally {
      setIsChatTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col relative overflow-hidden font-sans">
      
      {/* Error Toast */}
      {error && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-red-50 text-red-600 px-4 py-3 rounded-lg shadow-lg border border-red-200 flex items-center gap-2 animate-bounce">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2 font-bold hover:text-red-800">×</button>
        </div>
      )}

      {/* Main Toolbar */}
      <Toolbar 
        onAction={handleAIAction} 
        onFormat={handleFormat}
        hasSelection={editorState.selectionEnd > editorState.selectionStart}
        isGenerating={editorState.isGenerating}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center w-full px-4 sm:px-6 relative z-10 overflow-y-auto pb-20">
        
        {/* Paper Container */}
        <div className="w-full max-w-5xl my-6">
            <Editor 
              content={editorState.content}
              setContent={setContent}
              onSelectionChange={handleSelectionChange}
              isGenerating={editorState.isGenerating}
            />
        </div>
        
        <div className="text-gray-400 text-xs mt-2 font-medium bg-white/50 px-3 py-1 rounded-full">
            {editorState.content.length} karakter • {editorState.content.split(/\s+/).filter(w => w.length > 0).length} kelime
        </div>
      </main>

      {/* Floating Chat Button */}
      {!isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(true)}
          className="fixed bottom-8 right-8 bg-black text-white p-4 rounded-full shadow-2xl hover:bg-gray-800 transition-all hover:scale-105 z-20 group border border-gray-700"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
            Word Asistan
          </span>
        </button>
      )}

      {/* Chat Sidebar */}
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        messages={chatMessages}
        onSendMessage={handleSendMessage}
        isTyping={isChatTyping}
      />
    </div>
  );
}

export default App;