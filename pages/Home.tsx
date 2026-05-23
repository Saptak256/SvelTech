import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom'; // Added
import { Heart, Sparkles, TrendingUp } from 'lucide-react';
import { useStore } from '../services/store';
import { getTrendMatches } from '../services/geminiService';
import { useVoiceBridge } from '../Context/VoiceBridgeContext';
import { LayoutContextType } from '../components/Layout'; // Added type

const TrendingCard = ({ title, image, isFavorite, onToggle, onClick }: any) => (
  <div 
    onClick={onClick} // Added onClick handler
    className="relative group rounded-2xl overflow-hidden aspect-[4/3] cursor-pointer shadow-lg hover:shadow-2xl transition-all duration-500"
  >
    <img 
      src={image} 
      alt={title} 
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 group-hover:blur-sm" 
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    <button 
        onClick={(e) => { e.stopPropagation(); onToggle(); }}
        className="absolute top-4 right-4 p-3 bg-white/30 backdrop-blur-md rounded-full hover:bg-white/60 transition-all duration-300 group-hover:opacity-100 md:opacity-0 hover:scale-110 shadow-lg"
    >
        <Heart size={20} className={isFavorite ? "fill-red-500 text-red-500" : "text-white"} />
    </button>
    <div className="absolute bottom-0 left-0 right-0 p-5 transform translate-y-0 group-hover:translate-y-0 transition-transform">
      <h3 className="text-white font-bold text-lg drop-shadow-lg">{title}</h3>
      <div className="flex items-center mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
         <span className="text-xs text-white bg-indigo-600/80 px-3 py-1 rounded-full backdrop-blur-sm font-semibold flex items-center gap-1">
           <TrendingUp size={14} /> Trending
         </span>
      </div>
    </div>
  </div>
);

const AISuggestionCard = ({ item, index }: any) => (
  <div className="min-w-[280px] bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-2xl border border-indigo-200 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 shrink-0 backdrop-blur-sm">
    <div className="flex justify-between items-start mb-3">
      <div>
        <div className="text-2xl font-bold text-indigo-600 mb-1">{String(index + 1).padStart(2, '0')}</div>
        <h4 className="font-bold text-indigo-900 line-clamp-1 text-lg">{item.title}</h4>
      </div>
      <span className="text-sm font-bold bg-white text-indigo-600 px-3 py-1 rounded-full border border-indigo-200 flex items-center gap-1">
        <Sparkles size={14} />
        {item.fitScore}%
      </span>
    </div>
    <p className="text-sm text-indigo-700 line-clamp-2">{item.description}</p>
  </div>
);

export const Home: React.FC = () => {
  const { user, trends, toggleFavorite, favorites, isLoading } = useStore();
  const [aiSuggestions, setAiSuggestions] = useState<{title: string, description: string, fitScore: number}[]>([]);
  
  // --- AI INTEGRATION ---
  const { setPageContext, registerActions } = useVoiceBridge();
  const { setContextImage } = useOutletContext<LayoutContextType>();

  useEffect(() => {
    // Tell AI what is on the screen
    setPageContext('Home Feed', {
      user: user?.name || "Guest",
      trendingCount: trends.length,
      // List the titles so AI knows what "the first one" is
      trendingItems: trends.map((t, i) => `${i + 1}. ${t.title}`),
      aiMatches: aiSuggestions.map(s => s.title)
    });

    // Register Voice Actions
    registerActions({
      'addToFavorites': ({ itemIndex }: { itemIndex: number }) => {
         // Adjust for 0-based index if user says "First one" (usually parsed as 1)
         const index = itemIndex - 1; 
         const item = trends[index];
         if (item) {
           toggleFavorite(item.id);
           return `Added ${item.title} to favorites.`;
         }
         return "Could not find that item number.";
      },
      'readTrends': () => {
        const top3 = trends.slice(0, 3).map(t => t.title).join(", ");
        return `The top trends right now are: ${top3}.`;
      }
    });

    const fetchSuggestions = async () => {
      if (user?.preferences && user.preferences.length > 0) {
        try {
            const suggestions = await getTrendMatches(user.preferences);
            setAiSuggestions(suggestions);
        } catch (error) {
            console.error("AI Match Error:", error);
        }
      }
    };
    fetchSuggestions();
  }, [user, isLoading, trends, setPageContext, registerActions, toggleFavorite]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/30 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
        
        {/* WELCOME SECTION */}
        <section className="animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="mb-2">
            <p className="text-indigo-600 font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
              <Sparkles size={16} /> Welcome Back
            </p>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-gray-900 via-indigo-900 to-purple-900 bg-clip-text text-transparent">
            {user?.name ? `Hello, ${user.name}` : 'Discover Your Style'}
          </h1>
          <p className="text-gray-600 mt-2 text-lg">Let AI find your next perfect outfit</p>
        </section>
        
        {/* AI MATCHES SECTION */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
          <div className="flex justify-between items-end mb-6">
             <div>
               <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                 <Sparkles className="text-indigo-600" size={28} />
                 What Suits You
               </h2>
               <p className="text-gray-600 text-sm mt-1">AI-powered recommendations based on your style</p>
             </div>
          </div>
          
          {isLoading ? (
            <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
              {[1, 2, 3].map(i => (
                <div key={i} className="min-w-[280px] h-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded-2xl animate-pulse"></div>
              ))}
            </div>
          ) : aiSuggestions.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                {aiSuggestions.map((item, i) => (
                    <AISuggestionCard key={i} item={item} index={i} />
                ))}
            </div>
          ) : (
            <div className="bg-white/60 backdrop-blur-sm p-12 rounded-2xl border border-gray-200 text-center shadow-sm">
                <p className="text-gray-600 font-medium">
                    {user?.preferences?.length 
                        ? "Generating your personalized style..." 
                        : "Add preferences in your profile to see AI matches here!"}
                </p>
            </div>
          )}
        </section>

        {/* TRENDING NOW SECTION */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="text-purple-600" size={28} />
              Trending Now
            </h2>
            <p className="text-gray-600 text-sm mt-1">Hot styles this season</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(trends && trends.length > 0 ? trends : FALLBACK_TRENDS).map((trend: any, index: number) => (
             <div key={trend.id || index} className="animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${index * 50}ms` }}>
               <TrendingCard 
                  title={trend.title || trend.name || "Fashion Item"}
                  image={trend.image || trend.imageUrl}
                  isFavorite={favorites.includes(trend.id)}
                  onToggle={() => toggleFavorite(trend.id)}
                  // Enable Vision on Click
                  onClick={() => {
                    setContextImage(trend.image || trend.imageUrl);
                    // Optional: Visual feedback could go here
                    console.log("AI Vision set to:", trend.title);
                  }}
               />
             </div>
            ))}
          </div>
        </section>
        
        <div className="h-20" />
      </div>
    </div>
  );
};

const FALLBACK_TRENDS = [
    { id: '1', title: "Winter Essentials", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=800" },
    { id: '2', title: "Urban Streetwear", image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&q=80&w=800" },
    { id: '3', title: "Formal Elegance", image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=80&w=800" },
    { id: '4', title: "Accessories", image: "https://images.unsplash.com/photo-1509319117193-51043f65dd71?auto=format&fit=crop&q=80&w=800" },
];
