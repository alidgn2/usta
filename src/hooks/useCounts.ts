import { createContext, useContext } from 'react';

export const Inbox = createContext({ counts: {} as Record<string, number>, total: 0, refresh: () => {} });
export const useCounts = () => useContext(Inbox);
