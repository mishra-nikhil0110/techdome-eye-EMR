'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { AutoSaver } from './auto-saver';
import type { SaveStatus } from './auto-saver';

interface Flushable {
  readonly hasUnsavedChanges: boolean;
  readonly flush: () => Promise<boolean>;
}

interface SaveCenter {
  readonly statuses: ReadonlyMap<string, SaveStatus>;
  readonly report: (key: string, status: SaveStatus) => void;
  readonly register: (key: string, saver: Flushable) => () => void;
  readonly flushAll: () => Promise<boolean>;
}

const SaveCenterContext = createContext<SaveCenter | undefined>(undefined);

export function SaveCenterProvider({ children }: Readonly<{ children: ReactNode }>) {
  const savers = useRef(new Map<string, Flushable>());
  const [statuses, setStatuses] = useState<ReadonlyMap<string, SaveStatus>>(new Map());

  const report = useCallback((key: string, status: SaveStatus) => {
    setStatuses((current) => new Map(current).set(key, status));
  }, []);
  const register = useCallback((key: string, saver: Flushable) => {
    savers.current.set(key, saver);
    return () => {
      savers.current.delete(key);
      void saver.flush();
    };
  }, []);
  const flushAll = useCallback(async () => {
    const results = await Promise.all([...savers.current.values()].map((saver) => saver.flush()));
    return results.every(Boolean);
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if ([...savers.current.values()].some((saver) => saver.hasUnsavedChanges)) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
    };
  }, []);

  const center = useMemo(
    () => ({ statuses, report, register, flushAll }),
    [statuses, report, register, flushAll],
  );
  return <SaveCenterContext value={center}>{children}</SaveCenterContext>;
}

export function useSaveCenter(): SaveCenter {
  const center = useContext(SaveCenterContext);
  if (!center) {
    throw new Error('SaveCenterProvider is missing');
  }
  return center;
}

export function useAutoSaver<T>(
  key: string,
  version: number,
  save: (value: T, version: number) => Promise<number>,
): AutoSaver<T> {
  const { register, report } = useSaveCenter();
  const [saver] = useState(
    () =>
      new AutoSaver<T>(save, version, (status) => {
        report(key, status);
      }),
  );
  useEffect(() => register(key, saver), [key, register, saver]);
  return saver;
}
