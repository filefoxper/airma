import {
  createSessionKey,
  provide,
  session,
  Strategy,
  useLazyComponent,
  useQuery,
  useSession
} from '@airma/react-effect';
import { renderEffectHook } from '@test/util';
import React, { FC, ReactNode, Suspense } from 'react';
import { render, waitFor } from '@testing-library/react';

describe('useLazyComponent 的基本用法', () => {
  const userFetchSession = session(
    () => Promise.resolve({ name: 'user', role: 'guest', id:12 }),
    'query'
  ).createKey();
  const locationFetchSession = session(
    (userId:number|undefined) => Promise.resolve({ area: 'UK', series: [138,288,110] }),
    'query'
  ).createKey();
  const ipFetchSession = session(
    (userId: number|undefined) =>
      Promise.resolve('100.75.303.1'),
    'query'
  ).createKey();
  const errFetchSession = session(
    (userId: number | undefined) => Promise.reject(new Error(`Error: ${userId}`)),
    'query'
  ).createKey();

  const fetchComp = () => {
    return Promise.resolve<{ default: FC }>({
      default: function Comp() {
        const [userState] = userFetchSession.useLoadedSession();
        const [ipState] = ipFetchSession.useLoadedSession();
        return (
          <div>
            <div>{userState.data.name}</div>
            <div>{ipState.data}</div>
          </div>
        );
      }
    });
  }

  test('useLazyComponent 可用于等待组件所需会话，并在会话全部正常完成时异步加载组件', async () => {
    const { result } = renderEffectHook(
      () => {
        const [userState] = userFetchSession.useQuery();
        const [locationState] = locationFetchSession.useQuery({
          variables: [userState.data?.id],
          strategy: Strategy.validate(v => v[0] != null)
        });
        const [ipState] = ipFetchSession.useQuery({
          variables: [userState.data?.id],
          strategy: Strategy.validate(v => v[0] != null)
        });
        const Comp = useLazyComponent(
          fetchComp,
          userState,
          locationState,
          ipState
        );
        return { Comp };
      },
      {
        wrapper: provide(userFetchSession,locationFetchSession,ipFetchSession).to(
          ({ children }: { children?: ReactNode }) => <>{children}</>
        )
      }
    );
    await waitFor(async () => expect(result.current.Comp).toBeTruthy());
  });

  test('useLazyComponent 可用于等待组件所需会话，并在会话异常完成时异步加载组件', async () => {
    const { result } = renderEffectHook(
      () => {
        const [userState] = userFetchSession.useQuery();
        const [locationState] = locationFetchSession.useQuery({
          variables: [userState.data?.id],
          strategy: Strategy.validate(v => v[0] != null)
        });
        const [ipState] = ipFetchSession.useQuery({
          variables: [userState.data?.id],
          strategy: Strategy.validate(v => v[0] != null)
        });
        const [errState] = errFetchSession.useQuery({
          variables: [userState.data?.id],
          strategy: Strategy.validate(v => v[0] != null)
        });
        const Comp = useLazyComponent(
          fetchComp,
          userState,
          locationState,
          ipState,
          errState
        );
        return { Comp };
      },
      {
        wrapper: provide(
          userFetchSession,
          locationFetchSession,
          ipFetchSession,
          errFetchSession
        ).to(({ children }: { children?: ReactNode }) => <>{children}</>)
      }
    );
    await waitFor(async () => expect(result.current.Comp).toBeTruthy());
  });
});