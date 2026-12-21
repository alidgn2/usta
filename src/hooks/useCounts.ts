import { createContext, useContext } from 'react';

export type Preview = { preview: string | null; sent_at: string | null };
export const Inbox = createContext({ previews: {} as Record<string, Preview>, counts: {} as Record<string, number>, total: 0, refresh: () => {} });
export const useCounts = () => useContext(Inbox);
