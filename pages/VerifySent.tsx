import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

export const VerifySent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = (location.state as any)?.email || '';

  return (
    <div className="h-full flex flex-col justify-center items-center p-6 bg-white text-center">
      <div className="max-w-md">
        <h1 className="text-3xl font-bold mb-4">Verification Email Sent</h1>
        <p className="text-gray-600 mb-6">We sent a verification email {email ? `to ${email}` : ''}. Please check your inbox and click the verification link before signing in.</p>

        <div className="space-y-3">
          <button
            onClick={() => navigate('/auth')}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold"
          >
            OK — Go to Sign In
          </button>

          <button
            onClick={() => window.open('https://app.supabase.com', '_blank')}
            className="w-full border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold"
          >
            Open Email Provider / Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
