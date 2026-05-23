import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom'; // Added
import { useStore } from '../services/store';
import { Heart, MessageCircle, Share2, Search, Upload, X, Send, User, MoreVertical } from 'lucide-react';
import { useVoiceBridge } from '../Context/VoiceBridgeContext';
import { LayoutContextType } from '../components/Layout'; // Added

interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  imageUrl: string;
  caption: string;
  tags: string[];
  likes: number;
  comments: CommunityComment[];
  liked: boolean;
  createdAt: string;
}

interface CommunityComment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  text: string;
  likes: number;
  replies: CommunityReply[];
  createdAt: string;
}

interface CommunityReply {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

// Mock posts data
const MOCK_POSTS: CommunityPost[] = [
  {
    id: '1',
    userId: 'user1',
    userName: 'Sarah Chen',
    userAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    imageUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=600',
    caption: 'Casual Friday vibes! Love how the colors match 💛',
    tags: ['casual', 'minimalist', 'colors'],
    likes: 342,
    liked: false,
    comments: [],
    createdAt: '4 hours ago'
  },
  {
    id: '2',
    userId: 'user3',
    userName: 'Jordan Lee',
    userAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan',
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&q=80&w=600',
    caption: 'Feeling the boho vibes today ✨ #ootd',
    tags: ['boho', 'vintage', 'ootd'],
    likes: 567,
    liked: false,
    comments: [],
    createdAt: '6 hours ago'
  },
];

const PostCard: React.FC<{ post: CommunityPost; onLike: (id: string) => void; onComment: (id: string) => void; onImageClick: () => void }> = ({ 
  post, 
  onLike, 
  onComment,
  onImageClick 
}) => {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [liked, setLiked] = useState(post.liked);
  const [likeCount, setLikeCount] = useState(post.likes);

  const handleLike = () => {
    setLiked(!liked);
    setLikeCount(liked ? likeCount - 1 : likeCount + 1);
    onLike(post.id);
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 mb-6 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <img
            src={post.userAvatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'}
            alt={post.userName}
            className="w-10 h-10 rounded-full border border-gray-200"
          />
          <div>
            <p className="font-bold text-gray-900 text-sm">{post.userName}</p>
            <p className="text-xs text-gray-500">{post.createdAt}</p>
          </div>
        </div>
        <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <MoreVertical size={18} className="text-gray-400" />
        </button>
      </div>

      <div 
        className="relative overflow-hidden h-96 bg-gray-100 group cursor-pointer"
        onClick={onImageClick}
      >
        <img
          src={post.imageUrl}
          alt={post.caption}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
            <span className="text-white bg-black/50 px-3 py-1 rounded-full text-xs backdrop-blur-md">Click to let AI see</span>
        </div>
      </div>

      <div className="p-4">
        <div className="flex flex-wrap gap-2 mb-3">
          {post.tags.map(tag => (
            <span key={tag} className="text-xs bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full font-medium">
              #{tag}
            </span>
          ))}
        </div>

        <p className="text-gray-900 text-sm mb-4">{post.caption}</p>

        <div className="flex items-center justify-between py-3 border-t border-b border-gray-100">
          <button
            onClick={handleLike}
            className="flex items-center gap-2 text-sm font-medium hover:text-red-600 transition-colors group"
          >
            <Heart
              size={20}
              className={`transition-all ${liked ? 'fill-red-600 text-red-600' : 'text-gray-400 group-hover:text-red-600'}`}
            />
            <span className={liked ? 'text-red-600' : 'text-gray-600'}>{likeCount}</span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-indigo-600 transition-colors"
          >
            <MessageCircle size={20} />
            <span>{post.comments.length}</span>
          </button>
        </div>

        {showComments && (
          <div className="mt-4 space-y-4 animate-in fade-in">
            {/* Comments simplified for this example */}
             <p className="text-xs text-gray-400">Comments area...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export const Community: React.FC = () => {
  const { user } = useStore();
  const [posts, setPosts] = useState<CommunityPost[]>(MOCK_POSTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [caption, setCaption] = useState('');
  const [tags, setTags] = useState('');

  // --- AI INTEGRATION ---
  const { setPageContext, registerActions } = useVoiceBridge();
  const { setContextImage } = useOutletContext<LayoutContextType>();

  const filteredPosts = posts.filter(post =>
    post.caption.toLowerCase().includes(searchQuery.toLowerCase()) ||
    post.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
    post.userName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    // 1. Tell AI about the visible posts
    setPageContext('Community Feed', {
      visiblePostsCount: filteredPosts.length,
      searchQuery: searchQuery,
      // Provide a summary of visible posts for context
      postsSummary: filteredPosts.slice(0, 3).map(p => ({
        user: p.userName,
        caption: p.caption,
        likes: p.likes
      }))
    });

    // 2. Register Actions
    registerActions({
      'searchPosts': ({ query }: { query: string }) => {
        setSearchQuery(query);
        return `Searching for ${query}.`;
      },
      'openUpload': () => {
        setShowUploadModal(true);
        return "Opened the upload window.";
      },
      'likeFirstPost': () => {
        if (filteredPosts.length > 0) {
           handleLike(filteredPosts[0].id);
           return "I've liked the first post for you.";
        }
        return "No posts visible.";
      }
    });
  }, [setPageContext, registerActions, filteredPosts, searchQuery]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUploadPost = () => {
    if (!selectedFile || !caption) {
      alert('Please add an image and caption');
      return;
    }

    const newPost: CommunityPost = {
      id: String(posts.length + 1),
      userId: user?.id || 'user-' + Date.now(),
      userName: user?.name || 'Anonymous',
      userAvatar: user?.profileImage,
      imageUrl: previewUrl,
      caption,
      tags: tags.split(',').map(t => t.trim()).filter(t => t),
      likes: 0,
      liked: false,
      comments: [],
      createdAt: 'now'
    };

    setPosts([newPost, ...posts]);
    setShowUploadModal(false);
    setSelectedFile(null);
    setPreviewUrl('');
    setCaption('');
    setTags('');
  };

  const handleLike = (postId: string) => {
    console.log('Liked post:', postId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-indigo-50 to-purple-50 pb-20 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-200/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 bg-gradient-to-r from-indigo-600 to-purple-600 text-white pb-8 pt-6 px-6 shadow-lg">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Community Outfits</h1>
          <p className="text-indigo-100">Share your style, get inspired by others, and connect with fashion lovers!</p>
        </div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search outfits, tags, or people..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium"
            />
          </div>

          <button
            onClick={() => setShowUploadModal(true)}
            className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center gap-2 whitespace-nowrap"
          >
            <Upload size={20} />
            Share Outfit
          </button>
        </div>

        <div>
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                onLike={handleLike} 
                onComment={() => {}}
                // Let AI see the image when user clicks it
                onImageClick={() => setContextImage(post.imageUrl)}
              />
            ))
          ) : (
            <div className="text-center py-20">
              <MessageCircle className="mx-auto mb-4 text-gray-400" size={48} />
              <p className="text-lg font-bold text-gray-900">No posts found</p>
              <p className="text-gray-600 mt-2">Try a different search or share your first outfit!</p>
            </div>
          )}
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">Share Your Outfit</h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {previewUrl ? (
                <div className="relative">
                  <img src={previewUrl} alt="Preview" className="w-full rounded-xl object-cover max-h-80" />
                  <button
                    onClick={() => {
                      setPreviewUrl('');
                      setSelectedFile(null);
                    }}
                    className="absolute top-2 right-2 bg-red-600 text-white p-2 rounded-full hover:bg-red-700 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <label className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                  <Upload className="mx-auto mb-2 text-gray-400" size={32} />
                  <p className="font-bold text-gray-900">Click to upload image</p>
                  <p className="text-xs text-gray-600 mt-1">PNG, JPG, GIF up to 10MB</p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Caption</label>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption for your outfit..."
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none resize-none h-20 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="casual, minimalist, colors..."
                  className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="flex-1 py-3 border-2 border-gray-200 rounded-xl font-bold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUploadPost}
                  className="flex-1 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold hover:shadow-lg transition-all"
                >
                  Post Outfit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
