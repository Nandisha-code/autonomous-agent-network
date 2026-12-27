import axios from "axios";import {toast} from "react-toastify";
const client=axios.create({baseURL:import.meta.env.VITE_API_URL||"/api/v1"});
client.interceptors.request.use(c=>{const t=localStorage.getItem("agenttrust_token");if(t)c.headers.Authorization=`Bearer ${t}`;return c});
export async function api<T=any>(path:string,init:{method?:string;body?:string}={}):Promise<T>{
 try{const r=await client.request({url:path,method:init.method||"GET",data:init.body?JSON.parse(init.body):undefined});return r.data.data??r.data}
 catch(e:any){throw new Error(e.response?.data?.message||e.message||"Request failed")}
}
export function notify<T>(promise:Promise<T>,loading:string,success:string){
 return toast.promise(promise,{pending:loading,success,error:{render:({data}:any)=>data?.message||"Something went wrong"}});
}
export default client;
