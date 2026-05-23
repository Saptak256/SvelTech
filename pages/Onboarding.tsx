import React, { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom'; // Added useOutletContext
import { ArrowRight, Sparkles, Check } from 'lucide-react';
import { useVoiceBridge } from '../Context/VoiceBridgeContext';
import { LayoutContextType } from '../components/Layout'; // Import type from Layout

export const Onboarding: React.FC = () => {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  
  // --- AI VISION INTEGRATION ---
  // Get the image setter from Layout
  const { setContextImage } = useOutletContext<LayoutContextType>();

  // --- VOICE BRIDGE INTEGRATION ---
  const { setPageContext, registerActions } = useVoiceBridge();

  const slides = [
    {
      title: "Discover Your Style",
      desc: "Get personalized trend recommendations based on your unique taste.",
      img: "https://picsum.photos/400/400?random=100",
      icon: "✨"
    },
    {
      title: "Virtual Wardrobe",
      desc: "Digitize your closet and let AI mix and match outfits for you.",
      img: "https://picsum.photos/400/400?random=101",
      icon: "👕"
    },
    {
      title: "Outfit Generator",
      desc: "Going somewhere? Tell us the occasion, we'll tell you what to wear.",
      img: "https://picsum.photos/400/400?random=102",
      icon: "🎯"
    }
  ];

  const handleNext = () => {
    if (step < slides.length - 1) {
      setStep(step + 1);
    } else {
      navigate('/auth');
    }
  };

  // 1. Update AI Vision & Context when slide changes
  useEffect(() => {
    // Let AI "see" the current slide image
    setContextImage(slides[step].img);

    // Tell AI what text is on the screen
    setPageContext('Onboarding', {
      currentStep: step + 1,
      totalSteps: slides.length,
      currentTitle: slides[step].title,
      currentDescription: slides[step].desc
    });

    return () => setContextImage(null); // Cleanup
  }, [step, setPageContext, slides, setContextImage]);

  // 2. Allow AI to control navigation
  useEffect(() => {
    registerActions({
      'nextSlide': () => {
        if (step < slides.length - 1) {
           handleNext();
           return "Moving to the next step.";
        }
        return "You are on the last step. Say 'Get Started' to finish.";
      },
      'previousSlide': () => {
        if (step > 0) {
           setStep(s => s - 1);
           return "Going back.";
        }
        return "This is the first slide.";
      },
      'skipOnboarding': () => {
        navigate('/auth');
        return "Skipping onboarding.";
      }
    });
  }, [registerActions, handleNext, navigate, step, slides.length]);

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-indigo-50 via-white to-purple-50 relative">
      {/* Animated background elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/40 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/40 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-center items-center px-6 text-center">
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {/* Progress indicator */}
          <div className="mb-12">
            <div className="text-5xl mb-6 drop-shadow-lg">{slides[step].icon}</div>
            <div className="flex justify-center gap-3">
              {slides.map((_, i) => (
                <div 
                  key={i}
                  className={`h-2.5 rounded-full transition-all duration-500 ${
                    i === step 
                      ? 'w-8 bg-gradient-to-r from-indigo-600 to-purple-600 shadow-lg' 
                      : i < step
                      ? 'w-8 bg-indigo-300'
                      : 'w-2.5 bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Image with animation */}
          <div className="mb-12 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-400/20 to-purple-400/20 rounded-3xl blur-3xl"></div>
            <img 
              src={slides[step].img} 
              alt="Onboarding" 
              className="relative w-64 h-64 object-cover rounded-3xl shadow-2xl mx-auto animate-in fade-in zoom-in duration-500"
            />
          </div>

          {/* Text content */}
          <div className="max-w-md">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-900 to-purple-900 bg-clip-text text-transparent mb-4">
              {slides[step].title}
            </h1>
            <p className="text-gray-600 text-lg leading-relaxed">
              {slides[step].desc}
            </p>
          </div>

          {/* Step counter */}
          <div className="mt-8">
            <p className="text-sm text-gray-500 font-medium">
              <span className="font-bold text-indigo-600">{step + 1}</span> of <span className="font-bold">{slides.length}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Footer with buttons */}
      <div className="relative z-10 p-8 pb-10">
        <div className="max-w-md mx-auto">
          {/* Skip button */}
          {step < slides.length - 1 && (
            <button
              onClick={() => navigate('/auth')}
              className="w-full mb-3 py-3 text-indigo-600 font-semibold hover:bg-indigo-50/50 rounded-xl transition-colors"
            >
              Skip
            </button>
          )}
          
          {/* Main button */}
          <button 
            onClick={handleNext}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-indigo-400/50 hover:shadow-xl hover:shadow-indigo-500/50 transition-all duration-300 flex items-center justify-center gap-3 group hover:scale-105"
          >
            <span>{step === slides.length - 1 ? "Get Started" : "Next"}</span>
            {step === slides.length - 1 ? (
              <Check size={20} className="group-hover:scale-110 transition-transform" />
            ) : (
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
