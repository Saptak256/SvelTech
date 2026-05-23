import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider, useStore } from './services/store';
import { Layout } from './components/Layout';
import { FashionStylist } from './components/FashionStylist'; // <--- CHANGE 1: Import Added
import { VoiceBridgeProvider } from './Context/VoiceBridgeContext'; // <--- Import

// Pages
import { Home } from './pages/Home';
import { Onboarding } from './pages/Onboarding';
import { Auth } from './pages/Auth';
import { VerifySent } from './pages/VerifySent';
import { ProfileSetup } from './pages/ProfileSetup';
import { Wardrobe } from './pages/Wardrobe';
import { OutfitGenerator } from './pages/OutfitGenerator';
import { Profile } from './pages/Profile';
import { Community } from './pages/Community';

const Splash: React.FC = () => {
    return (
        <div className="h-screen w-full bg-indigo-600 flex flex-col items-center justify-center text-white">
            <h1 className="text-4xl font-bold tracking-tight animate-bounce">Lumina</h1>
            <p className="text-indigo-200 mt-2">Your AI Style Companion</p>
        </div>
    )
}

const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
    const { isAuthenticated, user, isLoading } = useStore();
    
    if (isLoading) return <div className="h-screen w-full flex items-center justify-center bg-gray-50"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div></div>;

    if (!isAuthenticated) return <Navigate to="/onboarding" replace />;
    if (isAuthenticated && user && !user.hasCompletedOnboarding) return <Navigate to="/profile-setup" replace />;
    return children;
};

const AppRoutes = () => {
    const { isAuthenticated, isLoading } = useStore();
    // Local loading state just for minimal splash duration
    const [splashShowing, setSplashShowing] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setSplashShowing(false), 2000);
        return () => clearTimeout(timer);
    }, []);

    if (splashShowing) return <Splash />;

    return (
        <Routes>
            <Route path="/auth" element={!isLoading && isAuthenticated ? <Navigate to="/" /> : <Auth />} />
            <Route path="/auth/verify" element={<VerifySent />} />
            
            <Route element={<Layout />}>
                <Route path="/onboarding" element={!isLoading && isAuthenticated ? <Navigate to="/" /> : <Onboarding />} />
                <Route path="/profile-setup" element={<ProfileSetup />} />
                
                <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
                <Route path="/wardrobe" element={<ProtectedRoute><Wardrobe /></ProtectedRoute>} />
                <Route path="/generator" element={<ProtectedRoute><OutfitGenerator /></ProtectedRoute>} />
                <Route path="/community" element={<ProtectedRoute><Community /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to="/" />} />
            </Route>
        </Routes>
    );
};

const App: React.FC = () => {
  return (
    <StoreProvider>
      <VoiceBridgeProvider> {/* <--- Wrap everything here */}
        <HashRouter>
            <AppRoutes />
        </HashRouter>
      </VoiceBridgeProvider>
    </StoreProvider>
  );
};

export default App;
