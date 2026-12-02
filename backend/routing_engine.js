/**
 * RescuAI Autonomous Rescue Routing Engine
 * =========================================
 * Implements road network graph construction, dynamic blocked road detection
 * based on disaster damage points, and Dijkstra's algorithm for optimal route calculation.
 */

// Road Graph Nodes (Coordinates centered in emergency response zone)
const ROAD_NODES = {
  'base_station': { id: 'base_station', name: 'Rescue Command HQ (Base)', lat: 28.6100, lng: 77.2050, type: 'base' },
  'node_a': { id: 'node_a', name: 'West Sector Junction', lat: 28.6125, lng: 77.2090, type: 'junction' },
  'node_b': { id: 'node_b', name: 'North River Bridge', lat: 28.6165, lng: 77.2105, type: 'junction' },
  'node_c': { id: 'node_c', name: 'Southern Relief Ring Road', lat: 28.6085, lng: 77.2140, type: 'junction' },
  'node_d': { id: 'node_d', name: 'East Sector Junction', lat: 28.6140, lng: 77.2170, type: 'junction' },
  'node_e': { id: 'node_e', name: 'North Highway Bypass', lat: 28.6185, lng: 77.2185, type: 'junction' },
  'node_f': { id: 'node_f', name: 'Victim Approach Road', lat: 28.6190, lng: 77.2220, type: 'junction' },
  'victim_site': { id: 'victim_site', name: 'Victim Emergency Location', lat: 28.6210, lng: 77.2250, type: 'victim' }
};

// Road Graph Edges (Connections between nodes with physical distance in kilometers)
const ROAD_EDGES = [
  { id: 'edge_hq_a', from: 'base_station', to: 'node_a', name: 'HQ Main Boulevard', distance: 0.45 },
  { id: 'edge_a_b', from: 'node_a', to: 'node_b', name: 'Bridge Expressway (Flood Zone)', distance: 0.50 },
  { id: 'edge_hq_c', from: 'base_station', to: 'node_c', name: 'Southern Relief Ring Road', distance: 0.85 },
  { id: 'edge_c_d', from: 'node_c', to: 'node_d', name: 'East Connector Street', distance: 0.65 },
  { id: 'edge_a_d', from: 'node_a', to: 'node_d', name: 'Central Direct Avenue', distance: 0.75 },
  { id: 'edge_b_e', from: 'node_b', to: 'node_e', name: 'North Perimeter Corridor', distance: 0.70 },
  { id: 'edge_d_e', from: 'node_d', to: 'node_e', name: 'Bypass Link Avenue', distance: 0.55 },
  { id: 'edge_e_f', from: 'node_e', to: 'node_f', name: 'Victim Perimeter Access', distance: 0.40 },
  { id: 'edge_f_victim', from: 'node_f', to: 'victim_site', name: 'Target Site Entry Drive', distance: 0.35 },
  { id: 'edge_d_victim', from: 'node_d', to: 'victim_site', name: 'Direct East Highway Drive', distance: 0.90 }
];

function distanceBetweenPoints(lat1, lng1, lat2, lng2) {
  const R = 6371;

  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );

  return R * c;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  return distanceBetweenPoints(lat1, lon1, lat2, lon2);
}

/**
 * Distance in km from point (pLat, pLng) to line segment (lat1, lng1)-(lat2, lng2)
 */
function distToSegmentKm(pLat, pLng, lat1, lng1, lat2, lng2) {
  const l2 = (lat2 - lat1) * (lat2 - lat1) + (lng2 - lng1) * (lng2 - lng1);
  if (l2 === 0) return haversineKm(pLat, pLng, lat1, lng1);
  let t = ((pLat - lat1) * (lat2 - lat1) + (pLng - lng1) * (lng2 - lng1)) / l2;
  t = Math.max(0, Math.min(1, t));
  const projLat = lat1 + t * (lat2 - lat1);
  const projLng = lng1 + t * (lng2 - lng1);
  return haversineKm(pLat, pLng, projLat, projLng);
}

function isEdgeBlocked(edge, damagePoints = [], nodes = ROAD_NODES) {
  const from = nodes[edge.from];
  const to = nodes[edge.to];

  if (!from || !to) {
    return false;
  }

  for (const damage of damagePoints) {

    // Only HIGH severity damage blocks roads
    if (damage.severity !== "high") {
      continue;
    }

    const segmentDistance = distToSegmentKm(
      damage.lat,
      damage.lng,
      from.lat,
      from.lng,
      to.lat,
      to.lng
    );

    /*
     * Disaster blocking radius.
     *
     * If a HIGH damage point is within
     * 0.30 km of a road, mark that road blocked.
     */
    if (segmentDistance <= 0.30) {
      console.log(
        `🚫 BLOCKED ROAD: ${edge.name} | ` +
        `Damage distance: ${segmentDistance.toFixed(3)} km`
      );

      return true;
    }
  }

  return false;
}

/**
 * Determines which road graph edges are blocked due to proximity to high-severity damage locations.
 */
function identifyBlockedEdges(damagePoints = null) {
  const blockedEdgeIds = new Set();
  const defaultDamagePoints = [
    { lat: 28.6133, lng: 77.2130, severity: 'high' } // Default disaster hazard zone blocking node_a -> node_d
  ];
  const activeDamagePoints = (damagePoints !== null && damagePoints !== undefined) ? damagePoints : defaultDamagePoints;

  ROAD_EDGES.forEach(edge => {
    if (isEdgeBlocked(edge, activeDamagePoints, ROAD_NODES)) {
      blockedEdgeIds.add(edge.id);
    }
  });

  return Array.from(blockedEdgeIds);
}

function findShortestPath(start, target, nodes = ROAD_NODES, edges = ROAD_EDGES) {
  const distances = {};
  const previous = {};
  const visited = new Set();

  for (const nodeKey in nodes) {
    distances[nodeKey] = Infinity;
    previous[nodeKey] = null;
  }

  distances[start] = 0;

  while (visited.size < Object.keys(nodes).length) {
    let smallestDistance = Infinity;
    let current = null;

    for (const node in distances) {
      if (
        !visited.has(node) &&
        distances[node] < smallestDistance
      ) {
        smallestDistance = distances[node];
        current = node;
      }
    }

    if (current === null) {
      break;
    }

    if (current === target) {
      break;
    }

    visited.add(current);

    const connectedEdges = edges.filter(
      edge =>
        edge.from === current ||
        edge.to === current
    );

    for (const edge of connectedEdges) {
      const neighbor =
        edge.from === current
          ? edge.to
          : edge.from;

      if (visited.has(neighbor)) {
        continue;
      }

      const newDistance =
        distances[current] + edge.distance;

      if (newDistance < distances[neighbor]) {
        distances[neighbor] = newDistance;

        previous[neighbor] = {
          node: current,
          edge: edge
        };
      }
    }
  }

  if (distances[target] === Infinity) {
    return null;
  }

  const path = [];
  let current = target;

  while (current !== null) {
    path.unshift(current);

    if (current === start) {
      break;
    }

    current = previous[current]?.node;

    if (!current) {
      return null;
    }
  }

  return {
    path,
    distance: distances[target]
  };
}

/**
 * Dijkstra's shortest path algorithm operating on the unblocked road graph
 */
function computeShortestPath(startNodeId = 'base_station', targetNodeId = 'victim_site', damagePoints = []) {
  const blockedEdgeIds = new Set(identifyBlockedEdges(damagePoints));

  // Build adjacency list excluding blocked edges
  const adj = {};
  Object.keys(ROAD_NODES).forEach(nodeId => {
    adj[nodeId] = [];
  });

  ROAD_EDGES.forEach(edge => {
    if (!blockedEdgeIds.has(edge.id)) {
      adj[edge.from].push({ node: edge.to, distance: edge.distance, edgeId: edge.id, edgeName: edge.name });
      adj[edge.to].push({ node: edge.from, distance: edge.distance, edgeId: edge.id, edgeName: edge.name });
    }
  });

  // Priority queue & shortest path tracking
  const distances = {};
  const previous = {};
  const previousEdge = {};
  const unvisited = new Set(Object.keys(ROAD_NODES));

  Object.keys(ROAD_NODES).forEach(nodeId => {
    distances[nodeId] = Infinity;
    previous[nodeId] = null;
    previousEdge[nodeId] = null;
  });

  distances[startNodeId] = 0;

  while (unvisited.size > 0) {
    // Find unvisited node with minimum distance
    let currentNode = null;
    let minDistance = Infinity;
    unvisited.forEach(nodeId => {
      if (distances[nodeId] < minDistance) {
        minDistance = distances[nodeId];
        currentNode = nodeId;
      }
    });

    if (currentNode === null || distances[currentNode] === Infinity) {
      break; // Remaining nodes are unreachable
    }

    if (currentNode === targetNodeId) {
      break; // Reached target
    }

    unvisited.delete(currentNode);

    adj[currentNode].forEach(neighbor => {
      if (unvisited.has(neighbor.node)) {
        const newDist = distances[currentNode] + neighbor.distance;
        if (newDist < distances[neighbor.node]) {
          distances[neighbor.node] = newDist;
          previous[neighbor.node] = currentNode;
          previousEdge[neighbor.node] = neighbor;
        }
      }
    });
  }

  // Reconstruct path
  const edgeDetails = ROAD_EDGES.map(e => ({
    ...e,
    from_coords: [ROAD_NODES[e.from].lat, ROAD_NODES[e.from].lng],
    to_coords: [ROAD_NODES[e.to].lat, ROAD_NODES[e.to].lng],
    is_blocked: blockedEdgeIds.has(e.id)
  }));

  if (distances[targetNodeId] === Infinity) {
    return {
      status: 'no_path_found',
      message: 'No clear route available. All pathways are blocked by severe disaster damage.',
      blocked_edges: Array.from(blockedEdgeIds),
      road_nodes: ROAD_NODES,
      road_edges_full: edgeDetails
    };
  }

  const pathNodes = [];
  const pathCoordinates = [];
  const turnByTurn = [];
  let curr = targetNodeId;

  while (curr !== null) {
    pathNodes.unshift(curr);
    const nodeObj = ROAD_NODES[curr];
    pathCoordinates.unshift([nodeObj.lat, nodeObj.lng]);

    if (previousEdge[curr]) {
      turnByTurn.unshift({
        from: ROAD_NODES[previous[curr]].name,
        to: nodeObj.name,
        road_name: previousEdge[curr].edgeName,
        distance_km: previousEdge[curr].distance
      });
    }

    curr = previous[curr];
  }

  const totalDistanceKm = parseFloat(distances[targetNodeId].toFixed(2));
  // Estimate travel time: Average speed 40 km/h in disaster zone (1.5 min per km + 1 min per junction)
  const estimatedTimeMins = Math.ceil((totalDistanceKm / 40) * 60 + pathNodes.length * 1.2);

  return {
    status: 'success',
    start_node: ROAD_NODES[startNodeId],
    target_node: ROAD_NODES[targetNodeId],
    total_distance_km: totalDistanceKm,
    estimated_time_mins: estimatedTimeMins,
    path_nodes: pathNodes,
    path_coordinates: pathCoordinates,
    turn_by_turn: turnByTurn,
    blocked_edges_avoided_count: blockedEdgeIds.size,
    blocked_edge_ids: Array.from(blockedEdgeIds),
    road_nodes: ROAD_NODES,
    road_edges_full: edgeDetails
  };
}

/**
 * Computes optimal rescue route, accepting either positional parameters or an options object.
 */
function computeRescueRoute(start_node = 'base_station', target_node = 'victim_site', damage_points = []) {
  if (typeof start_node === 'object' && start_node !== null && !Array.isArray(start_node)) {
    const opts = start_node;
    start_node = opts.start_node || opts.startNode || 'base_station';
    target_node = opts.target_node || opts.targetNode || 'victim_site';
    damage_points = opts.damage_points || opts.damagePoints || [];
  }

  return computeShortestPath(start_node, target_node, damage_points);
}

module.exports = {
  ROAD_NODES,
  ROAD_EDGES,
  distanceBetweenPoints,
  isEdgeBlocked,
  identifyBlockedEdges,
  findShortestPath,
  computeShortestPath,
  computeRescueRoute
};

