import { useConversation } from '@elevenlabs/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, X } from 'lucide-react';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom'; // Assuming react-router-dom
import { useVoiceBridge } from '../Context/VoiceBridgeContext';

// Import Services
import { generateOutfitSuggestion, describeOutfitForVoice } from '../services/geminiService';
import { getUserWardrobe, getUserPreferences } from '../services/recommendationService';

interface FashionStylistProps {
  userId?: string; // Need ID to fetch wardrobe
  currentContextImage?: string | null; // Base64 of image currently on screen (optional)
}

export function FashionStylist({ userId = "user_123", currentContextImage }: FashionStylistProps) {
  const { currentPage, executeAction } = useVoiceBridge();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const [isSpeaking, setIsSpeaking] = useState(false);

  // REF TRICK: Keep a ref of the image so the tool function can access the latest value
  const imageRef = useRef<string | null>(null);
  useEffect(() => {
    imageRef.current = currentContextImage || null;
  }, [currentContextImage]);

  const conversation = useConversation({
    onConnect: () => console.log('Lumina Stylist Connected'),
    onDisconnect: () => {
      setIsOpen(false);
      setIsSpeaking(false);
    },
    onMessage: (message) => {
      // Simple detection if AI is speaking based on message source (optional enhancement)
      if (message.source === 'ai') setIsSpeaking(true);
      if (message.source === 'user') setIsSpeaking(false);
    },
    onError: (error) => console.error('Error:', error),

    // --- CLIENT TOOLS IMPLEMENTATION ---
    clientTools: {
      // TOOL 1: SEE THE SCREEN
      readScreen: () => {
        // Now the AI sees data AND knows what buttons it can press
        return JSON.stringify({
          screen: currentPage.screenName,
          data: currentPage.data,
          // You might need to expose the 'keys' of the actionsRef from context 
          // If you didn't expose keys in Context, just returning data is usually enough 
          // as the AI is smart enough to infer "nextSlide" exists on Onboarding.
        });
      },
      // TOOL 2: CONTROL THE APP
      controlApp: async (parameters: { action: string, params?: any }) => {
        try {
           const result = await executeAction(parameters.action, parameters.params);
           return result ? JSON.stringify(result) : "Action completed successfully.";
        } catch (err: any) {
           return "Failed: " + err.message;
        }
      },
      
      // TOOL 1: Navigation
      // User says: "Go to my wardrobe" or "Open settings"
      changeScreen: (parameters: { screenName: string }) => {
        console.log("Navigating to:", parameters.screenName);
        const target = parameters.screenName.toLowerCase();
        
        if (target.includes('wardrobe')) navigate('/wardrobe');
        else if (target.includes('home')) navigate('/');
        else if (target.includes('profile')) navigate('/profile');
        else if (target.includes('upload')) navigate('/upload');
        else return "I couldn't find that page.";

        return `Navigating to ${parameters.screenName}`;
      },

      // TOOL 2: Outfit Advice (Combines Recommendation + Gemini)
      // User says: "What should I wear to a wedding?"
      getOutfitAdvice: async (parameters: { occasion: string }) => {
        try {
          // 1. Fetch data from your backend
          const wardrobe = await getUserWardrobe(userId);
          const prefsData = await getUserPreferences(userId);
          const preferences = prefsData.preferences || ["casual", "comfortable"];

          // 2. Ask Gemini for logic
          const suggestion = await generateOutfitSuggestion(
            parameters.occasion,
            wardrobe,
            preferences
          );

          // 3. Return natural text for the AI to speak
          return `I've found a look called "${suggestion.outfitName}". ${suggestion.reasoning}. You should wear the items I've highlighted.`;
        } catch (error) {
          console.error(error);
          return "I'm having trouble accessing your wardrobe right now. Please check your connection.";
        }
      },

      // TOOL 3: Vision (See what the user sees)
      // User says: "What do you think of this photo?" or "Describe this."
      analyzeScreen: async () => {
        if (!imageRef.current) {
          return "I don't see any photo on your screen right now. Please open or upload one.";
        }
        
        // Remove data header if present for API consistency
        const base64Clean = imageRef.current.includes('base64,') 
          ? imageRef.current.split('base64,')[1] 
          : imageRef.current;

        const description = await describeOutfitForVoice(base64Clean);
        return description;
      }
    }
  });

  const toggleConversation = useCallback(async () => {
    if (conversation.status === 'connected') {
      await conversation.endSession();
      setIsOpen(false);
    } else {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        
        const agentId = import.meta.env.VITE_ELEVENLABS_AGENT_ID;
        if (!agentId) {
          alert('AI Stylist Config Error: Missing Agent ID');
          return;
        }
        
        await conversation.startSession({
          agentId: agentId as string,
        } as any);

        setIsOpen(true);
      } catch (error) {
        console.error('Failed to start AI conversation:', error);
        alert('Could not access microphone.');
      }
    }
  }, [conversation]);

  const isActive = conversation.status === 'connected';

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      
      {/* Visualizer Bubble */}
      <AnimatePresence>
        {isActive && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="bg-black text-white p-4 rounded-2xl mb-4 shadow-2xl w-64 border border-gray-800 backdrop-blur-sm bg-opacity-90"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-2 h-2 rounded-full ${
                conversation.isSpeaking ? 'bg-green-400' : 'bg-blue-400'
              } animate-pulse`} />
              <span className="text-xs font-medium uppercase tracking-widest text-gray-300">
                Lumina Stylist
              </span>
            </div>
            <p className="text-sm font-light leading-relaxed">
              {conversation.isSpeaking ? "Speaking..." : "Listening..."}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Button */}
      <button
        onClick={toggleConversation}
        className={`h-16 w-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${
          isActive 
            ? 'bg-red-500 hover:bg-red-600 rotate-0' 
            : 'bg-black hover:scale-105 hover:rotate-12'
        }`}
        disabled={conversation.status === 'connecting'}
      >
        {conversation.status === 'connecting' ? (
          <div className="h-6 w-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : isActive ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <div className="relative">
            <Mic className="w-6 h-6 text-white" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500"></span>
            </span>
          </div>
        )}
      </button>
    </div>
  );
}



