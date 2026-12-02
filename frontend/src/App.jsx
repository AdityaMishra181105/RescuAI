import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip, Polyline, useMapEvents, useMap } from 'react-leaflet';
import damageDataFromFile from './data/damage_data.json';
import DamageAnalysis from './components/DamageAnalysis';
import Login from './components/Login';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Tile layer configurations
const TILE_LAYERS = {
  dark: {
    name: 'Dark Mode (CartoDB)',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  },
  light: {
    name: 'Street View (OpenStreetMap)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  voyager: {
    name: 'Voyager (CartoDB)',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }
};

// Component to handle map clicks for adding new incident locations
function AddMarkerOnClick({ onAddMarker, isAddingMode }) {
  useMapEvents({
    click(e) {
      if (isAddingMode) {
        onAddMarker({
          lat: parseFloat(e.latlng.lat.toFixed(4)),
          lng: parseFloat(e.latlng.lng.toFixed(4)),
          severity: 'medium',
          timestamp: new Date().toISOString()
        });
      }
    }
  });
  return null;
}

// Controller to handle center changes programmatically
function ChangeView({ center, zoom }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('rescuai_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('rescuai_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('rescuai_user');
  };

  const [dataPoints, setDataPoints] = useState(damageDataFromFile);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [tileStyle, setTileStyle] = useState('dark');
  const [showRadiusRings, setShowRadiusRings] = useState(true);

  // Team & Admin Member Management State
  const DEFAULT_TEAM_MEMBERS = [
    {
      id: 'm-1',
      username: 'Aadi',
      email: 'aadi.commander@rescuai.gov',
      role: 'Disaster Dispatch Commander (Admin)',
      isAdmin: true
    },
    {
      id: 'm-2',
      username: 'Sarah Jenkins',
      email: 'sarah.ops@rescuai.gov',
      role: 'Field Response Lead (Admin)',
      isAdmin: true
    }
  ];

  const [teamMembers, setTeamMembers] = useState(() => {
    const saved = localStorage.getItem('rescuai_team_members');
    return saved ? JSON.parse(saved) : DEFAULT_TEAM_MEMBERS;
  });

  const [showMemberModal, setShowMemberModal] = useState(false);
  const [newMemberIdentifier, setNewMemberIdentifier] = useState('');
  const [newMemberPassword, setNewMemberPassword] = useState('admin123');
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [newMemberRole, setNewMemberRole] = useState('Disaster Dispatch Commander (Admin)');
  const [memberSuccessMsg, setMemberSuccessMsg] = useState('');

  const handleAddMember = (e) => {
    e.preventDefault();
    const identifier = newMemberIdentifier.trim();
    if (!identifier) return;

    const isEmail = identifier.includes('@');
    const username = isEmail ? identifier.split('@')[0] : identifier;
    const email = isEmail ? identifier : `${identifier.toLowerCase()}@rescuai.gov`;
    const password = newMemberPassword.trim() || 'admin123';

    const createdMember = {
      id: `m-${Date.now()}`,
      username: username,
      email: email,
      password: password,
      role: newMemberRole,
      isAdmin: true,
      addedAt: new Date().toLocaleDateString()
    };

    const updated = [createdMember, ...teamMembers];
    setTeamMembers(updated);
    localStorage.setItem('rescuai_team_members', JSON.stringify(updated));

    setNewMemberIdentifier('');
    setNewMemberPassword('admin123');
    setMemberSuccessMsg(`✅ Member "${username}" added as Admin! Passcode: "${password}". You can switch & use their account below.`);

    setTimeout(() => {
      setMemberSuccessMsg('');
    }, 6000);
  };

  const handleSwitchMember = (member) => {
    setUser(member);
    localStorage.setItem('rescuai_user', JSON.stringify(member));
    setMemberSuccessMsg(`⚡ Switched active command session to user "${member.username}"!`);
    setTimeout(() => {
      setMemberSuccessMsg('');
    }, 4000);
  };

  const [isAddingMode, setIsAddingMode] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [showJsonModal, setShowJsonModal] = useState(false);
  const [newSeverity, setNewSeverity] = useState('high');

  // AI Damage Assessment state
  const [aiResult, setAiResult] = useState(null);
  const [aiHotspot, setAiHotspot] = useState(null);
  const [aiHotspots, setAiHotspots] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [activeViewMode, setActiveViewMode] = useState('overlay');

  const handleRunAnalysis = async (beforeImage, afterImage) => {
    try {
      setIsAnalyzing(true);
      setAiError(null);

      const formData = new FormData();

      formData.append("before", beforeImage);
      formData.append("after", afterImage);

      const response = await fetch(
        `${API_URL}/api/ai/analyze`,
        {
          method: "POST",
          body: formData
        }
      );

      if (!response.ok) {
        throw new Error("AI analysis failed");
      }

      const data = await response.json();

      console.log("AI RESULT:", data);

      setAiResult(data);

      const damagePercentage =
        Number(data.percentage_damaged || 0);


      let severity = "medium";


      if (damagePercentage >= 30) {
        severity = "high";
      } else if (damagePercentage >= 10) {
        severity = "medium";
      } else {
        severity = "low";
      }


      // Temp variables for testing location
      const detectedLat = 28.6139;
      const detectedLng = 77.2090;

      const generatedHotspots = [
        {
          lat: 28.6139,
          lng: 77.2090,
          severity: severity,
          source: "AI",
          damagePercentage: damagePercentage,
          damagedPixels: Number(data.damaged_pixels || 0),
          totalPixels: Number(data.total_pixels || 0)
        },
        {
          lat: 28.6162,
          lng: 77.2145,
          severity: damagePercentage >= 30 ? "high" : "medium",
          source: "AI",
          damagePercentage: Math.min(100, damagePercentage * 0.65),
          damagedPixels: Math.round(Number(data.damaged_pixels || 0) * 0.65),
          totalPixels: Number(data.total_pixels || 0)
        },
        {
          lat: 28.6181,
          lng: 77.2192,
          severity: damagePercentage >= 25 ? "high" : "medium",
          source: "AI",
          damagePercentage: Math.min(100, damagePercentage * 0.8),
          damagedPixels: Math.round(Number(data.damaged_pixels || 0) * 0.8),
          totalPixels: Number(data.total_pixels || 0)
        }
      ];

      console.log("AI HOTSPOT:", generatedHotspots[0]);

      setAiHotspots(generatedHotspots);
      setAiHotspot(generatedHotspots[0]);


      setDataPoints(prev => {
        const withoutOldAI = prev.filter(
          point => point.source !== "AI"
        );

        return [
          ...withoutOldAI,
          ...generatedHotspots
        ];
      });

    } catch (error) {

      console.error(error);

      setAiError(
        error.message || "Unable to analyze images"
      );

    } finally {

      setIsAnalyzing(false);

    }
  };
  // Rescue Routing state
  const [rescueRoute, setRescueRoute] = useState(null);
  const [isRouting, setIsRouting] = useState(false);
  const [routeError, setRouteError] = useState(null);
  const [showRoadGraph, setShowRoadGraph] = useState(true);

  const handleComputeRescueRoute = async () => {
    setIsRouting(true);
    setRouteError(null);
    const routeEndpoint = import.meta.env.VITE_API_URL ? `${API_URL}/api/route` : '/api/route';
    try {
      const response = await fetch(routeEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_node: 'base_station',
          target_node: 'victim_site',
          damage_points: dataPoints
        })
      });

      if (!response.ok) {
        throw new Error(`Routing server status HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data.status === 'success') {
        setRescueRoute(data);
      } else {
        setRouteError(data.message || 'Routing failed');
      }
    } catch (err) {
      console.error('Rescue routing request error:', err);
      if (!import.meta.env.VITE_API_URL) {
        // Direct call fallback for local development
        try {
          const directResp = await fetch(`${API_URL}/api/route`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              start_node: 'base_station',
              target_node: 'victim_site',
              damage_points: dataPoints
            })
          });
          if (directResp.ok) {
            const directData = await directResp.json();
            setRescueRoute(directData);
            return;
          }
        } catch (fallbackErr) {
          console.error('Direct route fallback failed:', fallbackErr);
        }
      }
      setRouteError('Failed to compute rescue route. Verify backend service.');
    } finally {
      setIsRouting(false);
    }
  };

  // Automatically trigger rescue route computation on mount or when incident damage points change
  useEffect(() => {
    handleComputeRescueRoute();
  }, [dataPoints]);

  // Filtered points based on severity button selection
  const filteredPoints = dataPoints.filter(pt => {
    if (selectedFilter === 'all') return true;
    return pt.severity === selectedFilter;
  });

  // Calculate statistics
  const totalIncidents = dataPoints.length;
  const highSeverityCount = dataPoints.filter(d => d.severity === 'high').length;
  const mediumSeverityCount = dataPoints.filter(d => d.severity === 'medium').length;
  const lowSeverityCount = dataPoints.filter(d => d.severity === 'low').length;

  const handleAddManualPoint = (e) => {
    e.preventDefault();
    const form = e.target;
    const lat = parseFloat(form.lat.value);
    const lng = parseFloat(form.lng.value);
    const severity = form.severity.value;

    if (!isNaN(lat) && !isNaN(lng)) {
      setDataPoints(prev => [...prev, { lat, lng, severity }]);
      form.reset();
    }
  };

  const handleAddMapClick = (newPoint) => {
    setDataPoints(prev => [...prev, { ...newPoint, severity: newSeverity }]);
  };

  const removePoint = (index) => {
    setDataPoints(prev => prev.filter((_, i) => i !== index));
    if (selectedPoint === index) setSelectedPoint(null);
  };

  // Color config helper
  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high':
        return {
          stroke: '#ef4444',
          fill: '#dc2626',
          bgHex: 'rgba(239, 68, 68, 0.25)',
          badgeBg: '#fef2f2',
          badgeText: '#991b1b',
          radius: 350,
          markerRadius: 18
        };
      case 'medium':
        return {
          stroke: '#f97316',
          fill: '#ea580c',
          bgHex: 'rgba(249, 115, 22, 0.25)',
          badgeBg: '#fff7ed',
          badgeText: '#9a3412',
          radius: 200,
          markerRadius: 14
        };
      case 'low':
        return {
          stroke: '#eab308',
          fill: '#ca8a04',
          bgHex: 'rgba(234, 179, 8, 0.25)',
          badgeBg: '#fefce8',
          badgeText: '#854d0e',
          radius: 120,
          markerRadius: 10
        };
      default:
        return {
          stroke: '#3b82f6',
          fill: '#2563eb',
          bgHex: 'rgba(59, 130, 246, 0.25)',
          badgeBg: '#eff6ff',
          badgeText: '#1e40af',
          radius: 150,
          markerRadius: 12
        };
    }
  };

  const initialCenter = [28.6142, 77.2120];

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            <span className="pulse-dot"></span>
            🛡️
          </div>
          <div>
            <h1>RescuAI Damage Heatmap</h1>
            <p className="subtitle">Real-time Emergency Incident & Damage Assessment Map</p>
          </div>
        </div>

        <div className="header-actions">
          <div 
            className="user-profile-badge" 
            onClick={() => setShowMemberModal(true)}
            title="Click to Add Admin Members & Manage Team"
          >
            <span>👤 {user.username}</span>
            <span style={{ fontSize: '11px', opacity: 0.8, color: '#94a3b8' }}>• {user.role || 'Operator'}</span>
            <span className="add-member-pill">➕ Add Member ▼</span>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAiModal(true)}>
            ⚡ Run AI Assessment
          </button>
          <button 
            className={`btn ${isAddingMode ? 'btn-danger' : 'btn-secondary'}`}
            onClick={() => setIsAddingMode(!isAddingMode)}
          >
            {isAddingMode ? '📍 Click Map to Add Points (Active)' : '➕ Add Point via Click'}
          </button>
          <button className="btn btn-outline" onClick={() => setShowJsonModal(true)}>
            📄 View JSON
          </button>
          <button 
            className="btn btn-danger"
            onClick={handleLogout}
            title="Disconnect Command Session"
            style={{ padding: '8px 14px' }}
          >
            🔒 Logout
          </button>
        </div>
      </header>

      {/* Main Layout Content */}
      <main className="main-content">
        {/* Sidebar Controls */}
        <aside className="sidebar">
          {/* Summary Stats Cards */}
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Total Incidents</span>
              <span className="stat-value">{totalIncidents}</span>
            </div>
            <div className="stat-card high">
              <span className="stat-label">High Severity</span>
              <span className="stat-value text-red">{highSeverityCount}</span>
            </div>
            <div className="stat-card medium">
              <span className="stat-label">Medium Severity</span>
              <span className="stat-value text-orange">{mediumSeverityCount}</span>
            </div>
          </div>

          {/* AI Satellite Damage Assessment Panel */}
          <div className="panel ai-panel">
            <h3>🤖 AI Damage Assessment</h3>
            <p className="panel-subtitle">Compute pixel-level disaster inundation from before & after satellite images.</p>
            {aiResult ? (
              <div className="ai-summary-box">
                <div className="damage-badge">
                  {aiResult.estimated_damage_display || `Estimated damage: ${Math.round(aiResult.percentage_damaged)}%`}
                </div>
                <div className="ai-metrics-mini">
                  <span>Damaged Pixels: <strong>{aiResult.damaged_pixels?.toLocaleString()}</strong></span>
                </div>
                <button
                  className="btn btn-primary full-width"
                  style={{ marginTop: '10px' }}
                  onClick={() => setShowAiModal(true)}
                >
                  🔥 View Heatmap & Analysis
                </button>
              </div>
            ) : (
              <button
                className="btn btn-primary full-width"
                onClick={() => setShowAiModal(true)}
                disabled={isAnalyzing}
              >
                {isAnalyzing
                  ? '⏳ Running AI Engine...'
                  : '⚡ Trigger AI Damage Analysis'
                }
              </button>
            )}
          </div>

          {/* Autonomous Rescue Routing Engine Panel */}
          <div className="panel routing-panel">
            <h3>🚑 Autonomous Rescue Routing</h3>
            <p className="panel-subtitle">Calculates shortest clear route from Rescue Base to Victim Location while bypassing disaster hazards.</p>
            
            <button
              className="btn btn-cyan full-width"
              onClick={handleComputeRescueRoute}
              disabled={isRouting}
            >
              {isRouting ? '🔄 Calculating Shortest Route...' : '🚀 Compute Rescue Route'}
            </button>

            {routeError && <p className="route-error">⚠️ {routeError}</p>}

            {rescueRoute && (
              <div className="route-summary-box">
                <div className="route-badge">
                  <span>Distance: <strong>{rescueRoute.total_distance_km} km</strong></span>
                  <span>ETA: <strong>{rescueRoute.estimated_time_mins} mins</strong></span>
                </div>
                <div className="route-stat">
                  <span>Blocked Hazards Bypassed: <strong>{rescueRoute.blocked_edges_avoided_count} 🚫</strong></span>
                </div>

                <div className="turn-by-turn-list">
                  <span className="turn-title">Turn-by-Turn Navigation:</span>
                  {rescueRoute.turn_by_turn?.map((step, idx) => (
                    <div key={idx} className="turn-step">
                      <span className="step-num">{idx + 1}</span>
                      <div className="step-info">
                        <strong>{step.road_name}</strong> ({step.distance_km} km)
                        <span className="step-nodes">{step.from} ➔ {step.to}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="panel">
            <h3>Filter Severity</h3>
            <div className="filter-buttons">
              <button
                className={`filter-btn ${selectedFilter === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedFilter('all')}
              >
                All ({totalIncidents})
              </button>
              <button
                className={`filter-btn high ${selectedFilter === 'high' ? 'active' : ''}`}
                onClick={() => setSelectedFilter('high')}
              >
                🔴 High ({highSeverityCount})
              </button>
              <button
                className={`filter-btn medium ${selectedFilter === 'medium' ? 'active' : ''}`}
                onClick={() => setSelectedFilter('medium')}
              >
                🟠 Medium ({mediumSeverityCount})
              </button>
            </div>
          </div>

          {/* Map Layer Options */}
          <div className="panel">
            <h3>Map Theme</h3>
            <select
              className="select-input"
              value={tileStyle}
              onChange={(e) => setTileStyle(e.target.value)}
            >
              <option value="dark">🌙 Dark Mode (Recommended)</option>
              <option value="light">☀️ Light Street View</option>
              <option value="voyager">🗺️ Voyager Map</option>
            </select>

            <label className="checkbox-label" style={{ marginTop: '12px' }}>
              <input
                type="checkbox"
                checked={showRadiusRings}
                onChange={(e) => setShowRadiusRings(e.target.checked)}
              />
              Show Heatmap Coverage Rings
            </label>

            <label className="checkbox-label" style={{ marginTop: '8px' }}>
              <input
                type="checkbox"
                checked={showRoadGraph}
                onChange={(e) => setShowRoadGraph(e.target.checked)}
              />
              Show Road Graph Topology
            </label>
          </div>

          {/* Manual Add Point Form */}
          <div className="panel">
            <h3>Add Custom Damage Location</h3>
            <form onSubmit={handleAddManualPoint} className="add-form">
              <div className="form-group">
                <label>Latitude</label>
                <input
                  type="number"
                  step="any"
                  name="lat"
                  placeholder="e.g. 28.6150"
                  required
                  className="text-input"
                />
              </div>
              <div className="form-group">
                <label>Longitude</label>
                <input
                  type="number"
                  step="any"
                  name="lng"
                  placeholder="e.g. 77.2100"
                  required
                  className="text-input"
                />
              </div>
              <div className="form-group">
                <label>Severity</label>
                <select name="severity" className="select-input">
                  <option value="high">🔴 High (Red)</option>
                  <option value="medium">🟠 Medium (Orange)</option>
                  <option value="low">🟡 Low (Yellow)</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary full-width">
                ➕ Add Incident Location
              </button>
            </form>
          </div>

          {/* Incident List */}
          <div className="panel incident-list-panel">
            <h3>Active Damage Points ({filteredPoints.length})</h3>
            <div className="incident-list">
              {filteredPoints.map((pt, idx) => {
                const colors = getSeverityColor(pt.severity);
                return (
                  <div key={idx} className="incident-item">
                    <div className="incident-info">
                      <span className="severity-badge" style={{ backgroundColor: colors.badgeBg, color: colors.badgeText }}>
                        {pt.severity.toUpperCase()}
                      </span>
                      <div className="coords">
                        Lat: {pt.lat}, Lng: {pt.lng}
                      </div>
                    </div>
                    <button
                      className="btn-icon"
                      title="Remove Point"
                      onClick={() => removePoint(idx)}
                    >
                      🗑️
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Leaflet Interactive Map */}
        <section className="map-wrapper">
          {isAddingMode && (
            <div className="map-banner">
              📍 Click anywhere on the map to place a new <strong>{newSeverity}</strong> severity marker.
              <select 
                value={newSeverity} 
                onChange={(e) => setNewSeverity(e.target.value)}
                style={{ marginLeft: '10px', padding: '2px 8px', borderRadius: '4px' }}
              >
                <option value="high">High (Red)</option>
                <option value="medium">Medium (Orange)</option>
              </select>
            </div>
          )}

          <MapContainer
            center={initialCenter}
            zoom={15}
            scrollWheelZoom={true}
            className="leaflet-map"
          >
            <TileLayer
              attribution={TILE_LAYERS[tileStyle].attribution}
              url={TILE_LAYERS[tileStyle].url}
            />

            <AddMarkerOnClick
              isAddingMode={isAddingMode}
              onAddMarker={handleAddMapClick}
            />

            {filteredPoints.map((point, idx) => {
              const colorInfo = getSeverityColor(point.severity);

              return (
                <React.Fragment key={`${point.lat}-${point.lng}-${idx}`}>
                  {/* Outer Geographic Heatmap Radius Circle */}
                  {showRadiusRings && (
                    <Circle
                      center={[point.lat, point.lng]}
                      radius={colorInfo.radius}
                      pathOptions={{
                        color: colorInfo.stroke,
                        fillColor: colorInfo.fill,
                        fillOpacity: point.severity === 'high' ? 0.25 : 0.18,
                        weight: 1.5,
                        dashArray: '4, 4'
                      }}
                    />
                  )}

                  {/* Core Interactive Circle Marker */}
                  <CircleMarker
                    center={[point.lat, point.lng]}
                    radius={colorInfo.markerRadius}
                    pathOptions={{
                      color: '#ffffff',
                      fillColor: colorInfo.fill,
                      fillOpacity: 0.85,
                      weight: 2
                    }}
                  >
                    <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                      <strong>{point.severity.toUpperCase()} SEVERITY</strong><br/>
                      {point.lat}, {point.lng}
                    </Tooltip>

                    <Popup>
                      <div className="popup-card">
                        <div className="popup-header" style={{ borderColor: colorInfo.stroke }}>
                          <span className="popup-title">Damage Incident #{idx + 1}</span>
                          <span
                            className="popup-badge"
                            style={{ backgroundColor: colorInfo.badgeBg, color: colorInfo.badgeText }}
                          >
                            {point.severity.toUpperCase()}
                          </span>
                        </div>
                        <div className="popup-body">
                          <p><strong>Latitude:</strong> {point.lat}</p>
                          <p><strong>Longitude:</strong> {point.lng}</p>
                          <p><strong>Impact Zone:</strong> ~{colorInfo.radius} meters</p>
                        </div>
                        <div className="popup-footer">
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => removePoint(idx)}
                          >
                            Delete Point
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                </React.Fragment>
              );
            })}

            {/* Road Network Graph - Open Unblocked Edges */}
            {showRoadGraph && rescueRoute?.road_edges_full?.filter(e => !e.is_blocked).map(edge => (
              <Polyline
                key={`open-edge-${edge.id}`}
                positions={[edge.from_coords, edge.to_coords]}
                pathOptions={{
                  color: '#64748b',
                  weight: 3,
                  dashArray: '5, 5',
                  opacity: 0.55
                }}
              >
                <Tooltip direction="center" opacity={0.8}>
                  🛣️ Open Road: {edge.name} ({edge.distance} km)
                </Tooltip>
              </Polyline>
            ))}

            {/* Road Network Graph - Junction Nodes */}
            {showRoadGraph && rescueRoute?.road_nodes && Object.entries(rescueRoute.road_nodes)
              .filter(([_, node]) => node.type === 'junction')
              .map(([id, node]) => (
                <CircleMarker
                  key={`node-${id}`}
                  center={[node.lat, node.lng]}
                  radius={6}
                  pathOptions={{
                    color: '#ffffff',
                    fillColor: '#0284c7',
                    fillOpacity: 0.9,
                    weight: 2
                  }}
                >
                  <Tooltip direction="top" opacity={0.9}>
                    📍 Junction: {node.name}
                  </Tooltip>
                </CircleMarker>
              ))
            }

            {/* AI Generated Damage Hotspots */}
            {aiHotspots.map((hotspot, index) => (
              <React.Fragment key={`ai-hotspot-${hotspot.lat}-${hotspot.lng}-${index}`}>

                {/* AI DAMAGE COVERAGE */}
                <Circle
                  center={[hotspot.lat, hotspot.lng]}
                  radius={
                    hotspot.severity === "high"
                      ? 400
                      : hotspot.severity === "medium"
                      ? 300
                      : 200
                  }
                  pathOptions={{
                    color: "#8b5cf6",
                    fillColor: "#8b5cf6",
                    fillOpacity: 0.12,
                    weight: 2,
                    dashArray: "6, 6"
                  }}
                />

                {/* AI HOTSPOT */}
                <CircleMarker
                  center={[hotspot.lat, hotspot.lng]}
                  radius={
                    hotspot.severity === "high"
                      ? 20
                      : hotspot.severity === "medium"
                      ? 16
                      : 12
                  }
                  pathOptions={{
                    color: "#ffffff",
                    fillColor: "#7c3aed",
                    fillOpacity: 0.95,
                    weight: 3
                  }}
                >
                  <Tooltip direction="top" offset={[0, -15]} permanent>
                    <strong>🤖 AI DAMAGE #{index + 1}</strong>
                  </Tooltip>

                  <Popup>
                    <div className="popup-card">
                      <div className="popup-header" style={{ borderColor: "#8b5cf6" }}>
                        <span className="popup-title">
                          🤖 AI Damage Detection #{index + 1}
                        </span>
                        <span className="popup-badge" style={{ backgroundColor: "#ede9fe", color: "#6d28d9" }}>
                          AI
                        </span>
                      </div>
                      <div className="popup-body">
                        <p>
                          <strong>Damage:</strong>{" "}
                          {Number(hotspot.damagePercentage || 0).toFixed(2)}%
                        </p>
                        <p>
                          <strong>Damaged Pixels:</strong>{" "}
                          {Number(hotspot.damagedPixels || 0).toLocaleString()}
                        </p>
                        <p>
                          <strong>Total Pixels:</strong>{" "}
                          {Number(hotspot.totalPixels || 0).toLocaleString()}
                        </p>
                        <p>
                          <strong>Severity:</strong>{" "}
                          {hotspot.severity.toUpperCase()}
                        </p>
                        <p>
                          <strong>Source:</strong>{" "}
                          Satellite AI Analysis
                        </p>
                        <p>
                          <strong>Coordinates:</strong>{" "}
                          {hotspot.lat}, {hotspot.lng}
                        </p>
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              </React.Fragment>
            ))}

            {/* Rescue Base Command HQ Marker */}
            <CircleMarker
              center={[28.6100, 77.2050]}
              radius={16}
              pathOptions={{
                color: '#3b82f6',
                fillColor: '#1d4ed8',
                fillOpacity: 0.9,
                weight: 3
              }}
            >
              <Tooltip direction="top" opacity={1} permanent>
                <strong>🚑 RESCUE COMMAND BASE</strong>
              </Tooltip>
              <Popup>
                <div className="popup-card">
                  <div className="popup-header" style={{ borderColor: '#3b82f6' }}>
                    <span className="popup-title">Rescue HQ Station #1</span>
                    <span className="popup-badge" style={{ backgroundColor: '#dbeafe', color: '#1e40af' }}>BASE</span>
                  </div>
                  <div className="popup-body">
                    <p><strong>Deployment Status:</strong> Active Dispatch</p>
                    <p><strong>Available Vehicles:</strong> 4 Ambulances, 2 Boats</p>
                  </div>
                </div>
              </Popup>
            </CircleMarker>

            {/* Target Victim Emergency Site Marker */}
            <CircleMarker
              center={[28.6210, 77.2250]}
              radius={16}
              pathOptions={{
                color: '#ec4899',
                fillColor: '#db2777',
                fillOpacity: 0.9,
                weight: 3
              }}
            >
              <Tooltip direction="top" opacity={1} permanent>
                <strong>🆘 TARGET VICTIM LOCATION</strong>
              </Tooltip>
              <Popup>
                <div className="popup-card">
                  <div className="popup-header" style={{ borderColor: '#ec4899' }}>
                    <span className="popup-title">Emergency Victim Signal</span>
                    <span className="popup-badge" style={{ backgroundColor: '#fce7f3', color: '#9d174d' }}>TARGET</span>
                  </div>
                  <div className="popup-body">
                    <p><strong>Urgency:</strong> CRITICAL SOS</p>
                    <p><strong>Coordinates:</strong> 28.6210, 77.2250</p>
                  </div>
                </div>
              </Popup>
            </CircleMarker>

            {/* Blocked Road Indicators (Red Dashed Roads) */}
            {rescueRoute?.road_edges_full?.filter(e => e.is_blocked).map(edge => (
              <React.Fragment key={`blocked-${edge.id}`}>
                <Polyline
                  positions={[edge.from_coords, edge.to_coords]}
                  pathOptions={{
                    color: '#ef4444',
                    weight: 5,
                    dashArray: '8, 8',
                    opacity: 0.85
                  }}
                >
                  <Tooltip direction="center" opacity={0.9}>
                    🚫 BLOCKED ROAD: {edge.name} (Disaster Hazard Zone)
                  </Tooltip>
                </Polyline>
              </React.Fragment>
            ))}

            {/* Computed Autonomous Rescue Route Polyline */}
            {rescueRoute?.path_coordinates && (
              <Polyline
                positions={rescueRoute.path_coordinates}
                pathOptions={{
                  color: '#06b6d4',
                  weight: 7,
                  opacity: 0.95,
                  lineCap: 'round',
                  lineJoin: 'round'
                }}
              >
                <Tooltip direction="center" opacity={1}>
                  🚀 AUTONOMOUS RESCUE ROUTE: {rescueRoute.total_distance_km} km ({rescueRoute.estimated_time_mins} mins)
                </Tooltip>
              </Polyline>
            )}
          </MapContainer>

          {/* Map Overlay Legend */}
          <div className="map-legend">
            <h4>Heatmap & Routing Legend</h4>
            <div className="legend-item">
              <span className="legend-color high"></span>
              <span>High Damage Hazard</span>
            </div>
            <div className="legend-item">
              <span className="legend-color medium"></span>
              <span>Medium Damage Hazard</span>
            </div>
            <div className="legend-item">
              <span
                style={{
                  display: 'inline-block',
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  backgroundColor: '#8b5cf6',
                  marginRight: '8px'
                }}
              ></span>
              <span>🤖 AI Detected Damage</span>
            </div>
            <div className="legend-item">
              <span style={{ display: 'inline-block', width: '16px', height: '4px', backgroundColor: '#06b6d4', borderRadius: '2px', marginRight: '8px' }}></span>
              <span>Rescue Route Polyline</span>
            </div>
            <div className="legend-item">
              <span style={{ display: 'inline-block', width: '16px', height: '4px', borderTop: '2px dashed #ef4444', marginRight: '8px' }}></span>
              <span>Blocked Road (Hazard)</span>
            </div>
            <div className="legend-item">
              <span style={{ display: 'inline-block', width: '16px', height: '4px', borderTop: '2px dashed #64748b', marginRight: '8px' }}></span>
              <span>Open Road Graph</span>
            </div>
          </div>
        </section>
      </main>

      {/* JSON Viewer Modal */}
      {showJsonModal && (
        <div className="modal-backdrop" onClick={() => setShowJsonModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>JSON Data Payload</h2>
              <button className="close-btn" onClick={() => setShowJsonModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <pre className="json-code">
                {JSON.stringify(dataPoints, null, 2)}
              </pre>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(dataPoints, null, 2));
                  alert('JSON copied to clipboard!');
                }}
              >
                📋 Copy JSON
              </button>
              <button className="btn btn-primary" onClick={() => setShowJsonModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Damage Analysis & Heatmap Modal */}
      {showAiModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowAiModal(false)}
        >
          <div
            className="modal-content modal-lg"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              maxWidth: "900px",
              width: "95%"
            }}
          >
            <DamageAnalysis
              aiResult={aiResult}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRunAnalysis={handleRunAnalysis}
              onClose={() => setShowAiModal(false)}
            />
          </div>
        </div>
      )}

      {/* Team Member Management Modal */}
      {showMemberModal && (
        <div className="modal-backdrop" onClick={() => setShowMemberModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '680px', width: '92%' }}>
            <div className="modal-header">
              <h2>👥 Command Team & Admin Member Management</h2>
              <button className="close-btn" onClick={() => setShowMemberModal(false)}>✕</button>
            </div>
            
            <div className="modal-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Active Operator Banner */}
              <div style={{ background: 'rgba(6, 182, 212, 0.12)', border: '1px solid rgba(6, 182, 212, 0.35)', padding: '14px 18px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', fontWeight: 600 }}>Currently Logged-In Operator</span>
                  <h3 style={{ margin: '3px 0 0 0', color: '#06b6d4', fontSize: '16px' }}>👤 {user.username}</h3>
                  <p style={{ margin: 0, fontSize: '12px', color: '#cbd5e1' }}>{user.role || 'Disaster Dispatch Commander'} {user.email ? `• ${user.email}` : ''}</p>
                </div>
                <span style={{ background: '#06b6d4', color: '#040814', fontWeight: '800', padding: '4px 10px', borderRadius: '6px', fontSize: '11px' }}>ACTIVE NOW</span>
              </div>

              {/* Add Member Section */}
              <div style={{ background: 'rgba(15, 23, 42, 0.75)', border: '1px solid rgba(6, 182, 212, 0.25)', padding: '16px', borderRadius: '12px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  ➕ Add New Team Member (Admin Privileges)
                </h4>
                
                {memberSuccessMsg && (
                  <div style={{ background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.4)', color: '#4ade80', padding: '10px 14px', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>
                    {memberSuccessMsg}
                  </div>
                )}

                <form onSubmit={handleAddMember} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label style={{ fontSize: '12px', color: '#94a3b8' }}>Username or Email Address *</label>
                    <input 
                      type="text"
                      className="text-input"
                      placeholder="e.g. Rohan or rohan.admin@rescuai.org"
                      value={newMemberIdentifier}
                      onChange={(e) => setNewMemberIdentifier(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label style={{ fontSize: '12px', color: '#94a3b8' }}>Access Passcode / Password *</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input 
                        type={showAddPassword ? "text" : "password"}
                        className="text-input"
                        placeholder="Set password (e.g. admin123)"
                        value={newMemberPassword}
                        onChange={(e) => setNewMemberPassword(e.target.value)}
                        style={{ paddingRight: '36px', width: '100%' }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowAddPassword(!showAddPassword)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          background: 'none',
                          border: 'none',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          fontSize: '14px'
                        }}
                        title={showAddPassword ? "Hide password" : "Show password"}
                      >
                        {showAddPassword ? '👁️' : '🙈'}
                      </button>
                    </div>
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label style={{ fontSize: '12px', color: '#94a3b8' }}>Assign Role & Privileges</label>
                    <select 
                      className="select-input"
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value)}
                    >
                      <option value="Disaster Dispatch Commander (Admin)">Disaster Dispatch Commander (Admin)</option>
                      <option value="Emergency Response Director (Admin)">Emergency Response Director (Admin)</option>
                      <option value="Field Ops Lead (Admin)">Field Ops Lead (Admin)</option>
                      <option value="GIS Analytics Specialist">GIS Analytics Specialist</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                    <button type="submit" className="btn btn-primary" style={{ padding: '8px 20px' }}>
                      🚀 Add Member & Grant Access
                    </button>
                  </div>
                </form>
              </div>

              {/* Roster of Registered Team Members */}
              <div>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#e2e8f0' }}>
                  📋 Registered Command Members ({teamMembers.length})
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                  {teamMembers.map((member) => {
                    const isCurrent = user.username === member.username;
                    return (
                      <div key={member.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isCurrent ? 'rgba(6, 182, 212, 0.15)' : 'rgba(10, 17, 34, 0.65)', border: isCurrent ? '1px solid rgba(6, 182, 212, 0.5)' : '1px solid rgba(51, 65, 85, 0.5)', padding: '10px 14px', borderRadius: '8px' }}>
                        <div>
                          <strong style={{ color: '#f8fafc', fontSize: '14px' }}>👤 {member.username}</strong>
                          <span style={{ fontSize: '11px', color: '#06b6d4', marginLeft: '8px', background: 'rgba(6, 182, 212, 0.2)', padding: '2px 6px', borderRadius: '4px' }}>
                            {member.role || 'Admin'}
                          </span>
                          <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px', display: 'flex', gap: '12px' }}>
                            <span>✉️ {member.email}</span>
                            <span>🔑 Passcode: <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 5px', borderRadius: '3px', color: '#38bdf8' }}>{member.password || 'admin123'}</code></span>
                          </div>
                        </div>
                        <div>
                          {isCurrent ? (
                            <span style={{ fontSize: '12px', color: '#22c55e', fontWeight: '700', padding: '4px 10px', background: 'rgba(34, 197, 94, 0.15)', borderRadius: '6px' }}>
                              ✓ Active Now
                            </span>
                          ) : (
                            <button 
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleSwitchMember(member)}
                              title="Log in & use app as this member"
                            >
                              ⚡ Open & Use Account
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMemberModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
