import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

// Define the shape of the data a page can "broadcast"
type PageContext = {
  screenName: string;
  data: any; // e.g., { trendingItems: 5, currentOutfit: "Casual" }
};

// Define the shape of actions a page can "perform"
type ActionRegistry = {
  [key: string]: (params: any) => Promise<any> | any;
};

interface VoiceBridgeType {
  // Methods for Pages to call
  setPageContext: (name: string, data: any) => void;
  registerActions: (actions: ActionRegistry) => void;
  
  // Methods for the AI (FashionStylist) to call
  currentPage: PageContext;
  executeAction: (actionName: string, params?: any) => Promise<any>;
}

const VoiceBridgeContext = createContext<VoiceBridgeType | null>(null);

export const VoiceBridgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // The current state of the screen (what the AI "sees")
  const [currentPage, setCurrentPage] = useState<PageContext>({ screenName: 'loading', data: {} });
  
  // Actions available on the current screen (what the AI "can do")
  // We use useRef so these don't trigger re-renders constantly
  const actionsRef = useRef<ActionRegistry>({});

  // Pages call this to update what the AI sees
  const setPageContext = useCallback((screenName: string, data: any) => {
    // Only update if data actually changed to prevent loops
    setCurrentPage(prev => {
      if (prev.screenName === screenName && JSON.stringify(prev.data) === JSON.stringify(data)) {
        return prev;
      }
      return { screenName, data };
    });
  }, []);

  // Pages call this to register their specific buttons/functions
  const registerActions = useCallback((newActions: ActionRegistry) => {
    actionsRef.current = newActions; // Overwrite actions when page changes
  }, []);

  // The AI calls this to actually trigger a function
  const executeAction = useCallback(async (actionName: string, params: any) => {
    const action = actionsRef.current[actionName];
    if (!action) {
      throw new Error(`Action '${actionName}' is not available on the ${currentPage.screenName} screen.`);
    }
    console.log(`Voice Bridge: Executing ${actionName} with`, params);
    return await action(params);
  }, [currentPage.screenName]);

  return (
    <VoiceBridgeContext.Provider value={{ setPageContext, registerActions, currentPage, executeAction }}>
      {children}
    </VoiceBridgeContext.Provider>
  );
};

// Hook to easily use this in other files
export const useVoiceBridge = () => {
  const context = useContext(VoiceBridgeContext);
  if (!context) throw new Error("useVoiceBridge must be used within a VoiceBridgeProvider");
  return context;
};