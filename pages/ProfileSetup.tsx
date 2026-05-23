import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../services/store';
import { uploadImageToCloudinary } from '../services/cloudinaryService';
import { Check, Camera, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';

const STYLES = ['Minimalist', 'Streetwear', 'Boho', 'Vintage', 'Formal', 'Athleisure', 'Chic', 'Grunge'];

export const ProfileSetup: React.FC = () => {
  const { user, updateUser } = useStore();
  const navigate = useNavigate();

  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(user?.profileImage || '');

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileImage(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const toggleStyle = (style: string) => {
    setSelectedStyles(prev =>
      prev.includes(style) ? prev.filter(s => s !== style) : [...prev, style]
    );
  };

  const [measurements, setMeasurements] = useState({
    height: '',
    weight: '',
    chest: '',
    waist: ''
  });

  const updateMeasurement = (field: string, value: string) => {
    setMeasurements(prev => ({ ...prev, [field]: value }));
  };

  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.preferences?.length) setSelectedStyles(user.preferences);
      if (user.measurements)
        setMeasurements({
          height: user.measurements.height || '',
          weight: user.measurements.weight || '',
          chest: user.measurements.chest || '',
          waist: user.measurements.waist || ''
        });
    }
  }, [user]);

  const handleComplete = async () => {
    setErrorMessage('');

    if (!measurements.height) {
      setErrorMessage("Please enter at least your height.");
      return;
    }

    setIsSubmitting(true);
    let uploadedImageUrl = user?.profileImage || '';

    if (profileImage) {
      try {
        uploadedImageUrl = await uploadImageToCloudinary(profileImage);
      } catch (err) {
        setErrorMessage('Image upload failed — try again.');
        setIsSubmitting(false);
        return;
      }
    }

    const res: any = await updateUser({
      preferences: selectedStyles,
      measurements,
      hasCompletedOnboarding: true,
      profileImage: uploadedImageUrl
    });

    if (!res || !res.success) {
      setErrorMessage(res?.error || 'Failed to save profile — please try again.');
      setIsSubmitting(false);
      return;
    }

    setTimeout(() => {
      navigate('/', { replace: true });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 pb-20 overflow-hidden relative">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/40 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/40 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 px-6 py-8 max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-10 animate-in fade-in slide-in-from-top-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-900 to-purple-900 bg-clip-text text-transparent mb-2 flex items-center gap-2">
            <Sparkles className="text-indigo-600" size={32} />
            Your Style DNA
          </h1>
          <p className="text-gray-600 text-lg">
            Tell us about your style and we'll personalize your AI recommendations.
          </p>
        </div>

        {/* PROFILE IMAGE UPLOAD */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-8 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex flex-col items-center">
            <div className="relative w-32 h-32 mb-6 group">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full blur-lg opacity-0 group-hover:opacity-30 transition-opacity"></div>
              <img
                src={previewUrl || "https://via.placeholder.com/150?text=Profile"}
                className="relative w-32 h-32 rounded-full object-cover border-4 border-indigo-100 shadow-lg"
              />

              <label className="absolute bottom-0 right-0 bg-gradient-to-r from-indigo-600 to-purple-600 p-3 rounded-full cursor-pointer shadow-lg hover:shadow-xl transition-all hover:scale-110 border border-white">
                <Camera size={18} className="text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
            </div>

            <p className="text-gray-600 text-sm font-medium">Add a profile picture</p>
            <p className="text-gray-500 text-xs mt-1">(Optional but recommended)</p>
          </div>
        </div>

        {/* STYLE PREFERENCES */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-8 animate-in fade-in slide-in-from-bottom-4 delay-100">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center text-white">
              ✨
            </div>
            Choose Your Styles
          </h2>
          <p className="text-gray-600 text-sm mb-6">Select at least one style (required)</p>
          
          <div className="grid grid-cols-2 gap-3">
            {STYLES.map(style => {
              const isSelected = selectedStyles.includes(style);
              return (
                <button
                  key={style}
                  onClick={() => toggleStyle(style)}
                  className={`p-4 rounded-xl border-2 transition-all duration-300 flex items-center justify-between font-medium group ${isSelected
                      ? 'border-indigo-600 bg-gradient-to-br from-indigo-50 to-purple-50 text-indigo-700 shadow-md' 
                      : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-indigo-300 hover:bg-indigo-50'
                    }`}
                >
                  <span>{style}</span>
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected 
                      ? 'bg-indigo-600 border-indigo-600' 
                      : 'border-gray-300 group-hover:border-indigo-400'
                  }`}>
                    {isSelected && <Check size={14} className="text-white" />}
                  </div>
                </button>
              );
            })}
          </div>
          
          {selectedStyles.length > 0 && (
            <div className="mt-4 p-3 bg-indigo-50 rounded-lg border border-indigo-200">
              <p className="text-sm text-indigo-700 font-medium">{selectedStyles.length} style{selectedStyles.length !== 1 ? 's' : ''} selected</p>
            </div>
          )}
        </div>

        {/* MEASUREMENTS */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 mb-8 animate-in fade-in slide-in-from-bottom-4 delay-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center text-white">
              📏
            </div>
            Your Measurements
          </h2>
          <p className="text-gray-600 text-sm mb-6">Height is required, others are optional</p>

          <div className="space-y-4">
            {Object.keys(measurements).map(key => (
              <div key={key} className="group">
                <label className="block mb-2 text-gray-700 capitalize font-semibold text-sm">
                  {key} {key === 'weight' ? '(kg)' : '(cm)'}
                  {key === 'height' && <span className="text-red-500">*</span>}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={(measurements as any)[key]}
                    placeholder={`Enter your ${key}`}
                    onChange={e => updateMeasurement(key, e.target.value)}
                    className="w-full p-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {errorMessage && (
          <div className="mb-8 p-4 bg-red-50 border-2 border-red-300 text-red-700 rounded-xl text-sm flex items-start gap-3 animate-in fade-in">
            <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* SUBMIT BUTTON */}
        <button
          onClick={handleComplete}
          disabled={selectedStyles.length === 0 || isSubmitting}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-lg ${
            selectedStyles.length > 0 && !isSubmitting
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-xl hover:scale-105' 
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Setting up...</span>
            </>
          ) : (
            <>
              <span>Start Exploring</span>
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>

        <p className="text-center text-gray-600 text-xs mt-6">
          You can update these settings anytime in your profile
        </p>
      </div>
    </div>
  );
};
