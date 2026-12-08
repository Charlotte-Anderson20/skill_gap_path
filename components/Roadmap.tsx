"use client";

import { useMemo } from "react";
import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node, MarkerType } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { BookOpen, CheckCircle2, Code2, Sparkles, Target } from "lucide-react";

export type RoadmapNode = {
  id:string; type:"current"|"gap"|"project"; title:string; description:string;
  category:string; duration:string; position:{x:number;y:number};
};
type Props = { nodes:RoadmapNode[]; edges:string[][]; completed:string[]; onToggle:(id:string)=>void; onSelect:(node:RoadmapNode)=>void };

function NodeCard({ data }: { data: RoadmapNode & { completed:boolean; onToggle:()=>void; onSelect:()=>void } }) {
  const Icon = data.type === "current" ? CheckCircle2 : data.type === "project" ? Code2 : BookOpen;
  const color = data.type === "current" ? "green" : data.type === "project" ? "orange" : "purple";
  return <div className={`road-node ${color} ${data.completed ? "is-done" : ""}`} onClick={data.onSelect}>
    <div className="node-top"><span className="node-icon"><Icon size={15}/></span><span className="node-kind">{data.category}</span>{data.completed && <CheckCircle2 size={15} className="done-icon"/>}</div>
    <div className="node-title">{data.title}</div><p>{data.description}</p>
    <div className="node-bottom"><span>{data.duration}</span>{data.type !== "current" && <button onClick={(e)=>{e.stopPropagation();data.onToggle();}}>{data.completed ? "Completed" : "Mark done"}</button>}</div>
  </div>;
}

const nodeTypes = { roadmap: NodeCard };

export default function Roadmap({nodes,edges,completed,onToggle,onSelect}:Props) {
  const flowNodes:Node[] = useMemo(()=>nodes.map(n=>({ id:n.id,type:"roadmap",position:n.position,data:{...n,completed:completed.includes(n.id),onToggle:()=>onToggle(n.id),onSelect:()=>onSelect(n)},draggable:true })),[nodes,completed,onToggle,onSelect]);
  const flowEdges:Edge[] = useMemo(()=>edges.map((e,i)=>({id:`e${i}`,source:e[0],target:e[1],type:"smoothstep",animated:true,style:{stroke:"#c7c2ff",strokeWidth:2},markerEnd:{type:MarkerType.ArrowClosed,color:"#aaa2f8"}})),[edges]);
  return <div className="graph-shell"><ReactFlow nodes={flowNodes} edges={flowEdges} nodeTypes={nodeTypes} fitView fitViewOptions={{padding:.18}} minZoom={.25} maxZoom={1.5} proOptions={{hideAttribution:true}}><Background color="#e9e9f2" gap={22} size={1}/><Controls/><MiniMap pannable zoomable nodeColor={(n)=>n.data?.type==="current"?"#45b98a":n.data?.type==="project"?"#f2ad68":"#9388f6"}/></ReactFlow></div>;
}