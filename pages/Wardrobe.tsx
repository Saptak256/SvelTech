import React, { useRef, useState, useEffect } from 'react';
import { useStore } from '../services/store';
import { ClothingCategory } from '../types';
import { Camera, Loader2, Trash2, Plus, Sparkles, CheckCircle2 } from 'lucide-react'; // Added CheckCircle2
import { analyzeClothingImage } from '../services/geminiService';
import { uploadImageToCloudinary } from '../services/cloudinaryService';
import { BarChart, Bar, XAxis, ResponsiveContainer, Cell } from 'recharts';
import { useVoiceBridge } from '../Context/VoiceBridgeContext';
import { useOutletContext } from 'react-router-dom'; // --- NEW
import { LayoutContextType } from '../components/Layout'; // --- NEW

export const Wardrobe: React.FC = () => {
  const { wardrobe, addToWardrobe, removeFromWardrobe } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [filter, setFilter] = useState<ClothingCategory | 'All'>('All');
  
  // --- NEW: Vision & Selection State ---
  const { setContextImage } = useOutletContext<LayoutContextType>();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  // --- VOICE BRIDGE INTEGRATION ---
  const { setPageContext, registerActions } = useVoiceBridge();

  // 1. Tell AI what is on screen (Updated to include selection)
  useEffect(() => {
    const breakdown = wardrobe.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Find details of selected item for the AI context
    const selectedItem = wardrobe.find(i => i.id === selectedItemId);

    setPageContext('Wardrobe', {
      totalItems: wardrobe.length,
      currentFilter: filter,
      categoriesPresent: Object.keys(breakdown),
      isUploading: isUploading,
      // Explain what the user is "holding" (selected)
      selectedItem: selectedItem ? {
        category: selectedItem.category,
        color: selectedItem.color,
        season: selectedItem.season,
        tags: selectedItem.tags
      } : null
    });
  }, [wardrobe, filter, isUploading, selectedItemId, setPageContext]);

  // 2. Register Actions
  useEffect(() => {
    registerActions({
      'filterWardrobe': ({ category }: { category: string }) => {
        if (category.toLowerCase() === 'all') {
          setFilter('All');
          return "Showing all items.";
        }
        const targetCategory = Object.values(ClothingCategory).find(
          c => c.toLowerCase() === category.toLowerCase()
        );
        if (targetCategory) {
          setFilter(targetCategory);
          return `Filtered wardrobe to show ${targetCategory}.`;
        }
        return `I couldn't find a category named "${category}".`;
      },
      'triggerUpload': () => {
        if (fileInputRef.current) {
          fileInputRef.current.click();
          return "I've opened the file picker.";
        }
        return "I couldn't access the camera button.";
      },
      'removeLastItem': () => {
        if (wardrobe.length > 0) {
           const lastItem = wardrobe[wardrobe.length - 1];
           removeFromWardrobe(lastItem.id);
           return "I've removed the last item you added.";
        }
        return "Your wardrobe is already empty.";
      },
      // NEW: Allow AI to select items by ID if needed (advanced)
      'selectItem': ({ index }: { index: number }) => {
         const items = filter === 'All' ? wardrobe : wardrobe.filter(i => i.category === filter);
         if(items[index]) {
            handleItemClick(items[index]);
            return `I've selected the ${items[index].color} ${items[index].category}.`;
         }
         return "I couldn't find that item.";
      }
    });
  }, [registerActions, setFilter, wardrobe, removeFromWardrobe, filter]);

  // --- NEW: Handle Item Selection Logic ---
  const handleItemClick = (item: any) => {
    if (selectedItemId === item.id) {
      // Deselect if already clicked
      setSelectedItemId(null);
      setContextImage(null);
    } else {
      // Select new item
      setSelectedItemId(item.id);
      setContextImage(item.imageUrl); // Send to AI Vision
    }
  };

  const statsData = Object.values(ClothingCategory).filter(c => c !== 'Unknown').map(cat => ({
    name: cat,
    count: wardrobe.filter(i => i.category === cat).length
  }));
  const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#14b8a6'];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus("Analyzing...");

    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      const base64 = await base64Promise;
      const base64Data = base64.split(',')[1];

      setUploadStatus("Analyzing with AI...");
      const analysis = await analyzeClothingImage(base64Data);
      
      setUploadStatus("Uploading image...");
      const cloudUrl = await uploadImageToCloudinary(file);

      setUploadStatus("Saving to wardrobe...");
      await addToWardrobe({
        id: '',
        imageUrl: cloudUrl,
        category: analysis.category as ClothingCategory || ClothingCategory.UNKNOWN,
        color: analysis.color,
        season: analysis.season as any,
        tags: analysis.tags
      });
      
      setUploadStatus("Done! Item added to wardrobe.");
      setTimeout(() => setUploadStatus(''), 2000);
      
    } catch (error) {
      console.error("Upload error:", error);
      setUploadStatus("");
      alert(`Failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setIsUploading(false);
      if(fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filteredItems = filter === 'All' 
    ? wardrobe 
    : wardrobe.filter(item => item.category === filter);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50 pb-20">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/30 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Header */}
      <div className="relative z-10 bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-8 text-white shadow-lg">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Sparkles size={32} />
              My Wardrobe
            </h1>
            <p className="text-indigo-100 mt-1">
              {selectedItemId ? "Ask AI about the selected item!" : "Select an item to ask AI"}
            </p>
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-white/20 text-white p-4 rounded-full shadow-lg hover:bg-white/30 transition-all duration-300 disabled:opacity-50 group backdrop-blur-sm border border-white/30"
          >
            {isUploading ? (
              <Loader2 className="animate-spin" size={24} />
            ) : (
              <div className="relative">
                <Camera size={24} />
                <Plus className="absolute -bottom-1 -right-1 text-white" size={14} />
              </div>
            )}
          </button>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
        </div>

        {/* Stats Chart */}
        <div className="h-40 bg-white/10 backdrop-blur-sm rounded-2xl p-4">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statsData}>
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.3)" />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {statsData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="relative z-10 px-6 py-6 bg-white/40 backdrop-blur-sm border-b border-white/50 sticky top-0">
        <div className="flex space-x-2 overflow-x-auto no-scrollbar">
          {['All', ...Object.values(ClothingCategory).filter(c => c !== 'Unknown')].map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat as any)}
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                filter === cat 
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 scale-105' 
                  : 'bg-white/60 text-gray-700 hover:bg-white/80 border border-gray-200/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 px-6 py-8 max-w-6xl mx-auto">
        {isUploading && (
          <div className="mb-8 bg-white backdrop-blur-sm p-5 rounded-2xl shadow-lg border border-indigo-200 flex items-center justify-center space-x-4 animate-in fade-in slide-in-from-top-2">
            <Loader2 className="animate-spin text-indigo-600" size={24} />
            <div>
              <p className="text-sm font-bold text-indigo-900">{uploadStatus}</p>
              <p className="text-xs text-gray-600 mt-0.5">This may take a moment...</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item, index) => {
            const isSelected = selectedItemId === item.id;
            
            return (
              <div 
                key={item.id} 
                className="group relative animate-in fade-in zoom-in-50 duration-500" 
                style={{ animationDelay: `${index * 30}ms` }}
                // --- NEW: Click handler ---
                onClick={() => handleItemClick(item)}
              >
                <div className={`
                  bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border h-full flex flex-col hover:-translate-y-1 cursor-pointer
                  ${isSelected ? 'border-indigo-500 ring-2 ring-indigo-500 ring-offset-2' : 'border-gray-100'}
                `}>
                  {/* Image Container */}
                  <div className="aspect-square rounded-t-2xl overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 relative">
                    <img 
                      src={item.imageUrl} 
                      alt={item.category} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                    />
                    
                    {/* Selected Indicator */}
                    {isSelected && (
                      <div className="absolute inset-0 bg-indigo-900/20 flex items-center justify-center">
                        <CheckCircle2 className="text-white drop-shadow-md" size={48} />
                      </div>
                    )}
                    
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300" />
                    
                    {/* Delete button (Stop Propagation so it doesn't select item) */}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation(); 
                        removeFromWardrobe(item.id);
                        if (isSelected) {
                            setSelectedItemId(null);
                            setContextImage(null);
                        }
                      }}
                      className="absolute top-3 right-3 bg-white/80 backdrop-blur-sm p-2.5 rounded-xl text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-red-50 shadow-lg z-20"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* Info */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2.5 py-1 rounded-lg inline-block">
                        {item.category}
                      </span>
                      <p className="text-xs text-gray-600 mt-2 capitalize font-medium">
                        <span className="text-indigo-600 font-bold">{item.color}</span> • {item.season}
                      </p>
                    </div>
                    
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.tags.slice(0, 2).map(t => (
                        <span key={t} className="text-[11px] bg-gradient-to-r from-purple-100 to-pink-100 px-2 py-0.5 rounded-full text-purple-700 font-medium">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Empty State ... (kept same as original) */}
        {filteredItems.length === 0 && !isUploading && (
           <div className="text-center py-20">
             {/* ... existing empty state code ... */}
             <p className="text-gray-500">No items found.</p>
           </div>
        )}
      </div>
    </div>
  );
};