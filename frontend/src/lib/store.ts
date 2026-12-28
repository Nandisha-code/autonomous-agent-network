import {create} from "zustand";
type State={user:any;setUser:(u:any)=>void};
export const useAuthStore=create<State>((set)=>({
 user:(()=>{try{return JSON.parse(localStorage.getItem("StarTrust_user")||"null")}catch{return null}})(),
 setUser:(user)=>set({user}),
}));
