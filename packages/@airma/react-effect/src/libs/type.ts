import type { ModelKey, Store } from '@airma/react-state';
import type {
  ComponentType,
  ExoticComponent,
  LazyExoticComponent,
  ReactNode
} from 'react';

type PCR<T extends PromiseCallback<any> | SessionKey<any>> =
  T extends PromiseCallback<infer R>
    ? R
    : T extends SessionKey<infer C>
      ? PCR<C>
      : never;

type MCC<T extends PromiseCallback<any> | SessionKey<any>> =
  T extends PromiseCallback<any>
    ? T
    : T extends SessionKey<infer C>
      ? C
      : never;

export interface SessionToken {
  status: 'normal' | 'abandon' | 'silent';
  abandon: (tokens?: SessionToken[]) => any;
  silence: () => any;
}

export interface SessionWork {
  online: boolean;
}

export type LazyComponentSupportType<P> = ComponentType<P> | ExoticComponent<P>;

export type PromiseCallback<T> = (...params: any[]) => Promise<T>;

export type SessionType = 'query' | 'mutation';

export type SessionRequest = {
  version: number;
  variables?: any[];
};

export interface SessionInstance<T = any> {
  state: SessionState<T>;
  request: SessionRequest | undefined;
  onlyEndIsFetching: () => SessionState<T> & { request?: SessionRequest };
  setState: (
    s: SessionState<T> & { roundStatus?: 'start' | 'end' }
  ) => SessionState<T> & { request?: SessionRequest };
  trigger: () => SessionState<T> & { request?: SessionRequest };
  execute: (variables: any[]) => SessionState<T> & { request?: SessionRequest };
}

export type SessionKey<E extends PromiseCallback<any>> = ModelKey<
  (state: SessionState) => SessionInstance
> & {
  sessionPayload: [E, { sessionType?: SessionType }];
};

export type SessionStore<E extends PromiseCallback<any>> = Store<
  (state: SessionState) => SessionInstance
> & {
  key: SessionKey<E>;
  sessionPayload: [E, { sessionType?: SessionType }];
};

export type TriggerType = 'mount' | 'update' | 'manual';

export type PromiseData<T = any> = {
  data?: T | undefined;
  variables: any[];
  payload: unknown | undefined;
  error?: any;
  isError?: boolean;
};

type SessionCache = [string, { data: any; lastUpdateTime: number }];

export interface AbstractSessionState {
  data: unknown;
  stale?: { data: unknown };
  variables: any[] | undefined;
  payload?: unknown;
  error?: any;
  isError: boolean;
  isFetching: boolean;
  fetchingKey?: unknown;
  finalFetchingKey?: unknown;
  abandon: boolean;
  triggerType: undefined | TriggerType;
  loaded: boolean;
  sessionLoaded: boolean;
  uniqueKey: unknown;
  round: number;
  cache: SessionCache[];
  maxCacheCapacity: number;
  executeVariables: any[] | undefined;
  visited: boolean;
  lastSuccessfulRoundVariables: any[] | undefined;
  lastFailedRoundVariables: any[] | undefined;
  lastSuccessfulRound: number;
  lastFailedRound: number;
  online: boolean;
}

interface LoadedSessionState<T> extends AbstractSessionState {
  data: T;
  variables: any[] | undefined;
  loaded: true;
}

interface UnloadedSessionState extends AbstractSessionState {
  data: undefined;
  variables: any[] | undefined;
  loaded: false;
}

interface ErrorSessionState extends AbstractSessionState {
  isError: true;
}

export type SessionState<T = any> =
  | LoadedSessionState<T>
  | UnloadedSessionState;

export type CheckLazyComponentSupportType<
  T extends LazyComponentSupportType<any>
> =
  T extends LazyComponentSupportType<infer P>
    ? P extends { error?: ErrorSessionState }
      ? LazyExoticComponent<T>
      : never
    : never;

export type StrategyEffect<T> =
  | ((
      state: SessionState<T>,
      prevState: SessionState<T>,
      config: QueryConfig<T, any>,
      context: {
        set: (key: any, value: any) => void;
        get: (key: any) => any;
      }
    ) => void | (() => void))
  | [
      (
        state: SessionState<T>,
        prevState: SessionState<T>,
        config: QueryConfig<T, any>,
        context: {
          set: (key: any, value: any) => void;
          get: (key: any) => any;
        }
      ) => void | (() => void),
      (state: SessionState<T>, prevState: SessionState<T>) => boolean
    ];

export interface StrategyType<T = any> {
  (value: {
    getSessionState: () => SessionState<T>;
    getSessionToken: () => SessionToken;
    getSessionWork: () => SessionWork;
    variables: any[];
    abandon: (data?: SessionState<T>) => SessionState<T>;
    config: QueryConfig<T, any>;
    runner: (
      setFetchingSessionState?: (s: SessionState<T>) => SessionState<T>
    ) => Promise<SessionState<T>>;
    localCache: { current: any };
    triggerType: TriggerType;
    payload: unknown | undefined;
    execute: (
      triggerType: TriggerType,
      payload: unknown | undefined,
      variables: any[]
    ) => Promise<SessionState<T>>;
    executeContext: {
      set: (key: any, value: any) => void;
      get: (key: any) => any;
    };
  }): Promise<SessionState<T>>;
  effect?: StrategyEffect<T>;
  identify?: any;
}

export type StrategyEffectDestroy<T = any> = [
  () => void,
  (s: SessionState<T>, p: SessionState<T>) => boolean
];

export interface StrategyConfig<T = any> {
  list: (StrategyType<T> | null | undefined)[];
  withoutWrapper?: boolean;
  withoutDefault?: boolean;
}

export interface SessionTask {
  variables: any[];
  payload: unknown | undefined;
  triggerType: TriggerType;
}

export type StrategyCollectionType<T = any> =
  | undefined
  | null
  | StrategyType<T>
  | StrategyConfig<T>
  | (StrategyType<T> | null | undefined)[];

export type QueryConfig<T, C extends PromiseCallback<T>> = {
  deps?: any[];
  triggerOn?: TriggerType[];
  defaultData?: T;
  variables?: Parameters<C>;
  strategy?: StrategyCollectionType<T>;
  ignoreStrategyWrapper?: boolean;
  loaded?: boolean;
  manual?: boolean;
  payload?: unknown;
  experience?: 'next';
};

export type MutationConfig<T, C extends PromiseCallback<T>> = {
  defaultData?: T;
  deps?: any[];
  triggerOn?: TriggerType[];
  variables?: Parameters<C>;
  strategy?: StrategyCollectionType<T>;
  ignoreStrategyWrapper?: boolean;
  loaded?: boolean;
  payload?: unknown;
  experience?: 'next';
};

export type GlobalConfig = {
  batchUpdate?: (callback: () => void) => void;
  experience?: 'next';
  test?: {
    act: (callback: () => any) => any;
  };
  strategy?: (
    strategy: (StrategyType | null | undefined)[],
    type: 'query' | 'mutation'
  ) => (StrategyType | null | undefined)[];
};

export type ConfigProviderProps = {
  value: GlobalConfig;
  children?: ReactNode;
};

export type AbstractSessionResult = [
  SessionState,
  () => Promise<SessionState>,
  ((...variables: any[]) => Promise<SessionState>)?
];

export type PromiseHolder = {
  promise: Promise<any>;
  resolve: (data: any) => void;
  reject: (data: any) => void;
  loaded?: boolean;
};

export interface Execution {
  trigger: (payloadWrapper: { payload: unknown } | undefined) => boolean;
  execute: (
    payloadWrapper: { payload: unknown } | undefined,
    ...args: any[]
  ) => boolean;
}

export interface Tunnel {
  key: unknown;
  isFullFunctional: boolean;
  execution: Execution;
}

export type Resolver = {
  name?: string;
  resolve: (data: any) => void;
  reject: (data: any) => void;
};

export type ControlData = {
  variables?: any[];
  fetchingKey?: any;
  finalFetchingKey?: any;
  tunnels?: Tunnel[];
  resolvers?: Resolver[];
};

export type FullControlData = {
  sessionType?: SessionType;
  data?: ControlData;
};

export type Controller = {
  getData: (key: keyof ControlData) => ControlData[typeof key] | null;
  setData: (key: keyof ControlData, data: ControlData[typeof key]) => void;
};
