import {createSessionStore, Strategy, useQuery, useSession} from "@airma/react-effect";
import {delay, renderEffectHook} from "@test/util";
import {waitFor} from "@testing-library/react";
import {act} from "@testing-library/react-hooks";

describe('useSession 保障',()=>{
    const sessionCallback = (data: string) => {
        return Promise.resolve(`session:${data}`);
    };

    test('useSession 只能触发useQuery/useMutation工作',async ()=>{
        const sessionStore = createSessionStore(sessionCallback, 'query');
        const { result: r1 } = renderEffectHook(() => {
            const [sessionState] = useQuery(sessionStore);
            return { sessionState };
        });

        const { result: r2 } = renderEffectHook(() => {
            const [sessionState,,execute] = useSession(sessionStore);
            return { sessionState,execute };
        });
        act(()=>{
            r2.current.execute('test');
        });
        await waitFor(() => r1.current.sessionState.loaded);
        expect(r1.current.sessionState).toEqual(r2.current.sessionState);
    });

    test('当存在多个 useQuery/useMutation时，useSession 只能触发一个，并优先选择配置完整度较高的那个',async ()=>{
        const sessionStore = createSessionStore(sessionCallback, 'query');
        const successFn = jest.fn();
        const { result: r1 } = renderEffectHook(() => {
            const [sessionState] = useQuery(sessionStore,{strategy:[Strategy.success(successFn)]});
            return { sessionState };
        });

        const { result: r2 } = renderEffectHook(() => {
            const [sessionState,trigger] = useSession(sessionStore);
            return { sessionState,trigger };
        });

        renderEffectHook(() => {
            const [sessionState] = useQuery(sessionStore,['test']);
            return { sessionState };
        });
        act(()=>{
            r2.current.trigger();
        });
        await waitFor(() => r1.current.sessionState.loaded);
        expect(successFn).not.toBeCalled();
    });
});