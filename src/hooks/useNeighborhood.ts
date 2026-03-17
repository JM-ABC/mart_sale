import { useState } from 'react';

const KEY = 'neighborhood';

export function useNeighborhood() {
  const [neighborhood, setNeighborhoodState] = useState<string | null>(
    () => localStorage.getItem(KEY)
  );

  const setNeighborhood = (value: string) => {
    localStorage.setItem(KEY, value);
    setNeighborhoodState(value);
  };

  return { neighborhood, setNeighborhood };
}
