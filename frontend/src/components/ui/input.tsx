import {cn} from "@/lib/utils";import type {InputHTMLAttributes,TextareaHTMLAttributes} from "react";
export const Input=({className,...p}:InputHTMLAttributes<HTMLInputElement>)=><input className={cn("h-11 w-full rounded-lg border bg-card px-3 outline-none focus:ring-2 focus:ring-ring",className)} {...p}/>;
export const Textarea=({className,...p}:TextareaHTMLAttributes<HTMLTextAreaElement>)=><textarea className={cn("min-h-24 w-full rounded-lg border bg-card px-3 py-2 outline-none focus:ring-2 focus:ring-ring",className)} {...p}/>;
export const Label=({children}:{children:React.ReactNode})=><label className="text-sm font-semibold">{children}</label>;
