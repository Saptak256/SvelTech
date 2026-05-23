import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useStore } from '../services/store';
import { getRecommendations, trackOutfitUsage, RecommendationResponse } from '../services/recommendationService';
import { Sparkles, RefreshCw, ShoppingCart, Heart, X, Check, Zap, TrendingUp } from 'lucide-react';
import { useVoiceBridge } from '../Context/VoiceBridgeContext';
import { useOutletContext } from 'react-router-dom'; // Added
import { LayoutContextType } from '../components/Layout'; // Added

const SkeletonLoader: React.FC = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-6 bg-gradient-to-r from-gray-200 to-gray-100 rounded-lg w-3/4"></div>
    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
    <div className="grid grid-cols-2 gap-4">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="space-y-2">
          <div className="h-32 bg-gray-200 rounded-lg"></div>
          <div className="h-3 bg-gray-200 rounded"></div>
        </div>
      ))}
    </div>
  </div>
);

// Image component with lazy loading and error handling
const OptimizedImage: React.FC<{ src: string; alt: string; className?: string }> = ({ 
  src, 
  alt, 
  className = "" 
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!imageLoaded && !imageError && (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-200 to-gray-100 animate-pulse" />
      )}
      {imageError ? (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
          <span className="text-gray-400 text-xs">No image</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          className={`w-full h-full object-cover transition-all duration-500 ${
            imageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
        />
      )}
    </div>
  );
};

export const OutfitGenerator: React.FC = () => {
  // 1. Hooks first
  const { setPageContext, registerActions } = useVoiceBridge(); 
  const { setContextImage } = useOutletContext<LayoutContextType>(); // AI Vision Hook
  const { wardrobe, user } = useStore();
  const [occasion, setOccasion] = useState('');
  const [occasionType, setOccasionType] = useState<'business' | 'casual' | 'formal'>('casual');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [feedback, setFeedback] = useState<'liked' | 'disliked' | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  // Memoize occasion types
  const occasionTypes = useMemo(() => [
    { value: 'business', label: 'Business', description: 'Office meetings, work events', icon: '直' },
    { value: 'casual', label: 'Casual', description: 'Everyday wear, weekends', icon: '臓' },
    { value: 'formal', label: 'Formal', description: 'Weddings, formal events', icon: '自' }
  ], []);

  const recommendationRequest = useMemo(() => ({
    user_id: user?.id || '',
    occasion_type: occasionType,
    event_time: new Date().toISOString(),
    min_score: 0.6
  }), [user?.id, occasionType]);

  function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
    let timeout: NodeJS.Timeout;
    return ((...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    }) as T;
  }

  const debouncedGenerate = useCallback(
    debounce(async () => {
      if (!occasion.trim() || !user?.id) return;
      
      setIsLoading(true);
      setResult(null);
      setFeedback(null);
      setShowFeedback(false);

      try {
        const response = await getRecommendations(recommendationRequest);
        setResult(response);
      } catch (error) {
        console.error('Error getting recommendations:', error);
      } finally {
        setIsLoading(false);
      }
    }, 300),
    [occasion, user?.id, recommendationRequest]
  );

  const handleGenerate = () => {
    debouncedGenerate();
  };

  const handleFeedback = useCallback(async (type: 'liked' | 'disliked') => {
    if (!result || !user?.id) return;
    setFeedback(type);
    setShowFeedback(true);
    try {
      const itemIds = result.suitable_items.map(item => item.item.id);
      await trackOutfitUsage(user.id, itemIds, occasionType, type);
    } catch (error) {
      console.error('Error tracking feedback:', error);
    }
    setTimeout(() => setShowFeedback(false), 3000);
  }, [result, user?.id, occasionType]);

  const getScoreColor = useCallback((score: number) => {
    if (score >= 0.9) return 'from-green-500 to-emerald-600';
    if (score >= 0.7) return 'from-blue-500 to-indigo-600';
    return 'from-orange-500 to-red-600';
  }, []);

  // Preload & Vision Sync
  useEffect(() => {
    if (result?.suitable_items && result.suitable_items.length > 0) {
      // 1. Preload Images
      result.suitable_items.forEach(({ item }) => {
        const img = new Image();
        img.src = item.imageUrl;
      });
      
      // 2. Set the MAIN image for AI Vision
      // We send the first item's image so the AI has something to comment on
      setContextImage(result.suitable_items[0].item.imageUrl);
    }
  }, [result, setContextImage]);

  // --- VOICE BRIDGE LOGIC ---
  
  // 1. Broadcast State
  useEffect(() => {
    setPageContext('Outfit Generator', {
      currentOccasion: occasion,
      hasResult: !!result,
      resultItems: result?.suitable_items.map(i => `${i.item.color} ${i.item.category}`) || [],
      resultScore: result?.suitable_items[0]?.score
    });
  }, [occasion, result, setPageContext]);

  // 2. Register Actions
  useEffect(() => {
    registerActions({
      'generateOutfit': async ({ description }: { description: string }) => {
         setOccasion(description);
         setTimeout(() => handleGenerate(), 100); 
         return `I have set the occasion to ${description} and started generating.`;
      },
      'saveOutfit': () => {
         if (result) {
            handleFeedback('liked');
            return "I have saved this outfit to your favorites.";
         }
         return "There is no outfit generated to save.";
      },
      'discardOutfit': () => {
          if (result) {
            handleFeedback('disliked');
            return "Noted. I'll remember you didn't like this.";
          }
          return "No outfit to discard.";
      }
    });
  }, [registerActions, handleGenerate, handleFeedback, result]); 

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 pb-20 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-700 text-white pb-16 pt-8 px-6 rounded-b-[2rem] shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-20 -mt-20"></div>
        <h1 className="text-2xl font-bold mb-2 relative z-10">AI Stylist</h1>
        <p className="text-indigo-100 text-sm mb-6 relative z-10">Get personalized outfit recommendations</p>
        
        <div className="relative z-10">
          <div className="mb-4">
            <label className="text-xs font-medium text-indigo-200 mb-2 block">Occasion Type</label>
            <div className="grid grid-cols-3 gap-2">
              {occasionTypes.map(type => (
                <button
                  key={type.value}
                  onClick={() => setOccasionType(type.value as any)}
                  className={`p-3 rounded-lg text-xs font-medium transition-all ${
                    occasionType === type.value
                      ? 'bg-white text-indigo-600 shadow-lg'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            placeholder={`e.g. ${occasionTypes.find(t => t.value === occasionType)?.description || 'describe your event'}...`}
            className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 text-white placeholder-indigo-200 focus:outline-none focus:ring-2 focus:ring-white/50 h-20 resize-none"
          />
          
          <button
            onClick={handleGenerate}
            disabled={isLoading || !occasion || !user?.id}
            className={`mt-4 w-full bg-white text-indigo-600 font-bold py-3.5 rounded-xl shadow-lg flex items-center justify-center space-x-2 transition-all ${
              isLoading || !occasion || !user?.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-indigo-50'
            }`}
          >
            {isLoading ? (
              <>
                <RefreshCw className="animate-spin" size={20} />
                <span>Getting Recommendations...</span>
              </>
            ) : (
              <>
                <Sparkles size={20} />
                <span>Get Recommendations</span>
              </>
            )}
          </button>
        </div>
      </div>

      {showFeedback && feedback && (
        <div className={`fixed top-4 right-4 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 z-50 transform transition-all duration-300 ${
          feedback === 'liked' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {feedback === 'liked' ? <Check size={16} /> : <X size={16} />}
          <span className="text-sm font-medium">
            {feedback === 'liked' ? 'Thanks for your feedback!' : 'We\'ll do better next time!'}
          </span>
        </div>
      )}

      <div className="px-6 -mt-8 relative z-20">
        {isLoading && (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden p-6">
            <SkeletonLoader />
          </div>
        )}

        {result && !isLoading && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-50">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Recommended Outfit</h2>
                    <p className="text-gray-500 text-sm mt-1">
                      {result.suitable_items.length} items selected from {result.metadata.total_items_scored} in your wardrobe
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Match Score</p>
                    <p className={`text-lg font-bold ${getScoreColor(result.suitable_items[0]?.score || 0)}`}>
                      {Math.round((result.suitable_items[0]?.score || 0) * 100)}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-gray-50">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Your Wardrobe Items</h3>
                {result.suitable_items.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4">
                    {result.suitable_items.map((item, index) => (
                      <div key={item.item.id} className="bg-white p-3 rounded-lg shadow-sm">
                        <OptimizedImage 
                          src={item.item.imageUrl} 
                          alt={item.item.category}
                          className="h-32"
                        />
                        <div className="space-y-1 mt-2">
                          <p className="text-xs font-medium text-center">{item.item.category}</p>
                          <p className="text-xs text-gray-500 text-center">{item.item.color}</p>
                          <div className="flex justify-between items-center mt-2">
                            <span className={`text-xs font-bold ${getScoreColor(item.score)}`}>
                              {Math.round(item.score * 100)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic text-center py-8">
                    No suitable items found in your wardrobe for this occasion
                  </p>
                )}
              </div>

              {result.suitable_items.length > 0 && (
                <div className="p-6 border-t border-gray-100">
                  <p className="text-sm text-gray-600 mb-3">How do you like this recommendation?</p>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleFeedback('liked')}
                      disabled={feedback !== null}
                      className={`flex-1 py-2 px-4 rounded-lg border font-medium text-sm transition-all flex items-center justify-center space-x-2 ${
                        feedback === 'liked'
                          ? 'bg-green-50 border-green-300 text-green-700'
                          : feedback === 'disliked'
                          ? 'opacity-50 cursor-not-allowed'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <Heart size={16} />
                      <span>Love it</span>
                    </button>
                    <button
                      onClick={() => handleFeedback('disliked')}
                      disabled={feedback !== null}
                      className={`flex-1 py-2 px-4 rounded-lg border font-medium text-sm transition-all flex items-center justify-center space-x-2 ${
                        feedback === 'disliked'
                          ? 'bg-red-50 border-red-300 text-red-700'
                          : feedback === 'liked'
                          ? 'opacity-50 cursor-not-allowed'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <X size={16} />
                      <span>Not for me</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* Metadata */}
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Items scored: {result.metadata.total_items_scored}</span>
                <span>Min score: {Math.round(result.metadata.min_score * 100)}%</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
