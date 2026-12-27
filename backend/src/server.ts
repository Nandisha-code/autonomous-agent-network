import "dotenv/config";
import { createServer } from "node:http";
import { coreApp } from "./core/routes";
const PORT=process.env.PORT||5000;
async function start(){
 if(process.env.DATABASE_URL&&process.env.AGENTTRUST_MODE!=="demo"){
  const [{default:app},{prisma},{initializeSocket}]=await Promise.all([import("./app"),import("./config/database"),import("./sockets/socket.server")]);
  await prisma.$connect();const s=createServer(app);initializeSocket(s);s.listen(PORT,()=>console.log(`AgentTrust API (PostgreSQL) on ${PORT}`));return;
 }
 coreApp.listen(PORT,()=>console.log(`AgentTrust API (demo fallback, seeded) on ${PORT}`));
}
start().catch(e=>{console.error(e);process.exit(1)});
