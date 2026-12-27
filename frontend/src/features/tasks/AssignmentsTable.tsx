import {useLegacyTable,getCoreRowModel,legacyCreateColumnHelper} from "@tanstack/react-table/legacy";
import {flexRender} from "@tanstack/react-table";
const col=legacyCreateColumnHelper<any>();
const columns=[col.accessor("name",{header:"Agent"}),col.accessor("capability",{header:"Assignment"}),col.accessor("trust",{header:"Trust"})];
export function AssignmentsTable({rows}:{rows:any[]}){
 const table=useLegacyTable({data:rows,columns,getCoreRowModel:getCoreRowModel()});
 if(!rows.length)return null;
 return <div className="overflow-auto rounded-xl border bg-card"><table className="w-full text-left text-sm">
 <thead>{table.getHeaderGroups().map((h:any)=><tr key={h.id} className="border-b bg-secondary">{h.headers.map((x:any)=><th key={x.id} className="p-3">{flexRender(x.column.columnDef.header,x.getContext())}</th>)}</tr>)}</thead>
 <tbody>{table.getRowModel().rows.map((r:any)=><tr key={r.id} className="border-b">{r.getVisibleCells().map((c:any)=><td key={c.id} className="p-3">{flexRender(c.column.columnDef.cell,c.getContext())}</td>)}</tr>)}</tbody></table></div>}
