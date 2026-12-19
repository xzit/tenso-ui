"use client";

import { useSyncExternalStore } from "react";

/** A value kept in localStorage, shared live by every component that reads it, in this tab and others. */
export interface StoredValue<T> {
  /** What this tab last wrote, or else what localStorage holds, parsed. Stable while unchanged. */
  get(): T;
  /** Saves the value and notifies every reader. */
  set(value: T): void;
  /** Forgets the parsed value, so the next read parses localStorage again (when `parse` changed). */
  reload(): void;
  /** The value, live; `serverValue` on the server and while hydrating. */
  useValue(): T;
}

/**
 * Creates a localStorage-backed value for useSyncExternalStore. The parsed
 * value is cached until it is written here or in another tab, so readers get
 * the same object back, and a write still lasts for the page when storage is
 * blocked or full.
 */
export function storedValue<T>(options: {
  key: string;
  /** Turns the stored text (null when there is none) into a value; must not throw. */
  parse: (raw: string | null) => T;
  serialize: (value: T) => string;
  serverValue: T;
}): StoredValue<T> {
  const { key, parse, serialize, serverValue } = options;
  const listeners = new Set<() => void>();
  let cached: { value: T } | null = null;

  function emit() {
    for (const listener of listeners) listener();
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== key) return;
    cached = null;
    emit();
  }

  function subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  }

  function get(): T {
    if (cached) return cached.value;
    let raw: string | null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      raw = null;
    }
    cached = { value: parse(raw) };
    return cached.value;
  }

  function set(value: T) {
    cached = { value };
    try {
      localStorage.setItem(key, serialize(value));
    } catch {
      // Blocked or full: the cached value lasts until the page changes.
    }
    emit();
  }

  const getServerValue = () => serverValue;

  return {
    get,
    set,
    reload: () => {
      cached = null;
    },
    useValue: () => useSyncExternalStore(subscribe, get, getServerValue),
  };
}
