import type { SessionState } from './libs/type';

export type FailureProcess = (e: unknown, sessionData: SessionState) => any;

export type FailureProcessUnit = {
  process: FailureProcess;
  type: 'response.process' | 'process';
  option?: { withAbandoned?: boolean };
};
