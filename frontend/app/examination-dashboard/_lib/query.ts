"use client"

import * as React from "react"

type QueryState<T> = {
  data: T | undefined
  error: Error | null
  isLoading: boolean
  isFetching: boolean
}

type CacheEntry = {
  data: unknown
  error: Error | null
  updatedAt: number
  promise: Promise<unknown> | null
  listeners: Set<() => void>
  _fetcher?: () => Promise<unknown>
}

const cache = new Map<string, CacheEntry>()

function keyToString(key: unknown[]): string {
  return JSON.stringify(key)
}

function getEntry(key: string): CacheEntry {
  let entry = cache.get(key)
  if (!entry) {
    entry = { data: undefined, error: null, updatedAt: 0, promise: null, listeners: new Set() }
    cache.set(key, entry)
  }
  return entry
}

function notify(entry: CacheEntry) {
  for (const l of entry.listeners) l()
}

export async function invalidateExamQueries(prefix: unknown[]) {
  const prefixStr = JSON.stringify(prefix).slice(0, -1) // match start of array
  const tasks: Promise<void>[] = []
  for (const [k, entry] of cache) {
    if (k.startsWith(prefixStr)) {
      tasks.push(refetchEntry(entry))
    }
  }
  await Promise.all(tasks)
}

async function refetchEntry(entry: CacheEntry, fetcher?: () => Promise<unknown>) {
  // refetch only if we know a fetcher; store fetcher on entry
  const fn = fetcher ?? entry._fetcher
  if (!fn) return
  entry._fetcher = fn
  try {
    const p = fn()
    entry.promise = p
    notify(entry)
    const data = await p
    entry.data = data
    entry.error = null
    entry.updatedAt = Date.now()
  } catch (e) {
    const msg = e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e)
    entry.error = new Error(msg)
  } finally {
    entry.promise = null
    notify(entry)
  }
}

export function useExamQuery<T>(options: {
  queryKey: unknown[]
  queryFn: () => Promise<T>
  enabled?: boolean
}): QueryState<T> & { refetch: () => Promise<void> } {
  const { queryKey, queryFn, enabled = true } = options
  const key = keyToString(queryKey)
  const queryFnRef = React.useRef(queryFn)
  React.useEffect(() => {
    queryFnRef.current = queryFn
  })

  const [, force] = React.useReducer((n) => n + 1, 0)

  React.useEffect(() => {
    const entry = getEntry(key)
    entry._fetcher = () => queryFnRef.current() as Promise<unknown>
    const listener = () => force()
    entry.listeners.add(listener)
    return () => {
      entry.listeners.delete(listener)
    }
  }, [key])

  React.useEffect(() => {
    if (!enabled) return
    const entry = getEntry(key)
    entry._fetcher = () => queryFnRef.current() as Promise<unknown>
    const hasData = entry.updatedAt > 0
    const inflight = entry.promise
    if (!hasData && !inflight) {
      void refetchEntry(entry, () => queryFnRef.current() as Promise<unknown>)
    }
  }, [key, enabled])

  const entry = getEntry(key)
  const data = entry.data as T | undefined
  const isLoading = enabled && entry.updatedAt === 0 && !entry.error
  const isFetching = enabled && !!entry.promise

  const refetch = React.useCallback(async () => {
    const e = getEntry(key)
    await refetchEntry(e, () => queryFnRef.current() as Promise<unknown>)
  }, [key])

  return { data, error: entry.error, isLoading, isFetching, refetch }
}

export function useExamMutation<TArgs, TResult>(options: {
  mutationFn: (args: TArgs) => Promise<TResult>
  onSuccess?: (result: TResult, args: TArgs) => void | Promise<void>
  onError?: (error: Error, args: TArgs) => void
}): {
  mutate: (args: TArgs) => void
  mutateAsync: (args: TArgs) => Promise<TResult>
  isPending: boolean
  error: Error | null
} {
  const [isPending, setIsPending] = React.useState(false)
  const [error, setError] = React.useState<Error | null>(null)
  const optsRef = React.useRef(options)
  React.useEffect(() => {
    optsRef.current = options
  })

  const mutateAsync = React.useCallback(async (args: TArgs) => {
    setIsPending(true)
    setError(null)
    try {
      const result = await optsRef.current.mutationFn(args)
      await optsRef.current.onSuccess?.(result, args)
      return result
    } catch (e) {
      const err = e instanceof Error ? e : new Error((e as { message?: string })?.message ?? String(e))
      setError(err)
      optsRef.current.onError?.(err, args)
      throw err
    } finally {
      setIsPending(false)
    }
  }, [])

  const mutate = React.useCallback((args: TArgs) => {
    void mutateAsync(args).catch(() => {})
  }, [mutateAsync])

  return { mutate, mutateAsync, isPending, error }
}
