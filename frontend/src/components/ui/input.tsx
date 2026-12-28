import {cn} from "@/lib/utils";import {forwardRef} from "react";import type {InputHTMLAttributes,TextareaHTMLAttributes} from "react";
export const Input=forwardRef<HTMLInputElement,InputHTMLAttributes<HTMLInputElement>>(({className,...p},ref)=><input ref={ref} className={cn("h-11 w-full rounded-lg border bg-card px-3 outline-none focus:ring-2 focus:ring-ring",className)} {...p}/>);
Input.displayName="Input";
export const Textarea=forwardRef<HTMLTextAreaElement,TextareaHTMLAttributes<HTMLTextAreaElement>>(({className,...p},ref)=><textarea ref={ref} className={cn("min-h-24 w-full rounded-lg border bg-card px-3 py-2 outline-none focus:ring-2 focus:ring-ring",className)} {...p}/>);
Textarea.displayName="Textarea";
export const Label=({children}:{children:React.ReactNode})=><label className="text-sm font-semibold">{children}</label>;
