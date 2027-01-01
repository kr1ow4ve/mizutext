import React, { useEffect } from 'react';
import { useTaskStore } from '../../store/useTaskStore';

interface TabRendererProps {
  children: React.ReactNode;
  onOpenNote?: (noteId: string) => void;
  tabName: string;
}

export const TabRenderer: React.FC<TabRendererProps> = ({ children, onOpenNote, tabName }) => {
  // Call all necessary hooks here to ensure consistent order
  const loadTasks = useTaskStore((state) => state.loadTasks);
  
  // This useEffect ensures hooks are always called
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {React.isValidElement(children)
        ? React.cloneElement(children, { onOpenNote, tabName })
        : children}
    </div>
  );
}
