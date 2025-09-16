import { useEffect, useRef } from 'react';

const useIntervalAsync = (callback: () => Promise<void> | void, delay: number | null) => {
  const savedCallback = useRef<() => Promise<void> | void>(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    const tick = async () => {
      if (savedCallback.current) {
        await savedCallback.current();
      }
    };

    if (delay !== null) {
      const id = setInterval(tick, delay);
      return () => clearInterval(id);
    }
  }, [delay]);
};

export default useIntervalAsync;