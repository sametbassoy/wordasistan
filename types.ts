export interface EditorState {
  content: string;
  isGenerating: boolean;
  selectionStart: number;
  selectionEnd: number;
}

export enum AIActionType {
  CONTINUE = 'continue',
  SUMMARIZE = 'summarize',
  FIX_GRAMMAR = 'fix_grammar',
  CHANGE_TONE_PROFESSIONAL = 'tone_professional',
  CHANGE_TONE_CASUAL = 'tone_casual',
  EXPAND = 'expand',
  MAKE_LIST = 'make_list'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}