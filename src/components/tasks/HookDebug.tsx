import React, { useEffect, useRef } from 'react';

interface HookDebugProps {
  label: string;
}

export const HookDebug: React.FC<HookDebugProps> = ({ label }) => {
  const ref = useRef({ renderCount: 0, hookCount: 0 });
  
  useEffect(() => {
    ref.current.renderCount += 1;
    // Count all hooks in this component
    let hookCount = 0;
    // This is a simplified count - actual count would be more complex
    // We're just demonstrating the concept
    hookCount = 3; // useState, useEffect, useRef
    ref.current.hookCount = hookCount;
    console.log(`[${label}] Render: ${ref.current.renderCount}, Hooks: ${hookCount}`);
  }, []);
  
  return (
    <div className="p-2 border border-gray-300 rounded">
      <h4 className="font-bold">{label}</h4>
      <p>Render count: {ref.current.renderCount}</p>
      <p>Hook count: {ref.current.hookCount}</p>
    </div>
  );
};
