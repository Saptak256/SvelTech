import React from 'react';
import { useStore } from '../services/store';
import { User as UserIcon, Settings, LogOut, Heart, Edit3, Mail, Badge } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Profile: React.FC = () => {
  const { user, logout, favorites } = useStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth', { replace: true, state: { fromLogout: true } });
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50 pb-20">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/30 rounded-full blur-3xl animate-pulse"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-10 text-white shadow-lg">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-indigo-100 mt-1">Manage your style preferences</p>
        </div>

        <div className="px-6 py-8 max-w-2xl mx-auto space-y-6">
          {/* PROFILE CARD */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 hover:shadow-xl transition-shadow">
            <div className="flex items-center space-x-6 mb-6">
              <div className="relative">
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt="Profile"
                    className="w-28 h-28 rounded-2xl object-cover border-4 border-indigo-100 shadow-lg"
                  />
                ) : (
                  <div className="w-28 h-28 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-2xl flex items-center justify-center text-white shadow-lg border-4 border-indigo-100">
                    <UserIcon size={56} />
                  </div>
                )}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-2xl font-bold text-gray-900">{user.name || 'Style User'}</h2>
                  <Badge className="bg-indigo-100 text-indigo-700" size={18} />
                </div>
                {user.name && (
                  <p className="text-sm text-indigo-600 font-medium mb-1">@{user.name}</p>
                )}
                <div className="flex items-center gap-1 text-gray-500 text-sm">
                  <Mail size={16} />
                  {user.email}
                </div>
              </div>

              <button
                onClick={() => navigate('/profile-setup')}
                className="p-3 bg-indigo-100 text-indigo-600 rounded-xl hover:bg-indigo-200 transition-colors shadow-md"
                title="Edit profile"
              >
                <Edit3 size={20} />
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-gray-100">
              <div className="text-center py-3 bg-indigo-50 rounded-lg">
                <p className="text-2xl font-bold text-indigo-600">{favorites.length}</p>
                <p className="text-xs text-gray-600 mt-1">Saved Items</p>
              </div>
              <div className="text-center py-3 bg-purple-50 rounded-lg">
                <p className="text-2xl font-bold text-purple-600">{user.preferences?.length || 0}</p>
                <p className="text-xs text-gray-600 mt-1">Styles</p>
              </div>
              <div className="text-center py-3 bg-pink-50 rounded-lg">
                <p className="text-2xl font-bold text-pink-600">●</p>
                <p className="text-xs text-gray-600 mt-1">Active</p>
              </div>
            </div>
          </div>

          {/* PREFERENCES */}
          {user.preferences && user.preferences.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-shadow">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center text-white">
                  ✨
                </div>
                Your Style
              </h3>
              <div className="flex flex-wrap gap-2">
                {user.preferences.map(pref => (
                  <span
                    key={pref}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 rounded-full text-sm font-medium border border-indigo-200 hover:border-indigo-400 transition-colors"
                  >
                    {pref}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* MEASUREMENTS */}
          {user.measurements && Object.values(user.measurements).some(v => !!v) && (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-shadow">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center text-white">
                  📏
                </div>
                Measurements
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(user.measurements).map(([key, val]) =>
                  val ? (
                    <div
                      key={key}
                      className="p-4 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border border-blue-100 hover:border-blue-300 transition-colors"
                    >
                      <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">{key}</p>
                      <p className="text-lg font-bold text-blue-600 mt-2">
                        {val}
                        <span className="text-xs text-gray-600 ml-1">
                          {key === 'weight' ? 'kg' : 'cm'}
                        </span>
                      </p>
                    </div>
                  ) : null
                )}
              </div>
            </div>
          )}

          {/* SAVED ITEMS */}
          {favorites.length > 0 && (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 hover:shadow-xl transition-shadow">
              <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                <Heart className="text-red-500" size={20} />
                Saved Items
              </h3>
              <p className="text-2xl font-bold text-red-500">{favorites.length}</p>
              <p className="text-xs text-gray-600 mt-1">Items you've liked</p>
            </div>
          )}

          {/* ACTION BUTTONS */}
          <div className="space-y-3 pt-6 border-t border-gray-200">
            <button
              onClick={() => navigate('/profile-setup')}
              className="w-full flex items-center gap-3 p-4 bg-indigo-50 text-indigo-700 rounded-xl hover:bg-indigo-100 transition-colors font-medium border border-indigo-200"
            >
              <Edit3 size={20} />
              <span>Edit Profile</span>
            </button>

            <button className="w-full flex items-center gap-3 p-4 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 transition-colors font-medium border border-blue-200">
              <Settings size={20} />
              <span>Settings</span>
            </button>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 p-4 bg-red-50 text-red-700 rounded-xl hover:bg-red-100 transition-colors font-medium border border-red-200"
            >
              <LogOut size={20} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
