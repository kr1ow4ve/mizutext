import React, { useEffect } from 'react';
import { useTaskStore } from '../../store/useTaskStore';

interface TabWrapperProps {
  children: React.ReactNode;
  onOpenNote?: (noteId: string) => void;
}

export const TabWrapper: React.FC<TabWrapperProps> = ({ children, onOpenNote }) => {
  // Ensure all hooks are called unconditionally to maintain consistent order
  const { loadTasks } = useTaskStore();
  
  useEffect(() => {
    // This effect runs on every render to maintain hook consistency
    loadTasks();
  }, [loadTasks]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {React.isValidElement(children)
        ? React.cloneElement(children, { onOpenNote })
        : children}
    </div>
  );
}
