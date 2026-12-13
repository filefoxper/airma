# 引导

本节主要介绍 **@airma/react-effect** 中各种常用的 API 用法。

## useQuery

API [useQuery](api?id=usequery) 用于建立异步查询会话。查询会话基本策略始终以最新一次执行产生的数据为会话状态数据。查询会话默认以全量触发模式运行（即：支持组件加载、依赖项更新、人工触发模式）。

查询会话可接收一个异步函数作为最终执行函数，也可以使用会话[键](concepts?id=键)或会话[库](concepts?id=库)执行异步函数。

```ts
//session.ts
import {User} from './type';

type UserQuery = {
    name: string;
    username: string;
}
// 异步执行函数
export function fetchUsers(query: UserQuery):Promise<User[]> {
    return Promise.resolve([]); 
}
```

#### 运行本地查询会话

```ts
// page.tsx
import React from 'react';
import {useQuery} from '@airma/react-effect';
import {fetchUsers} from './session';

const Page = ()=>{
    const [query, setQuery] = useState({name:'', username:''});
    // 以类似 useEffect 的形式工作，依赖项为参数 query
    const [
        sessionState,
        trigger,
        execute
    ] = useQuery(fetchUsers, [query]); 
    const {
        // User[] | undefined
        data,
        // [UserQuery] | undefined
        variables,
        // boolean
        isFetching,
    } = sessionState;
    ......
    const callTrigger = ()=>{
        // 触发查询
        trigger();
    }

    const callExecute = ()=>{
        // 传参执行查询
        execute({name:'name',username:''});
    }
}
```

#### 运行静态库查询会话

```ts
// page.tsx
import React from 'react';
import {
    session, 
    createSessionStore, 
    useQuery
} from '@airma/react-effect';
import {fetchUsers} from './session';

const fetchUsersSessionStore = createSessionStore(fetchUsers, 'query');

const fetchUsersStore = session(fetchUsers, 'query').createStore();

const Child = ()=>{
    // 作为订阅者同步 fetchUsersStore 会话状态，
    // 同时也可作为触发器，触发拥有配置项的 useQuery 工作
    const [
        sessionState, 
        trigger, 
        execute
    ] = fetchUsersStore.useQuery();
    return ......;
}

const Page = ()=>{
    const [query, setQuery] = useState({name:'', username:''});
    // 以类似 useEffect 的形式工作，依赖项为参数 query
    const [
        sessionState,
        trigger,
        execute
    ] = fetchUsersStore.useQuery([query]); 
    // useQuery(fetchUsersSessionStore, [query]);
    const {
        // User[] | undefined
        data,
        // [UserQuery] | undefined
        variables,
        // boolean
        isFetching,
    } = sessionState;
    ......
    const callTrigger = ()=>{
        // 触发查询
        trigger();
    }

    const callExecute = ()=>{
        // 传参执行查询
        execute({name:'name',username:''});
    }

    return (
        <>
            ......
            <Child>
            ......
        </>
    );
}
```

#### 提供默认会话数据

```ts
const [
    {
        // User[]
        // 初始化时数据为默认会话数据
        data
    }
] = useQuery(fetchUsers, {
    variables: [query],
    // 提供默认会话数据
    defaultData: []
}); 
```

#### 非参数依赖查询

```ts
const [
    {
        // User[]
        data
    }
] = useQuery(fetchUsers, {
    variables: [query],
    defaultData: [],
    // 自定义依赖项，当 query.name 变更时发生查询
    deps: [query.name]
}); 
```

#### 限制查询触发方式

```ts
useQuery(fetchUsers, {
    variables: [query],
    defaultData: [],
    deps: [query.name],
    // 限制为只在依赖项更新时查询，
    // 这时无论 useQuery 加载还是手动触发均失效
    triggerOn: ['update']
}); 
```

#### 查询结束回调

```ts
import {useResponse} from '@airma/react-effect';

const [sessionState] = useQuery(fetchUsers, {
    variables: [query],
    defaultData: [],
    deps: [query.name],
    triggerOn: ['update']
}); 
// 当一次查询结束后调用回调函数
useResponse((state)=>{
    // state 为执行完成后的会话状态
    const {variables} = state;
    doSomething(state);
}, sessionState); // 需监听 useQuery 的会话状态

// 当一次查询成功结束后调用回调函数
useResponse.useSuccess((data, state)=>{
    // data 为执行成功后的会话数据
    // state 为执行成功后的会话状态
    const {variables} = state;
    doSomething(state);
}, sessionState); // 需监听 useQuery 的会话状态

// 当一次查询执行失败后调用回调函数
useResponse.useFailure((error, state)=>{
    // error 为执行失败后的会话错误信息
    // state 为执行失败后的会话状态
    const {variables} = state;
    doSomething(state);
}, sessionState); // 需监听 useQuery 的会话状态
```

#### 回调策略

```ts
import {Strategy} from '@airma/react-effect';

const [sessionState] = useQuery(fetchUsers, {
    variables: [query],
    defaultData: [],
    deps: [query.name],
    triggerOn: ['update'],
    // 回调策略
    strategy: [
        Strategy.response((state)=>{...}),
        Strategy.response.success((data, state)=>{...}),
        Strategy.response.failure((error, state)=>{...}),
    ]
}); 
```

#### 强制手工执行查询

```ts
const [sessionState, , execute] = useQuery(fetchUsers, {
    // 无 variables 参数，进入强制手工执行模式
    defaultData: [],
}); 

const callExecute=()=>{
    // 强制手工执行模式，使用 execute 执行函数才是安全的做法。
    execute(query);
}
```

#### 最受欢迎的查询会话策略

```ts
import {Strategy} from '@airma/react-effect';

useQuery(fetchUsers, {
    variables: [query],
    strategy: [
        // 防抖策略
        Strategy.debounce(300),
        // 会话数据缓存策略，
        // 提升查询结果的渲染性能。
        Strategy.memo(),
        // SWR 缓存策略
        Strategy.cache({capacity:10}),
        // 查询成功后的副作用策略，
        // 发生在会话状态更新后的副作用 (useEffect) 中。
        // 如使用组件已卸载，则不响应
        Strategy.response.success((data)=>{
            doSomething(data);
        })
    ]
}); 
```

使用 useQuery 管理库存会话，常常需要与其他无配置项的 useQuery 或 [useSession](guides?id=usession) API 配合使用，相关内容介绍在引导的
[provide](guides?id=provide) 和 [useSession](guides?id=usession) 小节中。

## useMutation

API [useMutation](guides?id=usemutation) 用于管理修改会话。默认情况下只支持阻塞性的人工触发方式。

与 useQuery 一样，useMutation 也支持本地会话管理和库存会话管理两种模式。

```ts
// session.ts
type User = {
    name: string;
    username: string;
};

export function saveUser(user: User): Promise<User>{
    return Promise.resolve(user);
}
```

#### 运行本地修改会话

```ts
// page.tsx
import React from 'react';
import {useMutation} from '@airma/react-effect';
import {saveUser} from './session';

const Page = ()=>{
    const [user, setUser] = useState({name:'', username:''});
    // 默认只支持手工触发模式
    const [
        sessionState,
        trigger,
        execute
    ] = useMutation(fetchUsers, [user]); 
    const {
        // User | undefined
        data,
        // [User] | undefined
        variables,
        // boolean
        isFetching,
    } = sessionState;
    ......
    const callTrigger = ()=>{
        // 人工触发会话
        trigger();
    }

    const callExecute = ()=>{
        // 调人工执行会话，需要传参执行
        execute({name:'name',username:'username'});
    }
}
```

#### 修改默认触发方式

```ts
useMutation(saveUser, {
    variables: [user],
    // 通过 triggerOn 修改允许的触发方式。
    // 当 useMutation 限制使用 update 触发方式时，
    // 只有依赖变化才能触发会话执行。
    triggerOn: ['update']
}); 
```

当 useMutation 的触发方式为**非人工触发**时，执行异步函数**不再遵循阻塞性原则**。

#### 最受欢迎的修改会话策略

```ts
import {Strategy} from '@airma/react-effect';

useMutation(saveUser, {
    variables: [user],
    strategy: [
        // 一次性策略，
        // 只允许修改操作成功运行一次。
        // 在修改成功后自动关闭的弹窗组件中特别受欢迎。
        Strategy.once(),
        // 修改成功后的副作用策略,
        // 发生在会话状态更新后的副作用 (useEffect) 中。
        // 如使用组件已卸载，则不响应
        Strategy.response.success((data)=>{
            doSomething(data);
        }),
        // 修改成功回调策略，
        // 发生在修改成功，但会话状态尚未更新的时候。
        // 不受组件是否卸载影响。
        Strategy.success((data)=>{
            doSomething(data);
        })
    ]
}); 

// 原子性任务队列修改模式
useMutation(saveUser, {
    variables: [user],
    strategy: [
        // 原子性策略，当原子性修改正在执行期间，
        // 其他修改请求排队等候，
        // 并在当前任务结束时，执行队列在最早排入的任务。
        Strategy.atomic({
            // 节流选项，开启后队列只存入最新一次请求
            throttle: true, 
            // 异常退出选项
            stopWhenError: true
        }),
        // 修改成功后的副作用策略,
        // 发生在会话状态更新后的副作用 (useEffect) 中。
        // 如使用组件已卸载，则不响应
        Strategy.response.success((data)=>{
            doSomething(data);
        }),
        // 修改成功回调策略，
        // 发生在修改成功，但会话状态尚未更新的时候。
        // 不受组件是否卸载影响。
        Strategy.success((data)=>{
            doSomething(data);
        })
    ]
}); 
```

#### 其他用法？

useMutation 的其他用法可参考 useQuery 用法。

## provide

库的使用可以让 React 状态管理变得更加简单易懂。**@airma/react-effect** 支持创建**动态**和**静态**两种不同形态的库。 [Provider](api?id=provider) 组件通过持有[键](concepts?id=键)可动态创建一个维护在 Provider 内部的动态库，useQuery/useMutation/useSession 可通过键订阅库的状态变更，也可通过执行触发更新库的状态。

[provide](api?id=provide) 为 Provider 组件的高阶形态（High-Order-Component），更加易用。

#### 创建会话键

```ts
// session.ts

import {createSessionKey, session} from '@airma/react-effect';

// 将异步函数 fetchUsers 包装成一个查询会话键
const queryKey = createSessionKey(fetchUsers, 'query');

// 将异步函数 saveUser 包装成一个修改会话键
const saveKey = session(saveUser, 'mutation').createKey();
```

使用 [createSessionKey](api?id=createsessionkey) 或 [session](api?id=session) API 可将异步函数包装成会话键。

#### 创建动态会话库

```ts
// usage.tsx
import {queryKey, saveKey} from './session';
import {provide} from '@airma/react-effect';

// 调用 provide 高阶组件函数，传入键（或键的集合），
// 可得到一个 Provider 的次级高阶组件，
// 该组件可包囊需要使用库的自定义组件。
const wrap = provide(queryKey, saveKey);

// 包囊自定义组件，
// 包囊组件中的 Provider 会根据会话键创建本地会话库
const Component = wrap((props:Props)=>{
    // 库的使用范围包含了整个自定义组件。
    // useQuery 通过会话键管理库中的会话状态
    useQuery(queryKey, [props.query]);
    return (
        <>
            <Child1 />
            <Child2 />
        </>
    );
});
```

在 Provider 组件的包囊范围内，useQuery/useMutation 可通过键实时获取会话状态变更，并将会话操作产生的状态更新至库中，以便其他同键会话使用者订阅。

直接使用 [Provider](api?id=provider) 组件创建库的效果会稍有不同。

```ts
// usage.tsx
import {queryKey, saveKey} from './session';
import {Provider} from '@airma/react-effect';

const sessions = [queryKey, saveKey];

const Component = (props:Props)=>{
    // 使用 Provider 创建的库包囊范围并不包含当前自定义组件 return 前的内容，
    // 因此不能在自定义组件 return 前使用库。
    return (
        <Provider value={sessions}>
            <Child1 />
            <Child2 />
        </Provider>
    );
};
```

## useSession

API [useSession](api?id=usesession) 可通过会话[键](concepts?id=键)或会话[库](concepts?id=库)订阅会话状态，也可通过 trigger 和 execute 方法人工触发 useQuery/useMutation 执行会话。

```ts
// usage.tsx
import {queryKey, saveKey} from './session';
import {
    provide,
    useQuery,
    useSession
} from '@airma/react-effect';

const sessions = {
    query: queryKey,
    save: saveKey
}

const Child1 = ()=>{
    // useSession 通过键订阅库状态
    const [
        // 会话状态
        querySessionState, 
        // 触发器,
        // 通过调用触发器，人工触发同键 useQuery 查询
        triggerQuery，
    ] = useSession(sessions.query);

    const {
        // User[] | undefined
        // 虽然 useQuery 设置了默认会话数据，
        // 但 useSession 得到的会话数据类型依然被识别为可能 undefined
        data,
    } = querySessionState;
    
    return ......;
}

const Child2 = ()=>{
    return ......;
}

// 简化 provide 包装过程，
// provide 支持数组和对象形式的会话键集合
const Component = provide(sessions).to((props:Props)=>{
    useQuery(sessions.query, {
        variables: [props.query],
        // 设置默认会话数据
        defaultData: []
    });
    return (
        <>
            <Child1 />
            <Child2 />
        </>
    );
});
```

useSession 的触发器函数会触发所有同键[会话](concepts?id=会话)（useQuery/useMutation），当同键会话同时被触发时，只有一个会被允许执行，其他会话处于静默订阅状态（虽然不执行，但可以订阅会话状态变更）。

```ts
// usage.tsx
import {queryKey, saveKey} from './session';
import {
    provide,
    useQuery,
    useSession
} from '@airma/react-effect';

const Child1 = ()=>{
    const [
        querySessionState, 
        // 触发所有 useQuery(sessions.query, xxx)
        triggerQuery
    ] = useSession(queryKey);
    return ......;
}

const Child2 = ()=>{
    const q = useMemo(()=>({name:'',username:''}),[]);
    // 同键 useQuery 同时触发时，只有一个被允许执行
    useQuery(queryKey, [q]);
    return ......;
}

const Component = provide(queryKey, saveKey)((props:Props)=>{
    // 同键 useQuery 同时触发时，只有一个被允许执行
    useQuery(queryKey, [props.query]);
    return (
        <>
            <Child1 />
            <Child2 />
        </>
    );
});
```

关于同键会话问题，通常更建议采用单个会话（useQuery/useMutation），多个监听（useSession）的解决方案，但有时（useQuery/useMutation）这种类似抢答的同键会话问题可以成为一种优秀的公共组件设计方案。

## useLoadedSession

useSession API 返回的会话状态数据类型总是支持 undefined，即便库中的会话状态数据已经确认不可能为 undefined。

在确认会话确实已加载（执行成功过）或已经设置默认会话数据时，可使用 [useLoadedSession](api?id=useloadedsession) API 来订阅库的会话状态。

```ts
// usage.tsx
import {queryKey, saveKey} from './session';
import {
    provide,
    useQuery,
    useSession
} from '@airma/react-effect';

const sessions = {
    query: queryKey,
    save: saveKey
}

const Child1 = ()=>{
    // useQuery(sessions.query, xxx) 已设置 defaultData，
    // 会话处于已加载状态，
    // 这时使用 useLoadedSession 更为合理。
    const [
        querySessionState, 
        triggerQuery
    ] = useLoadedSession(sessions.query);

    const {
        // User[]
        // useLoadedSession 得到的会话数据与异步函数结果类型完全一致。
        data,
    } = querySessionState;
    return ......;
}

const Child2 = ()=>{
    return ......;
}

const Component = provide(sessions)((props:Props)=>{
    useQuery(sessions.query, {
        variables: [props.query],
        defaultData: []
    });
    return (
        <>
            <Child1 />
            <Child2 />
        </>
    );
});
```

## 无配置useQuery/useMutation

无 config 入参的 useQuery/useMutation 与 useSession 的功能类似，当这类 useQuery/useMutation 被人工触发时，它会先查找是否存在其他键相同，且具备 config 参数的 useQuery/useMutation，若存在，则驱动其工作，若不存在或无法驱动其他同键 useQuery/useMutation 工作（比如：其他useQuery 的 triggerOn 禁用了人工触发模式），则自己工作。

```ts
// usage.tsx
import {queryKey, saveKey} from './session';
import {
    provide,
    useQuery,
    useSession
} from '@airma/react-effect';

const Child1 = ()=>{
    // 无 config 入参的 useQuery 会通过会话键查找其他有 config 入参的 useQuery,
    // 若存在，则驱动其工作，若不存在或无法驱动其工作，则自己工作。
    const [
        // 会话状态
        querySessionState, 
        // 触发器,
        // 通过调用触发器，人工触发同键 useQuery 查询
        triggerQuery，
    ] = useQuery(queryKey);

    const {
        // User[] | undefined
        // 虽然 Component 中的 useQuery 设置了默认会话数据，
        // 但当前 useQuery 得到的会话数据类型依然被识别为可能 undefined
        data,
    } = querySessionState;
    
    return ......;
}

const Child2 = ()=>{
    return ......;
}

// 简化 provide 包装过程
const Component = provide(queryKey, saveKey).to((props:Props)=>{
    useQuery(queryKey, {
        variables: [props.query],
        // 设置默认会话数据
        defaultData: []
    });
    return (
        <>
            <Child1 />
            <Child2 />
        </>
    );
});
```

## session

API [session](api?id=session) 可将异步函数包装成会话声明函数，会话声明函数与原异步函数几乎完全相同，但拥有大量可直接调用的常用 API。

```ts
// session.ts
import {session} from '@airma/react-effect';

// 声明查询会话
export const querySession = session(fetchUsers, 'query');

// 声明修改会话
export const saveSession = session(saveUser, 'mutation');
```

会话声明函数可采用流式调用方式使用会话 API。

```ts
// usage.tsx
import {querySession, saveSession} from './session';

// 创建动态键
const queryKey = querySession.createKey();
// 创建静态库
const saveStore = saveSession.createStore();

const Child1 = ({query}: {query:UserQuery})=>{
    // queryKey.useQuery
    const [
        {
            data,
            isFetching
        },
        triggerQuery,
        executeQuery
    ] = queryKey.useQuery([query]);
    return ......;
}

const Child2 = ()=>{
    const [user, setUser] = useState({
        name:'',
        username:''
    });
    // queryKey.useSession 
    const [, triggerQuery] = queryKey.useSession();
    // saveStore.useMutation
    // 静态库可直接使用
    const [
        saveSessionState,
        triggerSave,
        executeSave
    ] = saveStore.useMutation([user]);

    useResponse.useSuccess(()=>{
        triggerQuery();
    }, saveSessionState);
    return ......;
}

// 动态库需要通过 provide 创建
const Component = provide(queryKey).to(
    (props: Props)=>{
        return (
            <>
                <Child1 query={props.query} />
                <Child2 />
            </>
        )
    }
)
```

更多[例子](index?id=session)。

## strategy

[策略](concepts?id=策略)系统贯穿了会话的执行过程，除了对每个会话单独使用各种策略，也可以设置全局会话策略添加公共会话特性。

```ts
import {unstable_batchedUpdates} from 'react-dom';
import {
    ConfigProvider, 
    Strategy
} from '@airma/react-effect';
import type {GlobalConfig} from '@airma/react-effect';

const globalConfig: GlobalConfig = {
    batchUpdate: unstable_batchedUpdates,
    // 设置全局策略链组合函数
    strategy: (
        // 会话运行时使用的策略链
        s: StrategyType[], 
        // 运行时会话的会话类型,
        // useQuery - query,
        // useMutation - mutation
        sessionType: 'query'|'mutation'
    ) => [
        // 给所有会话策略接入兜底错误处理策略
        Strategy.failure(e => {
            // 当策略链中出现多个错误处理策略时，
            // 只运行最前面的错误处理策略回调函数。
            message.error(e);
        }),
        ...s, 
        // 给所有的 useQuery 策略接入会话状态数据缓存策略
        sessionType === 'query'? Strategy.memo():null,
    ]
}

const Child = ()=>{
    useQuery(promiseCallback,{
        variables:[],
        strategy:[
            Strategy.response.failure((e)=>{
                if(e.code==='xxx'){
                    Message.error(e.message);
                    return;
                }
                // 在处理完当前可处理的异常后，把剩余情况的异常抛给兜底策略处理
                throw e;
            })
        ]
    })
    return ......;
};

<ConfigProvider value={globalConfig}>
......
</ConfigProvider>
```

策略链中的每一个策略函数可以与 null 动态切换。

```ts
const [openMemo, setOpenMemo] = useState(false);

const [
    sessionState,
    trigger,
    execute
] = useQuery(fetchUsers, {
    variables: [query],
    strategy:[
        Strategy.validate(()=>!!query.name),
        // 动态切换策略
        openMemo? Strategy.memo(): null
    ]
    // 不要动态增删策略链
});
```

**注意**，在策略链中，每个策略的位置在会话创建时就固定好了。动态排序，删除，更改，切换策略都是不被允许的，否则可能出现策略缓存异常问题。每个策略只能与 null 或 undefined 进行动态切换。

### identify

`StrategyType` 增加了可选字段 **identify**。内置策略工厂返回的策略实例会把 `identify` 设为创建它的工厂函数，因此可以识别策略种类，而不必关心调用时传入的参数：

```ts
const strategy = Strategy.debounce(1000);

strategy.identify === Strategy.debounce; // true
```

`Strategy.response.success`、`Strategy.response.failure` 也各自指向自己的工厂函数。自定义策略如果希望被同样识别，可以在返回的策略函数上设置 `identify`。

在测试环境中，如不关心效果型策略，可通过策略的 `identify` 将相关策略设置为 `null`。效果型策略会改变会话何时执行、如何执行。防抖就是典型的一种：它会把执行推迟一段时间。测试如果只关心失败处理是否生效，就不需要等待这段延迟。

全局 `strategy` 组合函数收到的是当前会话正在使用的策略链。按 `identify` 匹配后把对应项换成 `null`，该策略会被跳过，其余策略仍留在原来的位置上。

```ts
import {ConfigProvider, Strategy} from '@airma/react-effect';
import type {GlobalConfig} from '@airma/react-effect';

const errorProcess = (e: unknown) => {
    message.error(String(e));
};

const globalConfig: GlobalConfig = {
    strategy(list) {
        return [Strategy.failure(errorProcess), ...list].map((sc) => {
            if (sc?.identify === Strategy.debounce) {
                return null;
            }
            return sc;
        });
    }
};

const Child = () => {
    // 业务代码仍然使用防抖。
    // 在上面的全局配置中，防抖被换成 null，请求会立刻执行，失败策略也会被调用。
    useQuery(() => Promise.reject('error'), {
        variables: [],
        strategy: Strategy.debounce(1000)
    });
    return ......;
};

<ConfigProvider value={globalConfig}>
    <Child />
</ConfigProvider>
```

用 `map` 把策略换成 `null`，策略链长度和位置都不变。不要把这些策略从数组中删掉。

如何自定义策略？

```ts
// Strategy.validate 源码
import type {StrategyType} from '@airma/react-effect';

function validate(callback: () => boolean): StrategyType {
    // 策略函数返回的 promise 对象必须 resolve 一个 `会话状态类型` 数据
    return function validStrategy(runtime) {
        const { runner, getSessionState } = runtime;
        const result = callback();
        // 通过回调判断是否应该执行后续策略
        if (!result) {
            // 如判断结果为 false，
            // 则不运行 runner，
            // 直接返回一个自定义 resolve 会话状态的 promise 对象。
            // 通过 getSessionState 可以获取当前会话状态。
            const sessionState = getSessionState();
            return new Promise(resolve => {
                // 因为校验不通过，所以不应该修改会话状态
                resolve({
                    ...sessionState, 
                    // 将 abandon 字段设置 `true`，
                    // 策略终端会放弃当前 promise resolve 结果。
                    abandon: true 
                });
            });
        }
        // 若校验通过，则通过调用 runner 函数，继续运行后续策略。
        // runner 即当前策略所在链条位置的下一个策略函数，
        // runner 函数返回的 promise 对象始终 resolve 一个 `会话状态类型` 的数据，
        // 如最终 promise resolve 数据的 abandon 字段为 `false`，
        // 则表示最终所得的会话状态可以被接受，
        // 该数据会被更新为新的会话状态。
        return runner();
    };
}
```

一个合法的策略函数可接受一个 [runtime](concepts?id=策略) 对象用于操作会话，同时返回一个 resolve 会话状态的 promise 对象，用于决定最终会话状态。通过对最终 promise resolve 对象标记 **abandon: true**，可迫使策略终端放弃当前执行结果。**注意**，因为其他策略也只推荐对最终会话状态做放弃标记，所以尽量不要将 **abandon** 字段标记为 **false（采纳标记）**，这可能会影响到其他策略函数的正常运行。

使用策略本地缓存：

```ts
// Strategy.once 源码
function once(): StrategyType {
    return function oc(runtime: {
        getSessionState: () => SessionState;
        runner: () => Promise<SessionState>;
        localCache: { current?: Promise<SessionState> };
    }) {
        const { runner, localCache, abandon } = runtime;
        // localCache 可用于缓存当前策略产生的状态
        // Strategy.once 策略直接缓存了后续策略返回的 promise 对象。
        // 如 localCache.current 存在，则认为当前会话已经执行。
        if (localCache.current) {
            // 对已经执行的会话直接返回执行产生的 promise 对象，
            // 并将该 promise resolve 的会话状态标记为放弃。
            // 这样就可以阻止当前会话被多次执行了。
            // 这里使用 runtime.abandon 方法，以免人工标记出错
            return localCache.current.then(d => abandon(d));
        }
        // 如 localCache.current 不存在，则认为当前会话尚未执行。
        // 这时，可执行后续策略，同时将后续策略返回的 promise 存入 localCache，阻止会话被多次执行。
        localCache.current = runner().then(d => {
            if (d.isError) {
                // 如后续策略执行结果发生错误，
                // 则重置阻止状态，
                // 这样会话即可重新执行。
                localCache.current = undefined;
            }
        return d;
        });
        return localCache.current;
    };
}
```

每次会话执行都会在开始时生成一个 token 对象作为本次执行的身份认证，该认证会在执行结束时销毁。当会话所持有的认证队列为空时，会话状态的 isFetching 字段为 false，否则为 true。

通过在策略中操作 token 可以控制会话状态字段 isFetching 的值，也可预先废弃执行产生的会话数据。

```ts
// Strategy.validate 改进源码
import type {StrategyType} from '@airma/react-effect';

function validate(callback: () => boolean): StrategyType {
    return function validStrategy(runtime) {
        const { 
            runner, 
            getSessionState,
            getSessionToken 
        } = runtime;
        const result = callback();
    
        if (!result) {
            // 通过 runtime.getSessionToken() 获取本次执行身份
            const token = getSessionToken();
            // 通过 token.abandon 方法废弃本次执行，
            // 因为在同步阶段被废弃，所以本次执行不会加入身份队列，
            // isFetching 在空队列时判断为 false。
            token.abandon();
            return new Promise(resolve => {
                // 因为整个执行已提前废弃，
                // 即便不为返回结果做废弃标记，
                // 该结果依然会是废弃状态，
                // 无法改变会话状态。
                resolve(getSessionState());
            });
        }
        return runner();
    };
}
```

**注意：** 以上源码只是为了说明策略的自定义方法，均不是最新源码，比如最新 validate 策略已支持异步校验。

## useResponse

useResponse 系列（包括 useResponse.useSuccess/useResponse.useFailure）默认关注会话响应的结果。当会话响应后，useResponse 系列对会话结果作出反应，这意味着一个早已完成的会话结果会在 useResponse 加载时被处理。

例子：

```ts
const Component = ()=>{
    const [sessionState] = useLoadedSession(sessionKey, ...);

    useResponse.useSuccess(()=>{
        // 会话结果早已产生，所以在组件加载后也会响应
    }, sessionState);
}

const App = ()=>{
    const [sessionState] = useQuery(sessionKey, ...);

    useResponse.useSuccess(()=>{
        // 当会话结果产生后响应
    }, sessionState);

    return sessionState.loaded?<Component/>:null
}
```

若想要 useResponse 系列只监听会话响应，避免在 useResponse 加载时被处理，需要使用 watchOnly 设置，强制其只做监听工作。

例子：

```ts
const Component = ()=>{
    const [sessionState] = useLoadedSession(sessionKey, ...);

    useResponse.useSuccess(()=>{
        // 使用 watchOnly 设置项，强制 useResponse 只做监听工作
    }, [sessionState, {watchOnly:true}]);
}

const App = ()=>{
    const [sessionState] = useQuery(sessionKey,...);

    useResponse.useSuccess(()=>{
        // 当会话结果产生后响应
    }, sessionState);

    return sessionState.loaded?<Component/>:null
}
```

## ConfigProvider

ConfigProvider 组件用于全局配置 ：

* batchUpdate - 批量更新方法。当环境中 react 版本 < 18.0.0 时，需要使用 react-dom 的批量更新状态方法  unstable_batchedUpdates 优化状态更新过程。
* experience - 体验下一个大版本特性
* strategy - 公共策略链定义函数。用于定义运行时的动态公共策略链。

```ts
import {unstable_batchedUpdates} from 'react-dom';
import {
    ConfigProvider, 
    Strategy,
    useQuery
} from '@airma/react-effect';
import type {GlobalConfig} from '@airma/react-effect';

const globalConfig: GlobalConfig = {
    // 使用 unstable_batchedUpdates 优化渲染性能
    batchUpdate: unstable_batchedUpdates,
    // 设置公共策略链动态组合函数
    strategy: (
        s: StrategyType[], 
        sessionType: 'query'|'mutation'
    ) => [
        Strategy.failure(e => {
            message.error(e);
        })
        ...s, 
        sessionType === 'query'? Strategy.memo():null,
    ]
}

const App = ()=>{
    // 当前 useQuery 运行策略：
    // Strategy.failure(e => { message.error(e)}),
    // Strategy.debounce(300),
    // Strategy.memo()
    useQuery(promiseCallback,{
        strategy:[
            Strategy.debounce(300),
        ]
    });
    return ......;
}

<ConfigProvider value={globalConfig}>
    <App />
</ConfigProvider>
```

通过向 useQuery/useMutation 配置 ignoreStrategyWrapper 选项，可忽略 ConfigProvider 提供的公共策略。

```ts
import {unstable_batchedUpdates} from 'react-dom';
import {
    ConfigProvider, 
    Strategy,
    useQuery
} from '@airma/react-effect';
import type {GlobalConfig} from '@airma/react-effect';

const globalConfig: GlobalConfig = {
    // 使用 unstable_batchedUpdates 优化渲染性能
    batchUpdate: unstable_batchedUpdates,
    // 设置公共策略链动态组合函数
    strategy: (
        s: StrategyType[], 
        sessionType: 'query'|'mutation'
    ) => [
        ...s, 
        sessionType === 'query'? Strategy.memo():null,
        Strategy.failure(e => {
            message.error(e);
        })
    ]
}

const App = ()=>{
    // 当前 useQuery 运行策略：
    // Strategy.failure(e => { message.error(e)}),
    // Strategy.debounce(300),
    // Strategy.memo()
    useQuery(promiseCallback,{
        strategy:[
            Strategy.debounce(300),
        ]
    });

    // 当前 useQuery 运行策略：
    // Strategy.debounce(300)
    useQuery(promiseCallback,{
        strategy:[
            Strategy.debounce(300),
        ],
        // 忽略公共策略链
        ignoreStrategyWrapper:true
    });
    return ......;
}

<ConfigProvider value={globalConfig}>
    <App />
</ConfigProvider>
```

关于 Strategy.failure 策略公共兜底放置位置的说明：

```ts
import {unstable_batchedUpdates} from 'react-dom';
import {
    ConfigProvider, 
    Strategy,
    useQuery
} from '@airma/react-effect';
import type {GlobalConfig} from '@airma/react-effect';

const globalConfig: GlobalConfig = {
    // 使用 unstable_batchedUpdates 优化渲染性能
    batchUpdate: unstable_batchedUpdates,
    // 可开启下一个大版本特性（暂无下个大版本）
    experience: 'next',
    // 设置公共策略链动态组合函数
    strategy: (
        s: StrategyType[], 
        sessionType: 'query'|'mutation'
    ) => [
        // Strategy.failure 必须放在首位，以确保兜底策略能正常运行
        Strategy.failure(e => {
            message.error(e);
        }),
        ...s, 
        sessionType === 'query'? Strategy.memo():null,
    ]
}

const App = ()=>{
    useQuery(promiseCallback,{
        strategy:[
            Strategy.debounce(300),
            Strategy.failure(e => {
                if(e.code==='xxx'){
                    // 正常处理异常后，公共 Strategy.failure 策略会被阻止
                    processError(e);
                    return;
                }
                // 抛出的异常会继续出发公共的 Strategy.failure 策略
                throw e;
            })
        ]
    });
    return ......;
}

<ConfigProvider value={globalConfig}>
    <App />
</ConfigProvider>
```

下一节[特性](feature)
