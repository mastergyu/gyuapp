
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Chat } from '@google/genai';
import { getGeminiClient } from '../services/geminiService';

interface DisplayMessage {
  sender: 'user' | 'ai';
  text: string;
}

interface PromptConsultantProps {
  onImageSelect: (file: File, dataUrl: string) => void;
  initialImageUrl: string | null;
  onClearImage: () => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const PromptConsultant: React.FC<PromptConsultantProps> = ({ onImageSelect, initialImageUrl, onClearImage, isLoading, setIsLoading, setError }) => {
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isFirstMessage, setIsFirstMessage] = useState(true);
  const chatHistoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const ai = getGeminiClient();
      const newChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: "You are a world-class prompt engineering consultant for AI image generation models. Your goal is to help users craft the perfect, highly detailed prompts to bring their ideas to life. Be critical and analytical. Listen carefully to their requests, ask clarifying questions to understand their precise vision, and then provide them with expertly structured prompts. When you believe a prompt is ready, format it clearly inside a markdown code block for easy copying.",
        }
      });
      setChatSession(newChat);
      setMessages([{ sender: 'ai', text: "Hello! I'm your Prompt Consultant. How can I help you create the perfect image today? You can upload an image for reference and tell me your idea." }]);
      setIsFirstMessage(true);
      setError(null);
    } catch (e) {
      console.error("Failed to initialize chat:", e);
      setError(e instanceof Error ? e.message : "Could not start chat session. Check API key setup.");
    }
  }, [setError]);

  useEffect(() => {
    // Scroll to bottom of chat history when new messages are added
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!userInput.trim() || !chatSession || isLoading) return;

    const text = userInput;
    setUserInput('');
    setMessages(prev => [...prev, { sender: 'user', text }]);
    setIsLoading(true);
    setError(null);

    try {
      const messageParts: ({ text: string } | { inlineData: { data: string; mimeType: string; } })[] = [];
      
      if (initialImageUrl && isFirstMessage) {
        const mimeType = initialImageUrl.split(';')[0].split(':')[1] ?? 'image/png';
        const base64 = initialImageUrl.split(',')[1];
        messageParts.push({ inlineData: { data: base64, mimeType } });
      }
      messageParts.push({ text: text });

      const stream = await chatSession.sendMessageStream({ message: messageParts });
      setIsFirstMessage(false);

      let aiResponse = '';
      setMessages(prev => [...prev, { sender: 'ai', text: '' }]); // Placeholder for streaming

      for await (const chunk of stream) {
        aiResponse += chunk.text;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = { ...newMessages[newMessages.length - 1], text: aiResponse };
          return newMessages;
        });
      }

    } catch (e) {
      console.error("Error sending message:", e);
      setError(e instanceof Error ? e.message : "An error occurred during the chat.");
       setMessages(prev => prev.slice(0, -1)); // Remove placeholder on error
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleCopyPrompt = (text: string) => {
    const codeBlockRegex = /```(?:\w+\n)?([\s\S]*?)```/;
    const match = text.match(codeBlockRegex);
    const contentToCopy = match ? match[1].trim() : text;
    navigator.clipboard.writeText(contentToCopy);
  };
  
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.[0]) {
        const file = event.target.files[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            onImageSelect(file, e.target?.result as string);
        };
        reader.readAsDataURL(file);
    }
  }, [onImageSelect]);

  const ChatBubble: React.FC<{ message: DisplayMessage }> = ({ message }) => {
    const isAi = message.sender === 'ai';
    const hasCodeBlock = message.text.includes('```');
    
    return (
        <div className={`flex ${isAi ? 'justify-start' : 'justify-end'} w-full`}>
            <div className={`relative max-w-lg rounded-xl px-4 py-3 ${isAi ? 'bg-gray-700' : 'bg-orange-600'}`}>
                <pre className="text-sm text-white whitespace-pre-wrap break-words font-sans">{message.text}</pre>
                {isAi && hasCodeBlock && (
                     <button 
                        onClick={() => handleCopyPrompt(message.text)}
                        title="Copy Prompt"
                        className="absolute -bottom-3 -right-3 p-1.5 bg-gray-600 rounded-full text-gray-200 hover:bg-orange-500 hover:text-black transition-all duration-200"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                           <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                           <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                         </svg>
                     </button>
                )}
            </div>
        </div>
    );
  };

  return (
    <div className="flex flex-col p-6 panel-space rounded-xl h-[48rem]">
        <div ref={chatHistoryRef} className="flex-grow overflow-y-auto pr-2 space-y-4">
            {messages.map((msg, index) => (
                <ChatBubble key={index} message={msg} />
            ))}
            {isLoading && messages[messages.length-1]?.sender === 'user' && (
                 <div className="flex justify-start w-full">
                    <div className="max-w-lg rounded-xl px-4 py-3 bg-gray-700 flex items-center gap-2">
                        <span className="h-2 w-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                        <span className="h-2 w-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                        <span className="h-2 w-2 bg-gray-400 rounded-full animate-pulse"></span>
                    </div>
                </div>
            )}
        </div>
        <div className="mt-4 pt-4 border-t border-white/10">
            {initialImageUrl && (
              <div className="relative w-24 h-24 mb-2 rounded-lg overflow-hidden border border-white/10 group">
                <img src={initialImageUrl} alt="Context" className="w-full h-full object-cover" />
                <button 
                  onClick={onClearImage}
                  className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100 hover:bg-red-500 transition-all duration-200"
                  aria-label="Remove image"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label htmlFor="prompt-image-upload" className="flex-shrink-0 p-3 bg-gray-700 hover:bg-gray-600 rounded-lg cursor-pointer transition-colors" title="Upload Image">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              </label>
              <input id="prompt-image-upload" type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Tell me your idea..."
                className="w-full p-3 bg-gray-900 border border-white/20 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-colors placeholder-gray-500"
                disabled={isLoading}
              />
              <button
                onClick={handleSendMessage}
                disabled={isLoading || !userInput.trim()}
                className="p-3 bg-gradient-to-r from-orange-500 to-yellow-400 text-black font-semibold rounded-lg shadow-lg shadow-orange-500/20 hover:from-orange-600 hover:to-yellow-500 disabled:from-gray-700 disabled:to-gray-700 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
              </button>
            </div>
        </div>
      </div>
  );
};

export default PromptConsultant;
