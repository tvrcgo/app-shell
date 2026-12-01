import { createComponent, createContext, useContext, type ParentProps } from "solid-js"

/**
 * 与 Solid 原生 createContext 的区别只有两点：缺 provider 时给出带名字的报错，
 * provider 的 props 直接喂给 init，省掉每处手写 value。
 */
export function createSimpleContext<Value, Props extends object = {}>(config: {
  name: string
  init?: (props: Props) => Value
}) {
  const context = createContext<Value>()

  const use = () => {
    const value = useContext(context)

    if (value === undefined) throw new Error(`${config.name} context used outside its provider`)

    return value
  }

  const provider = (props: ParentProps<Props>) => {
    if (!config.init) throw new Error(`${config.name} provider has no init`)

    const value = config.init(props as Props)

    return createComponent(context.Provider, {
      value,
      get children() {
        return props.children
      },
    })
  }

  return { use, provider }
}
