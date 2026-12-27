import {cn} from "@/lib/utils";import type {HTMLAttributes} from "react";
export const Card=({className,...p}:HTMLAttributes<HTMLDivElement>)=><div className={cn("rounded-xl border bg-card text-card-foreground shadow-sm p-5",className)} {...p}/>;
export const CardTitle=({className,...p}:HTMLAttributes<HTMLHeadingElement>)=><h3 className={cn("font-bold text-lg",className)} {...p}/>;
