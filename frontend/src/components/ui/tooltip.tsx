import * as T from "@radix-ui/react-tooltip";
export function Tooltip({label,children}:{label:string;children:React.ReactNode}){
 return <T.Provider><T.Root><T.Trigger asChild>{children}</T.Trigger><T.Portal><T.Content className="rounded-lg bg-primary px-2 py-1 text-xs text-primary-foreground">{label}</T.Content></T.Portal></T.Root></T.Provider>}
