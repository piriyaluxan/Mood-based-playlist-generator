import React, { createContext, useContext, useRef } from 'react';
import { toast } from 'sonner';

// ULTIMATE TOAST BLOCKER - Prevents ALL duplicate toasts globally
class GlobalToastBlocker {
  private static instance: GlobalToastBlocker;
  private activeToasts: Set<string> = new Set();
  private toastHistory: Map<string, number> = new Map();
  private readonly COOLDOWNS = {
    drowsiness: 8000,    // 8 seconds
    mood_change: 5000,   // 5 seconds
    music: 3000,         // 3 seconds
    connection: 5000,    // 5 seconds
    manual: 2000,        // 2 seconds for manual actions
    default: 2000        // 2 seconds default
  };

  private constructor() {}

  static getInstance(): GlobalToastBlocker {
    if (!GlobalToastBlocker.instance) {
      GlobalToastBlocker.instance = new GlobalToastBlocker();
    }
    return GlobalToastBlocker.instance;
  }

  private createToastId(category: string, message: string): string {
    // Create unique ID based on category and normalized message
    const normalizedMessage = message.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return `${category}:${normalizedMessage}`;
  }

  canShowToast(category: keyof typeof this.COOLDOWNS, message: string): boolean {
    const toastId = this.createToastId(category, message);
    const now = Date.now();
    const cooldown = this.COOLDOWNS[category] || this.COOLDOWNS.default;

    // Check if this exact toast is currently active
    if (this.activeToasts.has(toastId)) {
      console.log(`🚫 BLOCKED: Toast already active - ${toastId}`);
      return false;
    }

    // Check cooldown period
    const lastShown = this.toastHistory.get(toastId);
    if (lastShown && (now - lastShown) < cooldown) {
      const remaining = Math.ceil((cooldown - (now - lastShown)) / 1000);
      console.log(`🚫 BLOCKED: Toast in cooldown - ${toastId} (${remaining}s remaining)`);
      return false;
    }

    // Allow toast and track it
    this.activeToasts.add(toastId);
    this.toastHistory.set(toastId, now);
    
    console.log(`✅ ALLOWED: Toast shown - ${toastId}`);

    // Auto-remove from active set after a delay
    setTimeout(() => {
      this.activeToasts.delete(toastId);
      console.log(`🔄 CLEANUP: Toast removed from active set - ${toastId}`);
    }, 3000);

    return true;
  }

  showToast(
    type: 'success' | 'error' | 'info',
    message: string,
    category: keyof typeof this.COOLDOWNS,
    options?: any
  ): void {
    if (!this.canShowToast(category, message)) {
      return; // COMPLETELY BLOCK the toast
    }

    try {
      const toastId = this.createToastId(category, message);
      switch (type) {
        case 'success':
          toast.success(message, { ...options, id: toastId });
          break;
        case 'error':
          toast.error(message, { ...options, id: toastId });
          break;
        case 'info':
          toast.info(message, { ...options, id: toastId });
          break;
      }
    } catch (error) {
      console.error('Toast error:', error);
    }
  }

  reset(): void {
    console.log('🔄 RESET: Clearing all toast history and active toasts');
    this.activeToasts.clear();
    this.toastHistory.clear();
    toast.dismiss(); // Dismiss all current toasts
  }

  getStatus(): { active: number; history: number } {
    return {
      active: this.activeToasts.size,
      history: this.toastHistory.size
    };
  }
}

// Toast Context
interface ToastContextType {
  showToast: (
    type: 'success' | 'error' | 'info',
    message: string,
    category?: keyof GlobalToastBlocker['COOLDOWNS'],
    options?: any
  ) => void;
  reset: () => void;
  getStatus: () => { active: number; history: number };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Toast Provider Component
export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const toastBlocker = useRef(GlobalToastBlocker.getInstance());

  const showToast = (
    type: 'success' | 'error' | 'info',
    message: string,
    category: keyof GlobalToastBlocker['COOLDOWNS'] = 'default',
    options?: any
  ) => {
    toastBlocker.current.showToast(type, message, category, options);
  };

  const reset = () => {
    toastBlocker.current.reset();
  };

  const getStatus = () => {
    return toastBlocker.current.getStatus();
  };

  return (
    <ToastContext.Provider value={{ showToast, reset, getStatus }}>
      {children}
    </ToastContext.Provider>
  );
};

// Custom Hook
export const useToast = () => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};