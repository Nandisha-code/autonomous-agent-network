import {create} from "zustand";
type State={user:any;setUser:(u:any)=>void};
export const useAuthStore=create<State>((set)=>({
 user:(()=>{try{return JSON.parse(localStorage.getItem("agenttrust_user")||"null")}catch{return null}})(),
 setUser:(user)=>set({user}),
}));
