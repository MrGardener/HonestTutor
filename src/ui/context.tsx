import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { Repo } from '../data/repo';
import type { Settings } from '../data/types';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
}

export interface PromptOptions {
  title: string;
  label: string;
  initial?: string;
  confirmLabel: string;
}

export interface AppApi {
  repo: Repo;
  settings: Settings;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  go(path: string, opts?: { replace?: boolean }): void;
  back(): void;
  toast(message: string, undo?: () => void | Promise<void>): void;
  confirm(opts: ConfirmOptions): Promise<boolean>;
  prompt(opts: PromptOptions): Promise<string | null>;
}

export const AppContext = createContext<AppApi | null>(null);

export function useApp(): AppApi {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('AppContext missing');
  return ctx;
}
