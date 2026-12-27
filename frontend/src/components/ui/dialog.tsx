import * as D from "@radix-ui/react-dialog";import {X} from "lucide-react";import {Button} from "./button";
export function Modal({open,onOpenChange,title,children}:{open:boolean;onOpenChange:(v:boolean)=>void;title:string;children:React.ReactNode}){
 return <D.Root open={open} onOpenChange={onOpenChange}><D.Portal><D.Overlay className="fixed inset-0 bg-primary/50"/><D.Content className="fixed left-1/2 top-1/2 w-[min(92vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card p-6 shadow-xl max-h-[90vh] overflow-auto">
 <div className="mb-4 flex items-center justify-between"><D.Title className="text-xl font-bold">{title}</D.Title><D.Close asChild><Button variant="ghost" size="sm"><X size={18}/></Button></D.Close></div>{children}</D.Content></D.Portal></D.Root>}
