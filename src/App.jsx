import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Droplets,
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Wrench,
  Plus,
  Trash2,
  Compass,
  Activity,
  FileWarning,
  Sliders,
  Layers,
  ZoomIn,
  ZoomOut,
  ArrowUpRight,
  Filter,
  Sparkles,
  RefreshCw,
  MapPin,
  Gauge,
  FileText,
  CheckSquare,
  Square,
  Copy,
  Printer,
  Route,
  Clock,
  ShieldCheck
} from "lucide-react";

/**
 * ============================================================================
 * EVERY DROP MATTERS – SMART WATER DISTRIBUTION NETWORK (SDG 6)
 * Single-file interactive React application with:
 * 1. Interactive 3D-projected hero network canvas (yaw/pitch/zoom, animated flow
 *    packets, red damaged pipelines, emerald green healing/alternative routes)
 * 2. Live animated BFS & DFS moving path traversals with traveling probe,
 *    queue/stack frontier visualization, and step-by-step controls
 * 3. Pipeline failure simulation, capacity-aware healing routes, structured
 *    healing outcomes, and automatic + manual complaint ticket lifecycle
 * 4. Real-time Network Builder (add/edit/remove nodes & pipelines, toggle status)
 * ============================================================================
 */

// Node category definitions & visual tokens
const NODE_META = {
  reservoir: {
    label: "Central Reservoir",
    short: "RES",
    fill: "#0284C7",
    glow: "#38BDF8",
    isSource: true,
    isStorage: true,
    isConsumer: false
  },
  treatment_plant: {
    label: "Treatment Plant",
    short: "WTP",
    fill: "#0D9488",
    glow: "#2DD4BF",
    isSource: false,
    isStorage: false,
    isConsumer: false
  },
  glsr: {
    label: "GLSR Tank",
    short: "GLSR",
    fill: "#2563EB",
    glow: "#60A5FA",
    isSource: false,
    isStorage: true,
    isConsumer: false
  },
  overhead_tank: {
    label: "Overhead Tank",
    short: "OHT",
    fill: "#0891B2",
    glow: "#22D3EE",
    isSource: false,
    isStorage: true,
    isConsumer: false
  },
  pump: {
    label: "Pumping Station",
    short: "PMP",
    fill: "#7C3AED",
    glow: "#A78BFA",
    isSource: false,
    isStorage: false,
    isConsumer: false
  },
  valve: {
    label: "Control Valve",
    short: "VLV",
    fill: "#475569",
    glow: "#94A3B8",
    isSource: false,
    isStorage: false,
    isConsumer: false
  },
  hospital: {
    label: "Hospital",
    short: "HSP",
    fill: "#E11D48",
    glow: "#FB7185",
    isSource: false,
    isStorage: false,
    isConsumer: true
  },
  school: {
    label: "School",
    short: "SCH",
    fill: "#D97706",
    glow: "#FBBF24",
    isSource: false,
    isStorage: false,
    isConsumer: true
  },
  residential: {
    label: "Residential Zone",
    short: "RSD",
    fill: "#4F46E5",
    glow: "#818CF8",
    isSource: false,
    isStorage: false,
    isConsumer: true
  },
  commercial: {
    label: "Commercial Hub",
    short: "COM",
    fill: "#0E7490",
    glow: "#67E8F9",
    isSource: false,
    isStorage: false,
    isConsumer: true
  },
  industrial: {
    label: "Industrial Zone",
    short: "IND",
    fill: "#334155",
    glow: "#CBD5E1",
    isSource: false,
    isStorage: false,
    isConsumer: true
  }
};

const PIPELINE_STATUSES = ["Active", "Leaking", "Blocked", "Under Maintenance"];
const PRIORITY_WEIGHT = { Critical: 100, High: 75, Normal: 50, Low: 25 };
const COMPLAINT_STATUSES = ["Pending", "Acknowledged", "In Progress", "Resolved"];

// Default field & engineering steps available during the "In Process" resolution stage
function createDefaultActionSteps(pipeLabel, faultType, shortage) {
  return [
    {
      id: "STEP-VALVE",
      title: `Isolate faulted segment (${pipeLabel}) via sectional control valves`,
      detail: `Prevent further ${faultType.toLowerCase()} loss and stabilize upstream pressure.`,
      done: false
    },
    {
      id: "STEP-BFS-BYPASS",
      title: "Activate BFS alternative / emerald healing route on active mains",
      detail: "Shift flow across redundant active links without exceeding pipe capacity.",
      done: false
    },
    {
      id: "STEP-STORAGE-TANKER",
      title: `Audit GLSR/overhead tank reserve & emergency tanker plan (${shortage} units deficit)`,
      detail: "Prioritize Critical (Hospitals) and High (Schools) zones first.",
      done: false
    },
    {
      id: "STEP-PRESSURE-VERIFY",
      title: "Verify downstream nodal pressure & flow balance before closing ticket",
      detail: "Confirm consumer allocation and restore normal operating status.",
      done: false
    }
  ];
}

// Bengaluru-inspired illustrative water distribution network with 3D coordinates (x, y, z)
function createInitialNetwork() {
  return {
    nodes: [
      { id: "N1", name: "Cauvery Central Reservoir", type: "reservoir", x: -340, y: 20, z: 40, storage: 460, capacity: 550, demand: 0, priority: "Critical", active: true },
      { id: "N2", name: "TK Halli Treatment Plant", type: "treatment_plant", x: -165, y: -95, z: 75, storage: 0, capacity: 340, demand: 0, priority: "Critical", active: true },
      { id: "N3", name: "South Booster Pump", type: "pump", x: -165, y: 125, z: -55, storage: 0, capacity: 240, demand: 0, priority: "High", active: true },
      { id: "N4", name: "Jayanagar GLSR", type: "glsr", x: 15, y: -115, z: 30, storage: 135, capacity: 180, demand: 0, priority: "High", active: true },
      { id: "N5", name: "BTM Overhead Tank", type: "overhead_tank", x: 15, y: 130, z: 55, storage: 120, capacity: 160, demand: 0, priority: "High", active: true },
      { id: "N6", name: "Ring Control Valve V1", type: "valve", x: 135, y: 10, z: -25, storage: 0, capacity: 0, demand: 0, priority: "Normal", active: true },
      { id: "N7", name: "St. Martha's Hospital", type: "hospital", x: 295, y: -145, z: 65, storage: 0, capacity: 0, demand: 45, priority: "Critical", active: true },
      { id: "N8", name: "Jayanagar Residential", type: "residential", x: 305, y: -35, z: -30, storage: 0, capacity: 0, demand: 85, priority: "Normal", active: true },
      { id: "N9", name: "National High School", type: "school", x: 295, y: 75, z: 45, storage: 0, capacity: 0, demand: 30, priority: "High", active: true },
      { id: "N10", name: "Koramangala Commercial", type: "commercial", x: 270, y: 180, z: -45, storage: 0, capacity: 0, demand: 55, priority: "Normal", active: true },
      { id: "N11", name: "Peenya Industrial Zone", type: "industrial", x: 425, y: 115, z: 20, storage: 0, capacity: 0, demand: 65, priority: "Low", active: true }
    ],
    pipelines: [
      { id: "P1", from: "N1", to: "N2", length: 5.5, capacity: 250, status: "Active", material: "Ductile Iron", age: 11 },
      { id: "P2", from: "N1", to: "N3", length: 6.8, capacity: 190, status: "Active", material: "Steel", age: 15 },
      { id: "P3", from: "N2", to: "N4", length: 3.8, capacity: 160, status: "Active", material: "Ductile Iron", age: 9 },
      { id: "P4", from: "N2", to: "N5", length: 5.2, capacity: 110, status: "Active", material: "Cast Iron", age: 19 },
      { id: "P5", from: "N3", to: "N5", length: 3.5, capacity: 145, status: "Active", material: "HDPE", age: 10 },
      { id: "P6", from: "N4", to: "N6", length: 2.1, capacity: 130, status: "Active", material: "Ductile Iron", age: 8 },
      { id: "P7", from: "N5", to: "N6", length: 2.0, capacity: 120, status: "Active", material: "Cast Iron", age: 17 },
      { id: "P8", from: "N4", to: "N7", length: 2.4, capacity: 65, status: "Active", material: "Ductile Iron", age: 6 },
      { id: "P9", from: "N6", to: "N8", length: 1.9, capacity: 95, status: "Active", material: "HDPE", age: 12 },
      { id: "P10", from: "N6", to: "N9", length: 2.3, capacity: 55, status: "Active", material: "Cast Iron", age: 21 },
      { id: "P11", from: "N5", to: "N10", length: 2.9, capacity: 85, status: "Active", material: "Ductile Iron", age: 11 },
      { id: "P12", from: "N10", to: "N11", length: 4.4, capacity: 80, status: "Active", material: "Cast Iron", age: 26 }
    ]
  };
}

function createSeedComplaints() {
  return [
    {
      id: "CMP-4081",
      dedupKey: "SEED-P12",
      failedPipeline: "P12 (N10 → N11)",
      faultType: "Leaking",
      affectedZones: ["Peenya Industrial Zone (42.0 / 65.0)"],
      priorityZones: ["St. Martha's Hospital (Critical)", "National High School (High)"],
      estimatedShortage: 23.0,
      severity: "High",
      status: "In Progress",
      createdAt: "Today, 09:42 AM",
      acknowledgedAt: "Today, 09:45 AM",
      resolvedAt: null,
      notes: "Pressure drop detected on industrial feeder branch; bypass valve inspection logged.",
      actionSteps: [
        {
          id: "STEP-VALVE",
          title: "Isolate faulted segment (P12 (N10 → N11)) via sectional control valves",
          detail: "Prevent further leaking loss and stabilize upstream pressure.",
          done: true
        },
        {
          id: "STEP-BFS-BYPASS",
          title: "Activate BFS alternative / emerald healing route on active mains",
          detail: "Shift flow across redundant active links without exceeding pipe capacity.",
          done: true
        },
        {
          id: "STEP-STORAGE-TANKER",
          title: "Audit GLSR/overhead tank reserve & emergency tanker plan (23 units deficit)",
          detail: "Prioritize Critical (Hospitals) and High (Schools) zones first.",
          done: false
        },
        {
          id: "STEP-PRESSURE-VERIFY",
          title: "Verify downstream nodal pressure & flow balance before closing ticket",
          detail: "Confirm consumer allocation and restore normal operating status.",
          done: false
        }
      ],
      resolvedPath: {
        nodeSequence: ["N1", "N2", "N4", "N6", "N8"],
        pipelineSequence: ["P1", "P3", "P6", "P9"],
        summary: "Flow stabilized along active trunk N1 → N2 → N4 → N6 while isolating P12 leak."
      }
    }
  ];
}

// Project 3D coordinates (x, y, z) onto 2D viewport with yaw, pitch, and zoom
function project3D(x, y, z, { yaw, pitch, zoom, cx = 480, cy = 235 }) {
  const radY = (yaw * Math.PI) / 180;
  const radX = (pitch * Math.PI) / 180;

  const cosY = Math.cos(radY);
  const sinY = Math.sin(radY);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(radX);
  const sinX = Math.sin(radX);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const fov = 680;
  const perspective = fov / Math.max(240, fov + z2);
  const sx = cx + x1 * perspective * zoom;
  const sy = cy + y2 * perspective * zoom;

  return { sx, sy, depth: z2, scale: perspective * zoom };
}

// Build live adjacency list from current nodes and pipelines
function buildAdjacency(nodes, pipelines, { activeOnly = true } = {}) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map(nodes.map((n) => [n.id, []]));

  pipelines.forEach((p) => {
    const u = nodeMap.get(p.from);
    const v = nodeMap.get(p.to);
    if (!u || !v) return;
    if (activeOnly && (!u.active || !v.active || p.status !== "Active")) return;
    adj.get(p.from).push({ to: p.to, pipeline: p });
    adj.get(p.to).push({ to: p.from, pipeline: p });
  });

  return adj;
}

// Step-by-step BFS traversal generator producing moving edge hops and queue states
function computeBfsSteps(nodes, pipelines, startId) {
  const adj = buildAdjacency(nodes, pipelines, { activeOnly: true });
  if (!adj.has(startId)) return [];

  const visited = new Set([startId]);
  const queue = [startId];
  const order = [];
  const traversedEdges = [];
  const steps = [
    {
      fromId: null,
      toId: startId,
      edgeId: null,
      queue: [...queue],
      visited: Array.from(visited),
      order: [],
      traversedEdges: [],
      description: `Initialized BFS queue at ${startId}. Frontier: [${startId}].`
    }
  ];

  while (queue.length > 0) {
    const current = queue.shift();
    order.push(current);

    const neighbors = adj.get(current) || [];
    if (neighbors.length === 0) {
      steps.push({
        fromId: current,
        toId: current,
        edgeId: null,
        queue: [...queue],
        visited: Array.from(visited),
        order: [...order],
        traversedEdges: [...traversedEdges],
        description: `Dequeued ${current} (no unvisited active neighbors). Queue: [${queue.join(", ") || "empty"}].`
      });
    }

    for (const edge of neighbors) {
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
        traversedEdges.push(edge.pipeline.id);
        steps.push({
          fromId: current,
          toId: edge.to,
          edgeId: edge.pipeline.id,
          queue: [...queue],
          visited: Array.from(visited),
          order: [...order],
          traversedEdges: [...traversedEdges],
          description: `BFS hop ${current} → ${edge.to} via ${edge.pipeline.id}. Enqueued ${edge.to}. Queue: [${queue.join(", ") || "empty"}].`
        });
      }
    }
  }

  return steps;
}

// Step-by-step DFS traversal generator producing moving edge hops, stack & backtrack events
function computeDfsSteps(nodes, pipelines, startId) {
  const adj = buildAdjacency(nodes, pipelines, { activeOnly: true });
  if (!adj.has(startId)) return [];

  const visited = new Set();
  const stack = [];
  const order = [];
  const traversedEdges = [];
  const steps = [];

  function dfs(nodeId, fromId, edgeId) {
    visited.add(nodeId);
    stack.push(nodeId);
    order.push(nodeId);
    if (edgeId) traversedEdges.push(edgeId);

    steps.push({
      fromId,
      toId: nodeId,
      edgeId,
      stack: [...stack],
      visited: Array.from(visited),
      order: [...order],
      traversedEdges: [...traversedEdges],
      backtracking: false,
      description: edgeId
        ? `DFS dives along ${edgeId} (${fromId} → ${nodeId}). Stack: [${stack.join(" → ")}].`
        : `DFS root at ${nodeId}. Stack: [${stack.join(" → ")}].`
    });

    for (const edge of adj.get(nodeId) || []) {
      if (!visited.has(edge.to)) {
        dfs(edge.to, nodeId, edge.pipeline.id);
      }
    }

    const popped = stack.pop();
    const parentNode = stack[stack.length - 1] || null;
    if (parentNode) {
      steps.push({
        fromId: popped,
        toId: parentNode,
        edgeId: null,
        stack: [...stack],
        visited: Array.from(visited),
        order: [...order],
        traversedEdges: [...traversedEdges],
        backtracking: true,
        description: `DFS backtracks from ${popped} to ${parentNode}. Stack: [${stack.join(" → ") || "empty"}].`
      });
    }
  }

  dfs(startId, null, null);
  return steps;
}

// Shortest active path via BFS (fewest edges, avoiding damaged/inactive pipelines)
function findActiveBfsRoute(nodes, pipelines, sourceId, targetId) {
  const adj = buildAdjacency(nodes, pipelines, { activeOnly: true });
  if (!adj.has(sourceId) || !adj.has(targetId)) return null;
  if (sourceId === targetId) return { nodeIds: [sourceId], pipelineIds: [] };

  const visited = new Set([sourceId]);
  const queue = [sourceId];
  const parent = new Map();

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr === targetId) break;
    for (const edge of adj.get(curr) || []) {
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        parent.set(edge.to, { from: curr, pipeId: edge.pipeline.id });
        queue.push(edge.to);
      }
    }
  }

  if (!parent.has(targetId)) return null;

  const nodeIds = [];
  const pipelineIds = [];
  let cursor = targetId;
  while (cursor) {
    nodeIds.unshift(cursor);
    const info = parent.get(cursor);
    if (!info) break;
    pipelineIds.unshift(info.pipeId);
    cursor = info.from;
  }

  return { nodeIds, pipelineIds };
}

// Capacity-aware water flow & healing analysis
function evaluateNetworkSimulation(network, demandMultiplier = 1) {
  const { nodes, pipelines } = network;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const sources = nodes.filter((n) => NODE_META[n.type]?.isSource && n.active && Number(n.storage) > 0);
  const tanks = nodes.filter((n) => NODE_META[n.type]?.isStorage && !NODE_META[n.type]?.isSource && n.active);

  const reservoirWater = sources.reduce((sum, n) => sum + Math.max(0, Number(n.storage) || 0), 0);
  const tankWater = tanks.reduce((sum, n) => sum + Math.max(0, Number(n.storage) || 0), 0);
  let remainingWater = reservoirWater + tankWater * 0.6;

  // Reachability from active reservoirs using BFS over active pipelines
  const adj = buildAdjacency(nodes, pipelines, { activeOnly: true });
  const reachable = new Set();
  sources.forEach((src) => {
    const q = [src.id];
    reachable.add(src.id);
    while (q.length > 0) {
      const curr = q.shift();
      for (const edge of adj.get(curr) || []) {
        if (!reachable.has(edge.to)) {
          reachable.add(edge.to);
          q.push(edge.to);
        }
      }
    }
  });

  // Sort consumers by priority (Critical -> High -> Normal -> Low)
  const consumers = nodes
    .filter((n) => NODE_META[n.type]?.isConsumer)
    .map((n) => ({
      node: n,
      demand: Number(((Number(n.demand) || 0) * demandMultiplier).toFixed(1)),
      weight: PRIORITY_WEIGHT[n.priority] ?? 50
    }))
    .sort((a, b) => b.weight - a.weight);

  const pipeFlow = new Map(pipelines.map((p) => [p.id, 0]));

  // Find highest-bottleneck active path from active reservoirs to a consumer
  function findWidestPath(targetId) {
    const bestCap = new Map(nodes.map((n) => [n.id, 0]));
    const prev = new Map();
    const pq = [];

    sources.forEach((s) => {
      bestCap.set(s.id, Infinity);
      pq.push({ id: s.id, cap: Infinity });
    });

    while (pq.length > 0) {
      pq.sort((a, b) => b.cap - a.cap);
      const { id: u, cap } = pq.shift();
      if (cap < bestCap.get(u)) continue;
      if (u === targetId) break;

      for (const edge of adj.get(u) || []) {
        const remPipe = Math.max(0, (Number(edge.pipeline.capacity) || 0) - (pipeFlow.get(edge.pipeline.id) || 0));
        const nextCap = Math.min(cap, remPipe);
        if (nextCap > bestCap.get(edge.to)) {
          bestCap.set(edge.to, nextCap);
          prev.set(edge.to, { from: u, pipeId: edge.pipeline.id });
          pq.push({ id: edge.to, cap: nextCap });
        }
      }
    }

    const bottleneck = bestCap.get(targetId) || 0;
    if (bottleneck <= 0) return null;

    const routePipes = [];
    const routeNodes = [];
    let cur = targetId;
    while (cur) {
      routeNodes.unshift(cur);
      const step = prev.get(cur);
      if (!step) break;
      routePipes.unshift(step.pipeId);
      cur = step.from;
    }

    return { bottleneck, routePipes, routeNodes };
  }

  const allocations = consumers.map((c) => {
    const hasDamagedNeighbor = pipelines.some(
      (p) => p.status !== "Active" && (p.from === c.node.id || p.to === c.node.id)
    );
    const bfsAlt = sources[0] ? findActiveBfsRoute(nodes, pipelines, sources[0].id, c.node.id) : null;

    if (!c.node.active || sources.length === 0 || remainingWater <= 0) {
      return {
        ...c,
        delivered: 0,
        status: "No Supply",
        routePipes: [],
        routeNodes: [],
        altRoute: bfsAlt,
        needsHealing: true
      };
    }

    const widest = findWidestPath(c.node.id);
    if (!widest) {
      return {
        ...c,
        delivered: 0,
        status: "No Supply",
        routePipes: [],
        routeNodes: [],
        altRoute: bfsAlt,
        needsHealing: true
      };
    }

    const delivered = Number(Math.min(c.demand, remainingWater, widest.bottleneck).toFixed(1));
    remainingWater = Math.max(0, remainingWater - delivered);
    widest.routePipes.forEach((pid) => pipeFlow.set(pid, (pipeFlow.get(pid) || 0) + delivered));

    const status = delivered >= c.demand ? "Full Supply" : delivered > 0 ? "Partial Supply" : "No Supply";
    return {
      ...c,
      delivered,
      status,
      routePipes: widest.routePipes,
      routeNodes: widest.routeNodes,
      altRoute: bfsAlt,
      needsHealing: status !== "Full Supply" || hasDamagedNeighbor
    };
  });

  const totalDemand = Number(allocations.reduce((s, a) => s + a.demand, 0).toFixed(1));
  const totalSupplied = Number(allocations.reduce((s, a) => s + a.delivered, 0).toFixed(1));
  const totalShortage = Number(Math.max(0, totalDemand - totalSupplied).toFixed(1));

  const damagedPipelines = pipelines.filter((p) => p.status !== "Active");
  const affectedAllocations = allocations.filter((a) => a.status !== "Full Supply" || !reachable.has(a.node.id));

  // Healing / alternative green pipelines: active routes serving affected/rerouted consumers or BFS bypasses
  const healingPipeSet = new Set();
  const healingPlan = affectedAllocations.map((a) => {
    const chosenRoute = a.routePipes.length > 0 ? a.routePipes : a.altRoute?.pipelineIds || [];
    chosenRoute.forEach((pid) => {
      const p = pipelines.find((item) => item.id === pid);
      if (p && p.status === "Active") healingPipeSet.add(pid);
    });

    const nodeSeq = a.routeNodes.length > 0 ? a.routeNodes : a.altRoute?.nodeIds || [];
    const outcome =
      a.status === "Full Supply"
        ? "FULL RECOVERY"
        : a.status === "Partial Supply"
        ? "PARTIAL RECOVERY"
        : "RECOVERY FAILED";

    return {
      consumerId: a.node.id,
      consumerName: a.node.name,
      priority: a.node.priority,
      demand: a.demand,
      delivered: a.delivered,
      shortage: Number(Math.max(0, a.demand - a.delivered).toFixed(1)),
      outcome,
      nodeSequence: nodeSeq,
      pipelineSequence: chosenRoute
    };
  });

  let overallRecoveryStatus = "NOMINAL";
  if (damagedPipelines.length > 0 || totalShortage > 0) {
    if (totalShortage === 0 && affectedAllocations.length === 0) {
      overallRecoveryStatus = "FULL RECOVERY";
    } else if (totalSupplied > 0 && totalShortage > 0) {
      overallRecoveryStatus = "PARTIAL RECOVERY";
    } else {
      overallRecoveryStatus = "RECOVERY FAILED";
    }
  }

  const enrichedPipelines = pipelines.map((p) => {
    const flow = Number((pipeFlow.get(p.id) || 0).toFixed(1));
    const cap = Math.max(1, Number(p.capacity) || 1);
    const util = Math.min(100, Math.round((flow / cap) * 100));
    const isHealing = p.status === "Active" && healingPipeSet.has(p.id);
    return {
      ...p,
      flow,
      utilization: util,
      isHealing
    };
  });

  return {
    nodeMap,
    allocations,
    pipelines: enrichedPipelines,
    damagedPipelines,
    affectedAllocations,
    healingPlan,
    healingPipeIds: Array.from(healingPipeSet),
    overallRecoveryStatus,
    reachableIds: reachable,
    totalDemand,
    totalSupplied,
    totalShortage,
    availableWater: Number((reservoirWater + tankWater).toFixed(1)),
    connectedCount: allocations.filter((a) => reachable.has(a.node.id)).length
  };
}

// ============================================================================
// 3D-PROJECTED NETWORK HERO CANVAS
// ============================================================================
function Network3DCanvas({
  nodes,
  pipelines,
  yaw,
  pitch,
  zoom,
  onChangeCamera,
  selectedId,
  selectedKind,
  onSelectNode,
  onSelectPipeline,
  traversalPacket = null, // { fromId, toId, edgeId, progress, visitedIds, traversedEdgeIds }
  healingPipeIds = [],
  heightClass = "h-[430px]"
}) {
  const svgRef = useRef(null);
  const dragState = useRef({ dragging: false, lastX: 0, lastY: 0 });
  const [tick, setTick] = useState(0);

  // Smooth animation clock for moving water flow packets along active pipelines
  useEffect(() => {
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      setTick((t) => (t + dt * 0.65) % 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const projectedNodes = useMemo(() => {
    return nodes.map((n) => ({
      ...n,
      proj: project3D(n.x, n.y, n.z || 0, { yaw, pitch, zoom })
    }));
  }, [nodes, yaw, pitch, zoom]);

  const projMap = useMemo(() => new Map(projectedNodes.map((n) => [n.id, n])), [projectedNodes]);
  const healingSet = useMemo(() => new Set(healingPipeIds), [healingPipeIds]);
  const traversedSet = useMemo(() => new Set(traversalPacket?.traversedEdgeIds || []), [traversalPacket]);
  const visitedSet = useMemo(() => new Set(traversalPacket?.visitedIds || []), [traversalPacket]);

  function handlePointerDown(e) {
    dragState.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
  }

  function handlePointerMove(e) {
    if (!dragState.current.dragging) return;
    const dx = e.clientX - dragState.current.lastX;
    const dy = e.clientY - dragState.current.lastY;
    dragState.current.lastX = e.clientX;
    dragState.current.lastY = e.clientY;
    onChangeCamera({
      yaw: ((yaw + dx * 0.45 + 180) % 360) - 180,
      pitch: Math.max(-55, Math.min(55, pitch - dy * 0.35)),
      zoom
    });
  }

  function handlePointerUp() {
    dragState.current.dragging = false;
  }

  // Depth-sort pipelines and nodes back-to-front for believable 3D overlap
  const sortedPipelines = useMemo(() => {
    return [...pipelines]
      .map((p) => {
        const a = projMap.get(p.from);
        const b = projMap.get(p.to);
        if (!a || !b) return null;
        return { p, a, b, avgDepth: (a.proj.depth + b.proj.depth) / 2 };
      })
      .filter(Boolean)
      .sort((m, n) => n.avgDepth - m.avgDepth);
  }, [pipelines, projMap]);

  const sortedNodes = useMemo(() => {
    return [...projectedNodes].sort((a, b) => b.proj.depth - a.proj.depth);
  }, [projectedNodes]);

  // Traveling traversal probe coordinates when BFS/DFS is stepping along an edge
  let probeCoord = null;
  if (traversalPacket?.fromId && traversalPacket?.toId) {
    const src = projMap.get(traversalPacket.fromId);
    const dst = projMap.get(traversalPacket.toId);
    if (src && dst) {
      const t = traversalPacket.progress ?? 1;
      probeCoord = {
        x: src.proj.sx + (dst.proj.sx - src.proj.sx) * t,
        y: src.proj.sy + (dst.proj.sy - src.proj.sy) * t
      };
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#061021] via-[#0A1931] to-[#081326] text-white shadow-lg">
      {/* Top 3D Viewport HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-cyan-400" />
          <span className="font-semibold tracking-wide text-cyan-100">
            3D Network Path Topology (Drag canvas to orbit • Yaw {Math.round(yaw)}° / Pitch {Math.round(pitch)}°)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onChangeCamera({ yaw: -18, pitch: 18, zoom: 1 })}
            className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 font-medium hover:bg-white/20"
          >
            Reset 3D View
          </button>
          <button
            onClick={() => onChangeCamera({ yaw, pitch, zoom: Math.min(1.45, Number((zoom + 0.12).toFixed(2))) })}
            className="rounded-md border border-white/15 bg-white/10 p-1.5 hover:bg-white/20"
            title="Zoom In"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onChangeCamera({ yaw, pitch, zoom: Math.max(0.65, Number((zoom - 0.12).toFixed(2))) })}
            className="rounded-md border border-white/15 bg-white/10 p-1.5 hover:bg-white/20"
            title="Zoom Out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* SVG 3D Projection Surface */}
      <svg
        ref={svgRef}
        viewBox="0 0 960 470"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`${heightClass} w-full cursor-grab select-none active:cursor-grabbing`}
      >
        <defs>
          <radialGradient id="waterPacketGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="1" />
            <stop offset="60%" stopColor="#06B6D4" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="healPacketGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#DCFCE7" stopOpacity="1" />
            <stop offset="60%" stopColor="#16A34A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#16A34A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle 3D perspective floor grid */}
        {[-180, -90, 0, 90, 180].map((gy) => {
          const pLeft = project3D(-430, gy, -120, { yaw, pitch, zoom });
          const pRight = project3D(460, gy, 120, { yaw, pitch, zoom });
          return (
            <line
              key={`grid-${gy}`}
              x1={pLeft.sx}
              y1={pLeft.sy}
              x2={pRight.sx}
              y2={pRight.sy}
              stroke="#1E3A5F"
              strokeWidth="1"
              strokeOpacity="0.35"
            />
          );
        })}

        {/* 3D Pipelines */}
        {sortedPipelines.map(({ p, a, b }) => {
          const isDamaged = p.status !== "Active";
          const isHealing = !isDamaged && (p.isHealing || healingSet.has(p.id));
          const isTraversed = traversedSet.has(p.id);
          const isSelected = selectedKind === "pipeline" && selectedId === p.id;

          let strokeColor = "#06B6D4";
          let strokeWidth = 3.5;
          if (isDamaged) {
            strokeColor = "#DC4444";
            strokeWidth = 4.2;
          } else if (isHealing) {
            strokeColor = "#16A34A";
            strokeWidth = 4.8;
          } else if ((p.flow || 0) === 0) {
            strokeColor = "#64748B";
            strokeWidth = 2.5;
          }

          if (isTraversed) {
            strokeColor = "#F59E0B";
            strokeWidth = 5;
          }
          if (isSelected) {
            strokeWidth += 2;
          }

          const midX = (a.proj.sx + b.proj.sx) / 2;
          const midY = (a.proj.sy + b.proj.sy) / 2;

          // Moving water flow packet position along active pipeline
          const packetX = a.proj.sx + (b.proj.sx - a.proj.sx) * tick;
          const packetY = a.proj.sy + (b.proj.sy - a.proj.sy) * tick;

          return (
            <g
              key={p.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPipeline?.(p.id);
              }}
              className="cursor-pointer"
            >
              {/* Wide hit target */}
              <line
                x1={a.proj.sx}
                y1={a.proj.sy}
                x2={b.proj.sx}
                y2={b.proj.sy}
                stroke="transparent"
                strokeWidth="16"
              />

              {/* Outer depth shadow line */}
              <line
                x1={a.proj.sx}
                y1={a.proj.sy + 3}
                x2={b.proj.sx}
                y2={b.proj.sy + 3}
                stroke="#020617"
                strokeWidth={strokeWidth + 1.5}
                strokeOpacity="0.45"
              />

              {/* Main 3D pipeline path */}
              <line
                x1={a.proj.sx}
                y1={a.proj.sy}
                x2={b.proj.sx}
                y2={b.proj.sy}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeDasharray={isDamaged ? "7 5" : undefined}
                strokeLinecap="round"
              />

              {/* Animated water packet moving along active flow */}
              {!isDamaged && (p.flow || 0) > 0 && (
                <circle
                  cx={packetX}
                  cy={packetY}
                  r={isHealing ? 6.5 : 5}
                  fill={isHealing ? "url(#healPacketGlow)" : "url(#waterPacketGlow)"}
                />
              )}

              {/* Compact edge badge */}
              <g transform={`translate(${midX}, ${midY})`}>
                <rect
                  x="-32"
                  y="-9"
                  width="64"
                  height="16"
                  rx="4"
                  fill={isDamaged ? "#450A0A" : isHealing ? "#052E16" : "#0F172A"}
                  stroke={strokeColor}
                  strokeWidth="1"
                  opacity="0.92"
                />
                <text
                  textAnchor="middle"
                  dy="3"
                  fill={isDamaged ? "#FCA5A5" : isHealing ? "#86EFAC" : "#E2E8F0"}
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {p.id} · {p.flow || 0}/{p.capacity}
                </text>
              </g>
            </g>
          );
        })}

        {/* 3D Nodes */}
        {sortedNodes.map((n) => {
          const meta = NODE_META[n.type] || { fill: "#475569", glow: "#94A3B8", short: "ND" };
          const radius = Math.max(15, Math.min(25, 19 * n.proj.scale));
          const isSelected = selectedKind === "node" && selectedId === n.id;
          const isVisited = visitedSet.has(n.id);
          const isCurrent = traversalPacket?.toId === n.id;

          return (
            <g
              key={n.id}
              transform={`translate(${n.proj.sx}, ${n.proj.sy})`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode?.(n.id);
              }}
              className="cursor-pointer"
            >
              {/* Drop shadow beneath 3D node */}
              <ellipse cx="0" cy={radius + 5} rx={radius * 0.9} ry={5} fill="#020617" opacity="0.55" />

              {(isSelected || isCurrent || isVisited) && (
                <circle
                  r={radius + 6}
                  fill="none"
                  stroke={isCurrent ? "#F59E0B" : isVisited ? "#22D3EE" : "#FFFFFF"}
                  strokeWidth="2.5"
                  strokeDasharray={isCurrent ? undefined : "4 3"}
                />
              )}

              <circle
                r={radius}
                fill={n.active ? meta.fill : "#334155"}
                stroke={meta.glow}
                strokeWidth="2"
              />

              <text textAnchor="middle" dy="3.5" fill="#FFFFFF" fontSize="9.5" fontWeight="800">
                {meta.short}
              </text>

              <text
                textAnchor="middle"
                y={radius + 17}
                fill="#F8FAFC"
                fontSize="10.5"
                fontWeight="600"
              >
                {n.name}
              </text>
            </g>
          );
        })}

        {/* Animated BFS / DFS Traversal Probe */}
        {probeCoord && (
          <g transform={`translate(${probeCoord.x}, ${probeCoord.y})`}>
            <circle r="13" fill="#F59E0B" fillOpacity="0.28" />
            <circle r="7" fill="#F59E0B" stroke="#FFFBEB" strokeWidth="2" />
          </g>
        )}
      </svg>

      {/* Bottom Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#050C18]/90 px-4 py-2 text-xs text-slate-300">
        <div className="flex flex-wrap gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#06B6D4]" /> Active Water Flow
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC4444]" /> Damaged / Blocked Pipe
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> Healing / Alternative Route
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> BFS/DFS Moving Probe
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          {nodes.length} Locations · {pipelines.length} Pipelines
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [network, setNetwork] = useState(() => createInitialNetwork());
  const [activeTab, setActiveTab] = useState("overview");
  const [scenario, setScenario] = useState("normal");

  // 3D camera state
  const [camera, setCamera] = useState({ yaw: -18, pitch: 18, zoom: 1 });

  // Selection state for inspecting/editing nodes & pipelines
  const [selected, setSelected] = useState({ kind: null, id: null });

  // BFS & DFS animated moving path state
  const [traversalAlgo, setTraversalAlgo] = useState("BFS");
  const [startNodeId, setStartNodeId] = useState("N1");
  const [steps, setSteps] = useState([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [edgeProgress, setEdgeProgress] = useState(1);

  // Healing & Complaint Tickets state
  const [lastHealSummary, setLastHealSummary] = useState(null);
  const [complaints, setComplaints] = useState(() => createSeedComplaints());
  const [selectedComplaintId, setSelectedComplaintId] = useState(() => createSeedComplaints()[0]?.id || null);
  const [complaintStageTab, setComplaintStageTab] = useState("overview"); // "overview" | "acknowledgement" | "in_process" | "resolved"
  const [copiedId, setCopiedId] = useState(null);
  const [complaintFilter, setComplaintFilter] = useState("All");
  const [newComplaintPipe, setNewComplaintPipe] = useState("P6");
  const [newComplaintNote, setNewComplaintNote] = useState("");

  // Network Builder form state
  const [newNodeName, setNewNodeName] = useState("");
  const [newNodeType, setNewNodeType] = useState("residential");
  const [newNodeDemand, setNewNodeDemand] = useState(40);
  const [newNodeStorage, setNewNodeStorage] = useState(120);
  const [newNodePriority, setNewNodePriority] = useState("Normal");

  const [edgeFrom, setEdgeFrom] = useState("N6");
  const [edgeTo, setEdgeTo] = useState("N11");
  const [edgeLength, setEdgeLength] = useState(3.2);
  const [edgeCapacity, setEdgeCapacity] = useState(85);

  // Apply non-destructive What-If scenario overlay
  const effectiveNetwork = useMemo(() => {
    if (scenario === "normal") return network;
    if (scenario === "low_reservoir") {
      return {
        ...network,
        nodes: network.nodes.map((n) =>
          n.type === "reservoir" ? { ...n, storage: Math.round((n.capacity || 500) * 0.16) } : n
        )
      };
    }
    if (scenario === "trunk_failure") {
      return {
        ...network,
        pipelines: network.pipelines.map((p) =>
          p.id === "P1" || p.id === "P3" ? { ...p, status: "Blocked" } : p
        )
      };
    }
    if (scenario === "plant_offline") {
      return {
        ...network,
        nodes: network.nodes.map((n) =>
          n.type === "treatment_plant" ? { ...n, active: false } : n
        )
      };
    }
    return network;
  }, [network, scenario]);

  const demandMultiplier = scenario === "peak_demand" ? 1.45 : 1;

  // Live simulation & healing calculation from shared graph
  const sim = useMemo(
    () => evaluateNetworkSimulation(effectiveNetwork, demandMultiplier),
    [effectiveNetwork, demandMultiplier]
  );

  // Build or refresh traversal steps
  function startTraversal(algoKind = traversalAlgo, originId = startNodeId, autoPlay = true) {
    const validStart = effectiveNetwork.nodes.some((n) => n.id === originId)
      ? originId
      : effectiveNetwork.nodes[0]?.id;
    if (!validStart) return;
    const computed =
      algoKind === "BFS"
        ? computeBfsSteps(effectiveNetwork.nodes, effectiveNetwork.pipelines, validStart)
        : computeDfsSteps(effectiveNetwork.nodes, effectiveNetwork.pipelines, validStart);

    setTraversalAlgo(algoKind);
    setStartNodeId(validStart);
    setSteps(computed);
    setStepIndex(0);
    setEdgeProgress(computed.length > 0 && computed[0].fromId ? 0 : 1);
    setIsPlaying(autoPlay && computed.length > 1);
  }

  // Animate traveling probe smoothly along current step's edge before advancing step
  useEffect(() => {
    if (!isPlaying || steps.length === 0) return;

    let raf;
    let lastTime = performance.now();
    let localProg = edgeProgress;

    const animateHop = (now) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const curStep = steps[stepIndex];
      const hasEdgeMove = Boolean(curStep?.fromId && curStep?.toId && curStep.fromId !== curStep.toId);
      const speed = hasEdgeMove ? 1.45 : 2.6;
      localProg += dt * speed;

      if (localProg >= 1) {
        setEdgeProgress(1);
        if (stepIndex < steps.length - 1) {
          const nextIdx = stepIndex + 1;
          const nextStep = steps[nextIdx];
          setStepIndex(nextIdx);
          setEdgeProgress(nextStep?.fromId && nextStep?.toId && nextStep.fromId !== nextStep.toId ? 0 : 1);
          localProg = nextStep?.fromId && nextStep?.toId && nextStep.fromId !== nextStep.toId ? 0 : 1;
        } else {
          setIsPlaying(false);
          return;
        }
      } else {
        setEdgeProgress(localProg);
      }

      raf = requestAnimationFrame(animateHop);
    };

    raf = requestAnimationFrame(animateHop);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, stepIndex, steps]);

  const activeStep = steps[stepIndex] || null;
  const traversalPacket = activeStep
    ? {
        fromId: activeStep.fromId,
        toId: activeStep.toId,
        edgeId: activeStep.edgeId,
        progress: edgeProgress,
        visitedIds: activeStep.visited,
        traversedEdgeIds: activeStep.traversedEdges
      }
    : null;

  // Compute the best active BFS/healing route for a complaint ticket so Resolved Path always reflects real graph state
  function buildResolvedPathForComplaint(ticket, currentSim, currentNet) {
    const sources = currentNet.nodes.filter((n) => NODE_META[n.type]?.isSource && n.active);
    const primarySource = sources[0]?.id || currentNet.nodes[0]?.id || "N1";

    // Try finding an affected consumer first to get a concrete route to an affected zone
    const affectedConsumer = currentSim.allocations.find(
      (a) => ticket.affectedZones.some((z) => z.startsWith(a.node.name)) && a.routeNodes.length > 0
    );

    if (affectedConsumer) {
      return {
        nodeSequence: affectedConsumer.routeNodes,
        pipelineSequence: affectedConsumer.routePipes,
        summary: `Restored/routed supply to ${affectedConsumer.node.name} (${affectedConsumer.delivered}/${affectedConsumer.demand} units) via active path.`
      };
    }

    // Fallback to BFS route from primary reservoir to first reachable consumer
    const sampleConsumer =
      currentSim.allocations.find((a) => a.routeNodes.length > 0) ||
      currentNet.nodes.find((n) => NODE_META[n.type]?.isConsumer);

    if (sampleConsumer && primarySource) {
      const bfs = findActiveBfsRoute(currentNet.nodes, currentNet.pipelines, primarySource, sampleConsumer.node.id);
      if (bfs && bfs.nodeIds.length > 0) {
        return {
          nodeSequence: bfs.nodeIds,
          pipelineSequence: bfs.pipelineIds,
          summary: `Verified active BFS supply path from ${primarySource} to ${sampleConsumer.node.name} (${bfs.pipelineIds.join(" → ") || "direct"}).`
        };
      }
    }

    return {
      nodeSequence: currentSim.healingPipeIds.length > 0 ? [primarySource, ...currentSim.healingPipeIds] : [primarySource],
      pipelineSequence: currentSim.healingPipeIds,
      summary:
        currentSim.healingPipeIds.length > 0
          ? `Active emerald healing links engaged: ${currentSim.healingPipeIds.join(" → ")}.`
          : "No active path available; verify pipeline repair or reservoir availability."
    };
  }

  // Transition a complaint through Pending -> Acknowledged -> In Process -> Resolved
  function updateComplaintLifecycleStatus(complaintId, nextStatus) {
    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id !== complaintId) return c;
        const resolvedPath =
          nextStatus === "Resolved"
            ? buildResolvedPathForComplaint(c, sim, effectiveNetwork)
            : c.resolvedPath;

        return {
          ...c,
          status: nextStatus,
          acknowledgedAt:
            (nextStatus === "Acknowledged" || nextStatus === "In Progress" || nextStatus === "Resolved") &&
            !c.acknowledgedAt
              ? nowLabel
              : c.acknowledgedAt,
          resolvedAt: nextStatus === "Resolved" ? nowLabel : nextStatus !== "Resolved" ? null : c.resolvedAt,
          resolvedPath
        };
      })
    );
    setSelectedComplaintId(complaintId);
    if (nextStatus === "Acknowledged") setComplaintStageTab("acknowledgement");
    if (nextStatus === "In Progress") setComplaintStageTab("in_process");
    if (nextStatus === "Resolved") setComplaintStageTab("resolved");
  }

  function toggleComplaintActionStep(complaintId, stepId) {
    setComplaints((prev) =>
      prev.map((c) => {
        if (c.id !== complaintId) return c;
        const updatedSteps = (c.actionSteps || []).map((st) =>
          st.id === stepId ? { ...st, done: !st.done } : st
        );
        return { ...c, actionSteps: updatedSteps };
      })
    );
  }

  function copyAcknowledgementLetter(ticket) {
    const letterText = [
      `KNOWLEDGE ACKNOWLEDGEMENT LETTER — EVERY DROP MATTERS (SDG 6)`,
      `Ticket ID: ${ticket.id} | Status: ${ticket.status} | Severity: ${ticket.severity}`,
      `Logged At: ${ticket.createdAt} | Acknowledged At: ${ticket.acknowledgedAt || "Pending Confirmation"}`,
      `Failed / Monitored Pipeline: ${ticket.failedPipeline} (${ticket.faultType})`,
      `Estimated Shortage: ${ticket.estimatedShortage} units`,
      `Affected Zones: ${ticket.affectedZones.join(", ") || "None"}`,
      `Priority Zones: ${(ticket.priorityZones || []).join(", ") || "Hospitals & Schools"}`,
      `Operator Note: ${ticket.notes}`
    ].join("\n");

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(letterText).catch(() => {});
    }
    setCopiedId(ticket.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  // Automatically create/sync emergency complaint tickets when recovery is partial or failed
  function syncEmergencyComplaints(simState, sourceNet) {
    if (simState.totalShortage <= 0 && simState.damagedPipelines.length === 0) return;

    if (simState.totalShortage > 0) {
      const pipeCodes = simState.damagedPipelines.map((p) => p.id).sort().join("-") || "CAPACITY";
      const dedupKey = `AUTO-${pipeCodes}-${sourceNet.nodes.length}`;

      setComplaints((prev) => {
        const alreadyOpen = prev.some((c) => c.dedupKey === dedupKey && c.status !== "Resolved");
        if (alreadyOpen) return prev;

        const leadPipe = simState.damagedPipelines[0];
        const failedLabel = leadPipe
          ? `${leadPipe.id} (${leadPipe.from} → ${leadPipe.to})`
          : "Network Capacity Bottleneck";
        const faultKind = leadPipe ? leadPipe.status : "Supply Deficit";
        const priorityList = simState.allocations
          .filter((a) => a.node.priority === "Critical" || a.node.priority === "High")
          .map((a) => `${a.node.name} (${a.node.priority})`);

        const ticket = {
          id: `CMP-${Math.floor(1000 + Math.random() * 9000)}`,
          dedupKey,
          failedPipeline: failedLabel,
          faultType: faultKind,
          affectedZones: simState.affectedAllocations.map(
            (a) => `${a.node.name} (${a.delivered}/${a.demand})`
          ),
          priorityZones: priorityList,
          estimatedShortage: simState.totalShortage,
          severity: simState.overallRecoveryStatus === "RECOVERY FAILED" ? "Critical" : "High",
          status: "Pending",
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          acknowledgedAt: null,
          resolvedAt: null,
          notes: `Auto-Heal outcome: ${simState.overallRecoveryStatus}. Alternative emerald route evaluated.`,
          actionSteps: createDefaultActionSteps(failedLabel, faultKind, simState.totalShortage),
          resolvedPath: null
        };
        setSelectedComplaintId(ticket.id);
        return [ticket, ...prev];
      });
    }
  }

  function handleRunHealing() {
    setLastHealSummary({
      ranAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      outcome: sim.overallRecoveryStatus,
      healingPipeCount: sim.healingPipeIds.length,
      totalSupplied: sim.totalSupplied,
      totalDemand: sim.totalDemand,
      totalShortage: sim.totalShortage
    });
    syncEmergencyComplaints(sim, effectiveNetwork);
    setActiveTab("healing");
  }

  function handlePipelineStatusChange(pipeId, nextStatus) {
    setNetwork((prev) => {
      const updated = {
        ...prev,
        pipelines: prev.pipelines.map((p) => (p.id === pipeId ? { ...p, status: nextStatus } : p))
      };
      const nextSim = evaluateNetworkSimulation(updated, demandMultiplier);
      if (nextStatus !== "Active" && nextSim.totalShortage > 0) {
        setTimeout(() => syncEmergencyComplaints(nextSim, updated), 0);
      }
      return updated;
    });
  }

  function handleRepairAllPipelines() {
    setNetwork((prev) => ({
      ...prev,
      pipelines: prev.pipelines.map((p) => ({ ...p, status: "Active" }))
    }));
    setLastHealSummary(null);
  }

  function handleResetNetwork() {
    setNetwork(createInitialNetwork());
    setScenario("normal");
    setSteps([]);
    setStepIndex(0);
    setIsPlaying(false);
    setLastHealSummary(null);
    setSelected({ kind: null, id: null });
  }

  function handleAddNode(e) {
    e.preventDefault();
    const meta = NODE_META[newNodeType] || NODE_META.residential;
    const id = `N${Math.floor(12 + Math.random() * 88)}`;
    const x = Math.round(-260 + Math.random() * 620);
    const y = Math.round(-130 + Math.random() * 280);
    const z = Math.round(-60 + Math.random() * 120);

    const created = {
      id,
      name: newNodeName.trim() || `${meta.label} ${id}`,
      type: newNodeType,
      x,
      y,
      z,
      demand: meta.isConsumer ? Math.max(0, Number(newNodeDemand) || 0) : 0,
      storage: meta.isStorage ? Math.max(0, Number(newNodeStorage) || 0) : 0,
      capacity: meta.isStorage ? Math.max(50, (Number(newNodeStorage) || 100) + 40) : 0,
      priority: newNodePriority,
      active: true
    };

    setNetwork((prev) => ({ ...prev, nodes: [...prev.nodes, created] }));
    setNewNodeName("");
    setSelected({ kind: "node", id });
  }

  function handleDeleteNode(nodeId) {
    setNetwork((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      pipelines: prev.pipelines.filter((p) => p.from !== nodeId && p.to !== nodeId)
    }));
    if (selected.id === nodeId) setSelected({ kind: null, id: null });
  }

  function handleAddPipeline(e) {
    e.preventDefault();
    if (!edgeFrom || !edgeTo || edgeFrom === edgeTo) return;
    const id = `P${Math.floor(13 + Math.random() * 87)}`;
    const created = {
      id,
      from: edgeFrom,
      to: edgeTo,
      length: Math.max(0.2, Number(edgeLength) || 2.0),
      capacity: Math.max(10, Number(edgeCapacity) || 75),
      status: "Active",
      material: "Ductile Iron",
      age: 5
    };
    setNetwork((prev) => ({ ...prev, pipelines: [...prev.pipelines, created] }));
    setSelected({ kind: "pipeline", id });
  }

  function handleDeletePipeline(pipeId) {
    setNetwork((prev) => ({
      ...prev,
      pipelines: prev.pipelines.filter((p) => p.id !== pipeId)
    }));
    if (selected.id === pipeId) setSelected({ kind: null, id: null });
  }

  function handleCreateManualComplaint(e) {
    e.preventDefault();
    const pipe = sim.pipelines.find((p) => p.id === newComplaintPipe) || sim.pipelines[0];
    if (!pipe) return;
    const failedLabel = `${pipe.id} (${pipe.from} → ${pipe.to})`;
    const faultKind = pipe.status === "Active" ? "Reported Anomaly" : pipe.status;
    const shortageVal = sim.totalShortage > 0 ? sim.totalShortage : 15.0;
    const priorityList = sim.allocations
      .filter((a) => a.node.priority === "Critical" || a.node.priority === "High")
      .map((a) => `${a.node.name} (${a.node.priority})`);

    const ticket = {
      id: `CMP-${Math.floor(1000 + Math.random() * 9000)}`,
      dedupKey: `MANUAL-${Date.now()}`,
      failedPipeline: failedLabel,
      faultType: faultKind,
      affectedZones:
        sim.affectedAllocations.length > 0
          ? sim.affectedAllocations.map((a) => `${a.node.name} (${a.delivered}/${a.demand})`)
          : ["Monitoring Sector"],
      priorityZones: priorityList,
      estimatedShortage: shortageVal,
      severity: pipe.status === "Blocked" ? "Critical" : "High",
      status: "Pending",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      acknowledgedAt: null,
      resolvedAt: null,
      notes: newComplaintNote.trim() || "Logged by network operator for priority inspection.",
      actionSteps: createDefaultActionSteps(failedLabel, faultKind, shortageVal),
      resolvedPath: null
    };
    setComplaints((prev) => [ticket, ...prev]);
    setSelectedComplaintId(ticket.id);
    setComplaintStageTab("acknowledgement");
    setNewComplaintNote("");
  }

  const filteredComplaints = useMemo(() => {
    if (complaintFilter === "All") return complaints;
    return complaints.filter((c) => c.status === complaintFilter);
  }, [complaints, complaintFilter]);

  const activeComplaint = useMemo(() => {
    return (
      complaints.find((c) => c.id === selectedComplaintId) ||
      filteredComplaints[0] ||
      complaints[0] ||
      null
    );
  }, [complaints, selectedComplaintId, filteredComplaints]);

  const combinedHealingPipeIds = useMemo(() => {
    const set = new Set(sim.healingPipeIds);
    if (activeComplaint?.status === "Resolved" && activeComplaint.resolvedPath?.pipelineSequence) {
      activeComplaint.resolvedPath.pipelineSequence.forEach((pid) => set.add(pid));
    }
    return Array.from(set);
  }, [sim.healingPipeIds, activeComplaint]);

  const selectedNode =
    selected.kind === "node" ? effectiveNetwork.nodes.find((n) => n.id === selected.id) : null;
  const selectedPipeline =
    selected.kind === "pipeline" ? sim.pipelines.find((p) => p.id === selected.id) : null;

  const openComplaintsCount = complaints.filter((c) => c.status !== "Resolved").length;

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-slate-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#142D4E] text-cyan-400 shadow-sm">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-[#142D4E] sm:text-lg">
                  Every Drop Matters
                </h1>
                <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-bold text-cyan-900">
                  SDG 6 · Graph Engine
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Smart Water Distribution Network — 3D Flow, BFS/DFS Traversal, Healing &amp; Incidents
              </p>
            </div>
          </div>

          {/* Section Switcher Tabs */}
          <nav className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "overview", label: "3D Overview & KPIs", icon: Layers },
              { id: "traversal", label: "BFS / DFS Flow", icon: Compass },
              { id: "healing", label: "Failure & Healing", icon: ShieldAlert },
              { id: "complaints", label: `Complaints (${openComplaintsCount})`, icon: FileWarning },
              { id: "builder", label: "Network Builder", icon: Sliders }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#142D4E] text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleRunHealing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Sparkles className="h-3.5 w-3.5" /> Run Healing
            </button>
            <button
              onClick={handleResetNetwork}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-5">
        {/* ====================================================================
            HERO SECTION: 3D NETWORK DIAGRAM + SCENARIO BAR + LIVE KPIs
           ==================================================================== */}
        <section className="space-y-4">
          {/* Scenario & Quick Simulation Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="mr-1 font-bold text-[#142D4E]">Simulation Scenario:</span>
              {[
                { id: "normal", label: "Nominal Supply" },
                { id: "low_reservoir", label: "Low Reservoir (16%)" },
                { id: "peak_demand", label: "Peak Demand (+45%)" },
                { id: "trunk_failure", label: "2 Trunk Pipes Blocked" },
                { id: "plant_offline", label: "Treatment Plant Offline" }
              ].map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setScenario(sc.id)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    scenario === sc.id
                      ? "bg-cyan-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Recovery State:</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  sim.overallRecoveryStatus === "NOMINAL" || sim.overallRecoveryStatus === "FULL RECOVERY"
                    ? "bg-emerald-100 text-emerald-800"
                    : sim.overallRecoveryStatus === "PARTIAL RECOVERY"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {sim.overallRecoveryStatus}
              </span>
            </div>
          </div>

          {/* 3D Hero Diagram + Inspector Side Panel */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <Network3DCanvas
                nodes={effectiveNetwork.nodes}
                pipelines={sim.pipelines}
                yaw={camera.yaw}
                pitch={camera.pitch}
                zoom={camera.zoom}
                onChangeCamera={setCamera}
                selectedId={selected.id}
                selectedKind={selected.kind}
                onSelectNode={(id) => setSelected({ kind: "node", id })}
                onSelectPipeline={(id) => setSelected({ kind: "pipeline", id })}
                traversalPacket={traversalPacket}
                healingPipeIds={combinedHealingPipeIds}
                heightClass="h-[430px]"
              />
            </div>

            {/* Right Inspector Card for Selected Node or Pipeline */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-4">
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                  <h2 className="text-sm font-bold text-[#142D4E]">Live 3D Element Inspector</h2>
                  <span className="text-[11px] text-slate-400">Click node or pipe</span>
                </div>

                {selectedNode ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{selectedNode.name}</div>
                        <div className="text-slate-500">
                          ID: {selectedNode.id} · {NODE_META[selectedNode.type]?.label}
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                        {selectedNode.priority}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
                      <div>
                        <div className="text-slate-500">3D Coords (X,Y,Z)</div>
                        <div className="font-mono font-semibold">
                          ({selectedNode.x}, {selectedNode.y}, {selectedNode.z || 0})
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500">BFS Reachable</div>
                        <div className="font-semibold">
                          {sim.reachableIds.has(selectedNode.id) ? "Reachable" : "Unreachable"}
                        </div>
                      </div>
                      {NODE_META[selectedNode.type]?.isConsumer && (
                        <div>
                          <div className="text-slate-500">Demand</div>
                          <div className="font-semibold">{selectedNode.demand} units</div>
                        </div>
                      )}
                      {NODE_META[selectedNode.type]?.isStorage && (
                        <div>
                          <div className="text-slate-500">Storage</div>
                          <div className="font-semibold">
                            {selectedNode.storage} / {selectedNode.capacity}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => startTraversal(traversalAlgo, selectedNode.id, true)}
                      className="w-full rounded-lg bg-[#142D4E] py-2 font-semibold text-white hover:bg-slate-800"
                    >
                      Run {traversalAlgo} Traversal From {selectedNode.id}
                    </button>
                  </div>
                ) : selectedPipeline ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          Pipeline {selectedPipeline.id} ({selectedPipeline.from} → {selectedPipeline.to})
                        </div>
                        <div className="text-slate-500">
                          {selectedPipeline.material} · {selectedPipeline.length} km · Cap {selectedPipeline.capacity}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-bold ${
                          selectedPipeline.status === "Active"
                            ? selectedPipeline.isHealing
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-cyan-100 text-cyan-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {selectedPipeline.isHealing && selectedPipeline.status === "Active"
                          ? "Healing Path"
                          : selectedPipeline.status}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="mb-1 flex justify-between text-slate-600">
                        <span>Current Flow</span>
                        <span className="font-bold">
                          {selectedPipeline.flow} / {selectedPipeline.capacity} ({selectedPipeline.utilization}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full ${
                            selectedPipeline.status !== "Active"
                              ? "bg-red-500"
                              : selectedPipeline.isHealing
                              ? "bg-emerald-500"
                              : "bg-cyan-500"
                          }`}
                          style={{ width: `${selectedPipeline.utilization}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 font-semibold text-slate-700">Set Pipeline Condition</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PIPELINE_STATUSES.map((st) => (
                          <button
                            key={st}
                            onClick={() => handlePipelineStatusChange(selectedPipeline.id, st)}
                            className={`rounded-lg border px-2.5 py-1.5 font-semibold transition ${
                              selectedPipeline.status === st
                                ? st === "Active"
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : "border-red-600 bg-red-600 text-white"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs text-slate-600">
                    <p>
                      Select any node or pipeline in the 3D network above to inspect flow, toggle fault states (
                      <span className="font-semibold text-red-600">Active / Leaking / Blocked / Maintenance</span>),
                      or launch a moving BFS/DFS path probe.
                    </p>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-950">
                      <div className="font-bold">Emerald Healing Routes</div>
                      <p className="mt-0.5 text-[11px]">
                        Whenever a pipeline fails or demand is stressed, active bypass/reroute paths illuminate in{" "}
                        <span className="font-bold text-emerald-700">emerald green</span> with animated flow packets.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Zone Supply Summary inside Inspector */}
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Consumer Supply Snapshot
                </div>
                <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-xs">
                  {sim.allocations.map((a) => (
                    <div key={a.node.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                      <span className="truncate font-medium text-slate-800">{a.node.name}</span>
                      <span
                        className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          a.status === "Full Supply"
                            ? "bg-emerald-100 text-emerald-800"
                            : a.status === "Partial Supply"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {a.delivered}/{a.demand}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Locations</div>
              <div className="mt-1 text-xl font-extrabold text-[#142D4E]">{effectiveNetwork.nodes.length}</div>
              <div className="text-[11px] text-slate-500">BFS Reachable: {sim.reachableIds.size}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Damaged Pipes</div>
              <div className="mt-1 text-xl font-extrabold text-[#DC4444]">{sim.damagedPipelines.length}</div>
              <div className="text-[11px] text-slate-500">Total: {effectiveNetwork.pipelines.length}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Healing Paths</div>
              <div className="mt-1 text-xl font-extrabold text-[#16A34A]">{sim.healingPipeIds.length}</div>
              <div className="text-[11px] text-slate-500">Active green links</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Water Supplied</div>
              <div className="mt-1 text-xl font-extrabold text-[#0284C7]">{sim.totalSupplied}</div>
              <div className="text-[11px] text-slate-500">Demand: {sim.totalDemand}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Water Shortage</div>
              <div className={`mt-1 text-xl font-extrabold ${sim.totalShortage > 0 ? "text-[#DC4444]" : "text-[#16A34A]"}`}>
                {sim.totalShortage}
              </div>
              <div className="text-[11px] text-slate-500">Affected: {sim.affectedAllocations.length} zones</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-400">Open Complaints</div>
              <div className="mt-1 text-xl font-extrabold text-amber-600">{openComplaintsCount}</div>
              <div className="text-[11px] text-slate-500">Total logged: {complaints.length}</div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            TAB 4: EMERGENCY COMPLAINT TICKETS & RESOLUTION LIFECYCLE
           ==================================================================== */}
        {activeTab === "complaints" && (
          <section className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Raise New Complaint Form */}
              <form
                onSubmit={handleCreateManualComplaint}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4"
              >
                <h2 className="text-sm font-bold text-[#142D4E]">Raise Emergency Complaint</h2>
                <p className="text-xs text-slate-500">
                  Raising a complaint initializes its Knowledge Acknowledgement Letter, In-Process field checklist, and Resolved Path record.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-600">Pipeline / Sector</label>
                  <select
                    value={newComplaintPipe}
                    onChange={(e) => setNewComplaintPipe(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  >
                    {sim.pipelines.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} ({p.from} → {p.to}) — {p.status}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600">Field Observation / Note</label>
                  <textarea
                    rows={3}
                    value={newComplaintNote}
                    onChange={(e) => setNewComplaintNote(e.target.value)}
                    placeholder="Describe leak, pressure drop, or affected neighborhood..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#142D4E] py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  Raise Complaint Ticket
                </button>
              </form>

              {/* Complaint Ticket Queue */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#142D4E]">
                    Incident &amp; Complaint Queue ({filteredComplaints.length})
                  </h2>
                  <div className="flex flex-wrap items-center gap-1">
                    <Filter className="mr-1 h-3.5 w-3.5 text-slate-400" />
                    {["All", ...COMPLAINT_STATUSES].map((st) => (
                      <button
                        key={st}
                        onClick={() => setComplaintFilter(st)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          complaintFilter === st
                            ? "bg-cyan-600 text-white"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredComplaints.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                    No complaint tickets match filter &ldquo;{complaintFilter}&rdquo;.
                  </div>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {filteredComplaints.map((c) => {
                      const isSelectedTicket = activeComplaint?.id === c.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => setSelectedComplaintId(c.id)}
                          className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                            isSelectedTicket
                              ? "border-[#142D4E] bg-sky-50/50 ring-1 ring-[#142D4E]"
                              : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/70"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-extrabold text-[#142D4E]">{c.id}</span>
                              <span className="font-bold text-slate-800">{c.failedPipeline}</span>
                              <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                {c.faultType}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  c.status === "Resolved"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : c.status === "In Progress"
                                    ? "bg-sky-100 text-sky-800"
                                    : c.status === "Acknowledged"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-red-100 text-red-800"
                                }`}
                              >
                                {c.status}
                              </span>
                              <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                            </div>
                          </div>

                          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-slate-700">
                            <span>
                              <strong>Shortage:</strong>{" "}
                              <span className="font-mono font-bold text-red-700">{c.estimatedShortage} units</span> ·{" "}
                              <strong>Zones:</strong> {c.affectedZones.join(", ") || "None"}
                            </span>
                            <div className="flex flex-wrap gap-1" onClick={(e) => e.stopPropagation()}>
                              {COMPLAINT_STATUSES.map((st) => (
                                <button
                                  key={st}
                                  onClick={() => updateComplaintLifecycleStatus(c.id, st)}
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                                    c.status === st
                                      ? "bg-[#142D4E] text-white"
                                      : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ================================================================
                DETAILED RESOLUTION WORKSPACE FOR SELECTED COMPLAINT
                (Knowledge Acknowledgement Letter • In Process Steps • Resolved Path)
               ================================================================ */}
            {activeComplaint && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                {/* Stage Stepper Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#142D4E] px-2.5 py-1 font-mono text-xs font-bold text-white">
                        {activeComplaint.id}
                      </span>
                      <h3 className="text-base font-extrabold text-[#142D4E]">
                        Resolution Lifecycle — {activeComplaint.failedPipeline}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Current Stage: <strong>{activeComplaint.status}</strong> · Raised at {activeComplaint.createdAt}
                      {activeComplaint.acknowledgedAt ? ` · Acknowledged at ${activeComplaint.acknowledgedAt}` : ""}
                      {activeComplaint.resolvedAt ? ` · Resolved at ${activeComplaint.resolvedAt}` : ""}
                    </p>
                  </div>

                  {/* Lifecycle Stage Switcher */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "overview", label: "Stage Flow", icon: Clock },
                      { id: "acknowledgement", label: "Acknowledgement Letter", icon: FileText },
                      { id: "in_process", label: "In Process Actions", icon: Wrench },
                      { id: "resolved", label: "Resolved Path & Solution", icon: ShieldCheck }
                    ].map((sTab) => {
                      const StageIcon = sTab.icon;
                      return (
                        <button
                          key={sTab.id}
                          onClick={() => setComplaintStageTab(sTab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                            complaintStageTab === sTab.id
                              ? "bg-cyan-600 text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          <StageIcon className="h-3.5 w-3.5" />
                          {sTab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4-Stage Progress Bar */}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {COMPLAINT_STATUSES.map((stage, idx) => {
                    const currentIdx = COMPLAINT_STATUSES.indexOf(activeComplaint.status);
                    const reached = idx <= currentIdx;
                    return (
                      <button
                        key={stage}
                        onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, stage)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                          reached
                            ? stage === "Resolved"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-cyan-300 bg-cyan-50 text-[#142D4E]"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                        }`}
                      >
                        <span>
                          {idx + 1}. {stage}
                        </span>
                        {reached && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>

                {/* Stage Flow Summary View */}
                {complaintStageTab === "overview" && (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between font-bold text-[#142D4E]">
                        <span>1. Knowledge Acknowledgement</span>
                        <button
                          onClick={() => setComplaintStageTab("acknowledgement")}
                          className="text-cyan-700 underline"
                        >
                          Open Letter
                        </button>
                      </div>
                      <p className="mt-1.5 text-slate-600">
                        {activeComplaint.acknowledgedAt
                          ? `Acknowledged at ${activeComplaint.acknowledgedAt}. Official incident receipt recorded with shortage (${activeComplaint.estimatedShortage} units) and priority zones.`
                          : "Awaiting operator confirmation of Knowledge Acknowledgement Letter."}
                      </p>
                      {!activeComplaint.acknowledgedAt && (
                        <button
                          onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "Acknowledged")}
                          className="mt-3 rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400"
                        >
                          Acknowledge &amp; Issue Letter
                        </button>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between font-bold text-[#142D4E]">
                        <span>2. In Process Field Actions</span>
                        <button
                          onClick={() => setComplaintStageTab("in_process")}
                          className="text-cyan-700 underline"
                        >
                          Checklist
                        </button>
                      </div>
                      <p className="mt-1.5 text-slate-600">
                        Completed{" "}
                        <strong>
                          {(activeComplaint.actionSteps || []).filter((s) => s.done).length} /{" "}
                          {(activeComplaint.actionSteps || []).length}
                        </strong>{" "}
                        isolation, BFS bypass, storage reserve, and pressure verification steps.
                      </p>
                      <button
                        onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "In Progress")}
                        className="mt-3 rounded-lg bg-[#142D4E] px-3 py-1.5 font-bold text-white hover:bg-slate-800"
                      >
                        Move to In Process
                      </button>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <div className="flex items-center justify-between font-bold text-emerald-950">
                        <span>3. Resolved Path &amp; Solution</span>
                        <button
                          onClick={() => setComplaintStageTab("resolved")}
                          className="text-emerald-700 underline"
                        >
                          View Path
                        </button>
                      </div>
                      <p className="mt-1.5 text-emerald-900">
                        {activeComplaint.status === "Resolved" && activeComplaint.resolvedPath
                          ? `Resolved at ${activeComplaint.resolvedAt}. Path: ${activeComplaint.resolvedPath.nodeSequence.join(" → ")}`
                          : "Mark ticket as Resolved to compute and highlight the final restored/alternative route on the 3D map."}
                      </p>
                      {activeComplaint.status !== "Resolved" && (
                        <button
                          onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "Resolved")}
                          className="mt-3 rounded-lg bg-[#16A34A] px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                        >
                          Resolve &amp; Lock Path
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Knowledge Acknowledgement Letter View */}
                {complaintStageTab === "acknowledgement" && (
                  <div className="mt-4 rounded-2xl border-2 border-slate-200 bg-[#FAFBFD] p-5 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-700">
                          Official In-App Incident Receipt
                        </div>
                        <h4 className="mt-0.5 text-base font-extrabold text-[#142D4E]">
                          Knowledge Acknowledgement Letter — {activeComplaint.id}
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => copyAcknowledgementLetter(activeComplaint)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          {copiedId === activeComplaint.id ? "Copied Letter" : "Copy Letter"}
                        </button>
                        <button
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Printer className="h-3.5 w-3.5" /> Print
                        </button>
                        {!activeComplaint.acknowledgedAt && (
                          <button
                            onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "Acknowledged")}
                            className="rounded-lg bg-[#16A34A] px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                          >
                            Confirm Acknowledgement
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5 leading-relaxed text-slate-700">
                      <p>
                        <strong>Date / Time Logged:</strong> {activeComplaint.createdAt} &nbsp;|&nbsp;{" "}
                        <strong>Acknowledged Timestamp:</strong>{" "}
                        {activeComplaint.acknowledgedAt || "Pending Operator Confirmation"}
                      </p>
                      <p>
                        This Knowledge Acknowledgement Letter confirms that complaint{" "}
                        <strong className="font-mono text-[#142D4E]">{activeComplaint.id}</strong> regarding pipeline{" "}
                        <strong>{activeComplaint.failedPipeline}</strong> (Fault Type:{" "}
                        <strong className="text-red-700">{activeComplaint.faultType}</strong>, Severity:{" "}
                        <strong>{activeComplaint.severity}</strong>) has been logged into the Every Drop Matters
                        graph simulation engine.
                      </p>
                      <p>
                        <strong>Estimated Water Deficit:</strong>{" "}
                        <span className="font-mono font-bold text-red-700">
                          {activeComplaint.estimatedShortage} units
                        </span>{" "}
                        &nbsp;|&nbsp; <strong>Affected Zones:</strong>{" "}
                        {activeComplaint.affectedZones.join(", ") || "None"}
                      </p>
                      <p>
                        <strong>Priority Safeguard Zones:</strong>{" "}
                        {(activeComplaint.priorityZones || []).join(", ") ||
                          "St. Martha's Hospital (Critical), National High School (High)"}
                      </p>
                      <p className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                        <strong>Recorded Note:</strong> {activeComplaint.notes}
                      </p>
                    </div>
                  </div>
                )}

                {/* In Process Field & Engineering Checklist View */}
                {complaintStageTab === "in_process" && (
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                      <div>
                        <div className="font-bold text-[#142D4E]">
                          In-Process Field &amp; Network Actions ({activeComplaint.status})
                        </div>
                        <p className="text-slate-500">
                          Check off actions performed while isolating the fault, rerouting flow, and stabilizing pressure.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "In Progress")}
                          className="rounded-lg bg-cyan-600 px-3 py-1.5 font-bold text-white hover:bg-cyan-700"
                        >
                          Mark In Process
                        </button>
                        <button
                          onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "Resolved")}
                          className="rounded-lg bg-[#16A34A] px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                        >
                          Complete &amp; Resolve
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {(activeComplaint.actionSteps || []).map((step) => (
                        <div
                          key={step.id}
                          onClick={() => toggleComplaintActionStep(activeComplaint.id, step.id)}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                            step.done
                              ? "border-emerald-200 bg-emerald-50/60"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >
                          {step.done ? (
                            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          )}
                          <div>
                            <div
                              className={`font-bold ${
                                step.done ? "text-emerald-950 line-through" : "text-slate-900"
                              }`}
                            >
                              {step.title}
                            </div>
                            <div className="mt-0.5 text-slate-600">{step.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resolved Path & Resolution Solution View */}
                {complaintStageTab === "resolved" && (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200/80 pb-3">
                      <div className="flex items-center gap-2">
                        <Route className="h-4 w-4 text-emerald-700" />
                        <h4 className="text-sm font-extrabold text-emerald-950">
                          Resolved Path &amp; Engineering Solution Report
                        </h4>
                      </div>
                      {activeComplaint.status !== "Resolved" ? (
                        <button
                          onClick={() => updateComplaintLifecycleStatus(activeComplaint.id, "Resolved")}
                          className="rounded-lg bg-[#16A34A] px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                        >
                          Generate &amp; Lock Resolved Path
                        </button>
                      ) : (
                        <span className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
                          Resolved at {activeComplaint.resolvedAt || "Now"}
                        </span>
                      )}
                    </div>

                    {(() => {
                      const pathInfo =
                        activeComplaint.resolvedPath ||
                        buildResolvedPathForComplaint(activeComplaint, sim, effectiveNetwork);
                      return (
                        <div className="mt-3 space-y-3 text-slate-800">
                          <div>
                            <div className="text-[11px] font-bold uppercase text-emerald-800">
                              Resolved Node Sequence
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-xs font-bold">
                              {pathInfo.nodeSequence.map((nid, i) => {
                                const nodeObj = effectiveNetwork.nodes.find((n) => n.id === nid);
                                return (
                                  <React.Fragment key={`${nid}-${i}`}>
                                    <span className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-emerald-950 shadow-sm">
                                      {nid} {nodeObj ? `(${nodeObj.name})` : ""}
                                    </span>
                                    {i < pathInfo.nodeSequence.length - 1 && (
                                      <span className="text-emerald-700">→</span>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
                              <div className="font-bold text-emerald-950">Restored / Alternative Pipelines</div>
                              <div className="mt-1 font-mono text-emerald-800">
                                {pathInfo.pipelineSequence.length > 0
                                  ? pathInfo.pipelineSequence.join(" → ")
                                  : "Direct / Active Network"}
                              </div>
                            </div>
                            <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
                              <div className="font-bold text-emerald-950">Network Supply &amp; Coverage</div>
                              <div className="mt-1">
                                Supplied <strong>{sim.totalSupplied}</strong> / <strong>{sim.totalDemand}</strong>{" "}
                                units (Remaining Shortage: <strong>{sim.totalShortage}</strong>)
                              </div>
                            </div>
                          </div>

                          <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-200">
                            <div className="font-bold text-emerald-950">Resolution Solution Summary</div>
                            <p className="mt-1 leading-relaxed text-slate-700">{pathInfo.summary}</p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ====================================================================
            TAB 2: MOVING PATH BFS & DFS TRAVERSAL SIMULATOR
           ==================================================================== */}
        {activeTab === "traversal" && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#142D4E]">Animated Moving Path Traversal</h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                  {traversalAlgo} Probe
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => startTraversal("BFS", startNodeId, true)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    traversalAlgo === "BFS"
                      ? "bg-[#142D4E] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Run Moving BFS
                </button>
                <button
                  onClick={() => startTraversal("DFS", startNodeId, true)}
                  className={`rounded-xl py-2 text-xs font-bold transition ${
                    traversalAlgo === "DFS"
                      ? "bg-[#142D4E] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Run Moving DFS
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">Start Location</label>
                <select
                  value={startNodeId}
                  onChange={(e) => startTraversal(traversalAlgo, e.target.value, false)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                >
                  {effectiveNetwork.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.id} — {n.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Playback Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    if (steps.length === 0) startTraversal(traversalAlgo, startNodeId, true);
                    else setIsPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Play className="h-3.5 w-3.5" /> Play
                </button>
                <button
                  onClick={() => setIsPlaying(false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    if (steps.length === 0) {
                      startTraversal(traversalAlgo, startNodeId, false);
                    } else if (stepIndex < steps.length - 1) {
                      const nxt = stepIndex + 1;
                      setStepIndex(nxt);
                      setEdgeProgress(1);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                >
                  <SkipForward className="h-3.5 w-3.5" /> Next Hop
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setSteps([]);
                    setStepIndex(0);
                    setEdgeProgress(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>

              {/* Live Step & Frontier Readout */}
              {activeStep ? (
                <div className="space-y-2.5 rounded-xl bg-slate-900 p-3.5 font-mono text-xs text-slate-100">
                  <div className="flex items-center justify-between text-[11px] text-cyan-300">
                    <span>
                      HOP {stepIndex + 1} / {steps.length}
                    </span>
                    <span>
                      {activeStep.backtracking ? "BACKTRACKING" : activeStep.edgeId ? `EDGE ${activeStep.edgeId}` : "ORIGIN"}
                    </span>
                  </div>
                  <p className="font-sans text-xs leading-relaxed text-white">{activeStep.description}</p>
                  <div className="border-t border-white/10 pt-2">
                    <span className="text-amber-300">
                      {traversalAlgo === "BFS" ? "Queue (FIFO): " : "Stack (LIFO): "}
                    </span>
                    <span>[{(activeStep.queue || activeStep.stack || []).join(" → ") || "empty"}]</span>
                  </div>
                  <div>
                    <span className="text-emerald-300">Visited Path Order: </span>
                    <span>{activeStep.order.join(" → ") || "—"}</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
                  Click <strong className="text-slate-800">Run Moving BFS</strong> or{" "}
                  <strong className="text-slate-800">Run Moving DFS</strong> to watch the amber probe travel hop-by-hop across active pipelines in the 3D diagram above.
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-7">
              <h2 className="text-sm font-bold text-[#142D4E]">Algorithmic Role in Water Distribution</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3.5">
                  <div className="font-bold text-sky-950">Breadth-First Search (BFS) — O(V + E)</div>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    Explores water zones layer-by-layer using a FIFO queue. Identifies all reachable consumers from reservoirs and finds minimum-hop bypass paths when a main pipeline fails.
                  </p>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
                  <div className="font-bold text-indigo-950">Depth-First Search (DFS) — O(V + E)</div>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    Follows branch chains deeply using a call/LIFO stack and backtracks when reaching dead ends or closed valves—ideal for tracing branch connectivity and loop checks.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="mb-1.5 font-bold text-slate-700">Step Timeline</div>
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                  {steps.map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setIsPlaying(false);
                        setStepIndex(idx);
                        setEdgeProgress(1);
                      }}
                      className={`rounded-md px-2 py-1 font-mono text-[11px] ${
                        idx === stepIndex
                          ? "bg-amber-500 font-bold text-slate-950"
                          : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      #{idx + 1} {s.toId}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 3: PIPELINE FAILURE & EMERALD HEALING WORKFLOW
           ==================================================================== */}
        {activeTab === "healing" && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#142D4E]">Fault Injection &amp; Recovery Control</h2>
                <button
                  onClick={handleRepairAllPipelines}
                  className="rounded-lg border border-emerald-600 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  Repair All Pipes
                </button>
              </div>

              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {sim.pipelines.map((p) => {
                  const damaged = p.status !== "Active";
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                        damaged
                          ? "border-red-200 bg-red-50/70"
                          : p.isHealing
                          ? "border-emerald-200 bg-emerald-50/60"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {p.id}: {p.from} → {p.to}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Flow {p.flow}/{p.capacity} · {p.length} km
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {damaged && (
                          <button
                            onClick={() => handlePipelineStatusChange(p.id, "Active")}
                            className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            Repair
                          </button>
                        )}
                        <select
                          value={p.status}
                          onChange={(e) => handlePipelineStatusChange(p.id, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold"
                        >
                          {PIPELINE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#142D4E]">
                    Emerald Green Healing Paths &amp; Recovery Structure
                  </h2>
                  <p className="text-xs text-slate-500">
                    Active alternative/reroute pipelines are highlighted in emerald green on the 3D diagram.
                  </p>
                </div>
                <button
                  onClick={handleRunHealing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Execute Auto-Heal &amp; Sync Tickets
                </button>
              </div>

              {lastHealSummary && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950">
                  <span>
                    Last Heal Run ({lastHealSummary.ranAt}): <strong>{lastHealSummary.outcome}</strong> · Supplied{" "}
                    <strong>
                      {lastHealSummary.totalSupplied}/{lastHealSummary.totalDemand}
                    </strong>{" "}
                    (Shortage: <strong>{lastHealSummary.totalShortage}</strong>)
                  </span>
                  <span className="font-mono text-[11px]">
                    Green Pipes: {sim.healingPipeIds.join(", ") || "None"}
                  </span>
                </div>
              )}

              {sim.healingPlan.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-emerald-900">
                  All consumer zones are receiving full supply with zero damaged pipelines. Try marking{" "}
                  <strong>P6</strong> or <strong>P3</strong> as <strong>Blocked</strong> to see red damage isolation, emerald green healing routes, and automatic complaint tickets.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {sim.healingPlan.map((item) => (
                    <div
                      key={item.consumerId}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-slate-900">
                          {item.consumerName}{" "}
                          <span className="font-normal text-slate-500">({item.priority} Priority)</span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.outcome === "FULL RECOVERY"
                              ? "bg-emerald-100 text-emerald-800"
                              : item.outcome === "PARTIAL RECOVERY"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {item.outcome}
                        </span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-1 gap-1 text-slate-700 sm:grid-cols-2">
                        <div>
                          <strong>Supply:</strong> {item.delivered} / {item.demand} (Shortage: {item.shortage})
                        </div>
                        <div>
                          <strong>Healing Pipes:</strong>{" "}
                          <span className="font-mono font-semibold text-emerald-700">
                            {item.pipelineSequence.join(" → ") || "None available"}
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-600">
                        <strong>Step-by-Step Route:</strong>{" "}
                        {item.nodeSequence.length > 0
                          ? item.nodeSequence.join(" → ")
                          : "No Alternative Route Available"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 4: EMERGENCY COMPLAINT TICKETS WORKFLOW
           ==================================================================== */}
        {activeTab === "complaints" && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <form
              onSubmit={handleCreateManualComplaint}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4"
            >
              <h2 className="text-sm font-bold text-[#142D4E]">Log Emergency Complaint Ticket</h2>
              <p className="text-xs text-slate-500">
                Tickets are also generated automatically whenever Auto-Heal detects water shortage after pipeline faults or stress scenarios.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-600">Pipeline / Sector</label>
                <select
                  value={newComplaintPipe}
                  onChange={(e) => setNewComplaintPipe(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                >
                  {sim.pipelines.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} ({p.from} → {p.to}) — {p.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">Field Observation / Note</label>
                <textarea
                  rows={3}
                  value={newComplaintNote}
                  onChange={(e) => setNewComplaintNote(e.target.value)}
                  placeholder="Describe leak, pressure drop, or affected neighborhood..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#142D4E] py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Create Complaint Ticket
              </button>
            </form>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#142D4E]">
                  Incident &amp; Complaint Queue ({filteredComplaints.length})
                </h2>
                <div className="flex flex-wrap items-center gap-1">
                  <Filter className="mr-1 h-3.5 w-3.5 text-slate-400" />
                  {["All", ...COMPLAINT_STATUSES].map((st) => (
                    <button
                      key={st}
                      onClick={() => setComplaintFilter(st)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        complaintFilter === st
                          ? "bg-cyan-600 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredComplaints.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No complaint tickets match filter &ldquo;{complaintFilter}&rdquo;.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredComplaints.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#142D4E]">{c.id}</span>
                          <span className="font-bold text-slate-800">{c.failedPipeline}</span>
                          <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            {c.faultType}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.severity === "Critical"
                                ? "bg-red-100 text-red-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {c.severity}
                          </span>
                          <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                        </div>
                      </div>

                      <div className="mt-1.5 text-slate-700">
                        <strong>Estimated Shortage:</strong>{" "}
                        <span className="font-mono font-bold text-red-700">{c.estimatedShortage} units</span> ·{" "}
                        <strong>Affected Zones:</strong> {c.affectedZones.join(", ") || "None"}
                      </div>
                      <p className="mt-1 text-slate-600">{c.notes}</p>

                      {/* Status Workflow Buttons */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[11px] font-semibold text-slate-500">Workflow:</span>
                        {COMPLAINT_STATUSES.map((st) => (
                          <button
                            key={st}
                            onClick={() =>
                              setComplaints((prev) =>
                                prev.map((item) => (item.id === c.id ? { ...item, status: st } : item))
                              )
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                              c.status === st
                                ? "bg-[#142D4E] text-white"
                                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 5: LIVE NETWORK BUILDER (ADD / EDIT / REMOVE NODES & PIPELINES)
           ==================================================================== */}
        {activeTab === "builder" && (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Add Location Form */}
            <form
              onSubmit={handleAddNode}
              className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4"
            >
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#142D4E]">
                <Plus className="h-4 w-4 text-cyan-600" /> Add Network Location
              </h2>
              <input
                value={newNodeName}
                onChange={(e) => setNewNodeName(e.target.value)}
                placeholder="e.g., Indiranagar Zone"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select
                value={newNodeType}
                onChange={(e) => setNewNodeType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              >
                {Object.entries(NODE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
              <select
                value={newNodePriority}
                onChange={(e) => setNewNodePriority(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              >
                {Object.keys(PRIORITY_WEIGHT).map((p) => (
                  <option key={p} value={p}>
                    Priority: {p}
                  </option>
                ))}
              </select>
              {NODE_META[newNodeType]?.isConsumer && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">Water Demand (units)</label>
                  <input
                    type="number"
                    min="0"
                    value={newNodeDemand}
                    onChange={(e) => setNewNodeDemand(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              )}
              {NODE_META[newNodeType]?.isStorage && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">Storage Volume (units)</label>
                  <input
                    type="number"
                    min="0"
                    value={newNodeStorage}
                    onChange={(e) => setNewNodeStorage(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              )}
              <button
                type="submit"
                className="w-full rounded-xl bg-[#142D4E] py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Add Location to 3D Graph
              </button>
            </form>

            {/* Add Pipeline Form */}
            <form
              onSubmit={handleAddPipeline}
              className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4"
            >
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#142D4E]">
                <ArrowUpRight className="h-4 w-4 text-cyan-600" /> Connect Pipeline Edge
              </h2>
              <select
                value={edgeFrom}
                onChange={(e) => setEdgeFrom(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              >
                {effectiveNetwork.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    From: {n.id} — {n.name}
                  </option>
                ))}
              </select>
              <select
                value={edgeTo}
                onChange={(e) => setEdgeTo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              >
                {effectiveNetwork.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    To: {n.id} — {n.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">Length (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    value={edgeLength}
                    onChange={(e) => setEdgeLength(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600">Max Capacity</label>
                  <input
                    type="number"
                    min="10"
                    value={edgeCapacity}
                    onChange={(e) => setEdgeCapacity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-cyan-600 py-2 text-xs font-bold text-white hover:bg-cyan-700"
              >
                Add Pipeline Connection
              </button>
            </form>

            {/* Manage Existing Nodes & Pipelines */}
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4">
              <h2 className="text-sm font-bold text-[#142D4E]">Manage Locations &amp; Edges</h2>
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {effectiveNetwork.nodes.map((n) => (
                  <div key={n.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <span className="truncate font-medium">
                      {n.id} · {n.name}
                    </span>
                    <button
                      onClick={() => handleDeleteNode(n.id)}
                      className="rounded p-1 text-red-600 hover:bg-red-100"
                      title="Delete location"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="max-h-36 space-y-1.5 overflow-y-auto border-t border-slate-100 pt-2 pr-1 text-xs">
                {effectiveNetwork.pipelines.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                    <span className="font-mono">
                      {p.id}: {p.from} → {p.to} ({p.capacity})
                    </span>
                    <button
                      onClick={() => handleDeletePipeline(p.id)}
                      className="rounded p-1 text-red-600 hover:bg-red-100"
                      title="Delete pipeline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}