import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PageProps } from "./types";
import { arr, tone } from "./types";
import { agentsApi } from "@/api";

export function AgentGrid({ list, onAction, onOpen }: { list: any[]; onAction?: PageProps["onAction"]; onOpen?: (id: string) => void }) {
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((agent: any) => <Card key={agent.id} className={onOpen ? "cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg" : ""} onClick={() => onOpen?.(agent.id)}>
    <div className="flex justify-between"><CardTitle>{agent.name}</CardTitle><div className="flex gap-2"><Badge tone={tone(agent.status)}>{agent.status}</Badge><Badge tone={agent.identityStatus === "VERIFIED" ? "success" : "warning"}>{agent.identityStatus || (agent.verified ? "VERIFIED" : "NOT_REGISTERED")}</Badge></div></div>
    <p className="text-sm text-muted-foreground">{agent.description || agent.agentType}</p><p className="mt-2 text-sm">Owner: {agent.ownerEmail || agent.ownerId}</p>
    <div className="mt-3 flex flex-wrap gap-1">{arr(agent.capabilities).map((capability: string) => <Badge key={capability}>{capability}</Badge>)}</div>
    <div className="mt-4 flex justify-between"><span>Trust <b className="text-xl text-success">{agent.trust ?? agent.reputationScore}</b></span><span className="font-bold text-success">{agent.verified ? "Verified" : "Pending"}</span></div>
    <div className="mt-2 h-2 rounded bg-muted"><div className="h-2 rounded bg-success" style={{ width: `${agent.trust ?? 0}%` }} /></div>{agent.__actions}</Card>)}
    {!list.length && <Card>No agents found.</Card>}</div>;
}

export default function Agents({ agents, onAction, onModal }: PageProps) {
  const edit = (agent: any) => {
    const name = window.prompt("Agent name", agent.name);
    if (!name || name === agent.name) return;
    return onAction("Update agent", () => agentsApi.update(agent.id, { name }));
  };
  const remove = (agent: any) => window.confirm(`Delete ${agent.name}?`) && onAction("Delete agent", () => agentsApi.remove(agent.id));
  const toggle = (agent: any) => onAction("Change agent status", () => agentsApi.setStatus(agent.id, agent.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"));
  return <AgentGrid list={agents.map((agent: any) => ({ ...agent, __actions: <div className="mt-4 flex flex-wrap gap-2" onClick={event => event.stopPropagation()}><Button size="sm" variant="outline" onClick={() => edit(agent)}>Edit</Button><Button size="sm" variant="secondary" onClick={() => toggle(agent)}>{agent.status === "ACTIVE" ? "Deactivate" : "Activate"}</Button><Button size="sm" variant="destructive" onClick={() => remove(agent)}>Delete</Button></div> }))} onAction={onAction} onOpen={id => onModal(`passport:${id}`)} />;
}
