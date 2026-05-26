import React, { useEffect, useRef, useState, useMemo } from "react";
import L from "leaflet";
import { 
  Compass, Navigation, ShieldCheck, MapPin, AlertTriangle, 
  Flame, Crosshair, HelpCircle, Layers, CheckCircle2,
  Hospital, Fuel, Wrench, X
} from "lucide-react";
import { Pothole, SOSAlert } from "../types";

interface InteractiveMapProps {
  potholes: Pothole[];
  alerts: SOSAlert[];
  userLat: number;
  userLng: number;
  userCity: string;
  onMapClickReportPothole: (lat: number, lng: number) => void;
  activeSearchType: "Hospital" | "Petrol Pump" | "Service Station" | null;
  setActiveSearchType: (type: "Hospital" | "Petrol Pump" | "Service Station" | null) => void;
  selectedDestination: string | null;
  setSelectedDestination: (dest: string | null) => void;
  isOffline: boolean;
  gpsAccuracyText: string;
}

export default function InteractiveMap({
  potholes,
  alerts,
  userLat,
  userLng,
  userCity = "Bhopal",
  onMapClickReportPothole,
  activeSearchType,
  setActiveSearchType,
  selectedDestination,
  setSelectedDestination,
  isOffline,
  gpsAccuracyText
}: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.FeatureGroup | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  // Map view style options (OSM standard, Dark/Muted style, Topo Style)
  const [mapStyle, setMapStyle] = useState<"standard" | "dark" | "terrain">("dark");
  const [activePoiDetail, setActivePoiDetail] = useState<{ title: string; desc: string; img?: string } | null>(null);

  // Static/Fallback calibration points of interest for interactive lookup
  const calibration = useMemo(() => {
    const cityClean = userCity.trim().toLowerCase();
    
    let pois = [
      { id: "poi-hos1", type: "Hospital", title: "Bhopal Emergency Multispecialty Hospital", lat: 23.2500, lng: 77.4120, phone: "+91-755-2550100", distance: "1.2 km", rating: "4.7 ★" },
      { id: "poi-hos2", type: "Hospital", title: "AIIMS Bhopal Trauma and Emergency Hub", lat: 23.2030, lng: 77.4480, phone: "+91-755-2451004", distance: "4.5 km", rating: "4.8 ★" },
      { id: "poi-hos3", type: "Hospital", title: "Red Cross Hospital Link Road Bhopal", lat: 23.2420, lng: 77.3980, phone: "+91-755-2550002", distance: "2.1 km", rating: "4.6 ★" },
      
      { id: "poi-pet1", type: "Petrol Pump", title: "HP Auto Filling Station Maharana Pratap Nagar", lat: 23.2320, lng: 77.4310, hours: "Open 24 hrs", distance: "0.9 km", rating: "4.3 ★" },
      { id: "poi-pet2", type: "Petrol Pump", title: "BPCL Hamidia Road Premium Station", lat: 23.2680, lng: 77.4020, hours: "Open 24 hrs", distance: "1.8 km", rating: "4.1 ★" },
      
      { id: "poi-srv1", type: "Service Station", title: "Maruti Authorized Road Assist Bhopal", lat: 23.2450, lng: 77.4180, services: "Towing, Jumpstart, Flat tyre", distance: "1.5 km", rating: "4.7 ★" },
      { id: "poi-srv2", type: "Service Station", title: "Bhopal Heavy Duty Recovery & Towing Co", lat: 23.2350, lng: 77.4520, services: "Heavy flatbed towing, Crane", distance: "2.8 km", rating: "4.9 ★" }
    ];

    if (cityClean.includes("lucknow")) {
      pois = [
        { id: "poi-hos1", type: "Hospital", title: "SGPGI Emergency Hospital Lucknow", lat: 26.8375, lng: 80.9320, phone: "+91-522-2668004", distance: "1.4 km", rating: "4.7 ★" },
        { id: "poi-hos2", type: "Hospital", title: "Sahara MultiSpeciality Gomti Trauma", lat: 26.8620, lng: 80.9650, phone: "+91-522-6780001", distance: "2.1 km", rating: "4.5 ★" },
        { id: "poi-hos3", type: "Hospital", title: "Civil Hospital Trauma Wing Hazratganj", lat: 26.8490, lng: 80.9410, phone: "+91-522-2220141", distance: "2.8 km", rating: "4.8 ★" },
        
        { id: "poi-pet1", type: "Petrol Pump", title: "Hazratganj BPCL Premium Fuel Station", lat: 26.8450, lng: 80.9440, hours: "Open 24 hrs", distance: "0.8 km", rating: "4.2 ★" },
        { id: "poi-pet2", type: "Petrol Pump", title: "HP Gomti Nagar Auto Filling Station", lat: 26.8580, lng: 80.9570, hours: "Open 24 hrs", distance: "1.6 km", rating: "4.3 ★" },
        { id: "poi-pet3", type: "Petrol Pump", title: "Indian Oil Lucknow Cantt Fuel Depot", lat: 26.8280, lng: 80.9150, hours: "Closed after 11 PM", distance: "2.3 km", rating: "4.1 ★" },
        
        { id: "poi-srv1", type: "Service Station", title: "Maruti Gomti Authorized Towing", lat: 26.8520, lng: 80.9620, services: "Towing, Jumpstart, Tyre patch", distance: "1.9 km", rating: "4.6 ★" },
        { id: "poi-srv2", type: "Service Station", title: "Hazratganj Crane Recovery & Flatbed Depot", lat: 26.8410, lng: 80.9350, services: "Heavy flatbed crane support", distance: "2.5 km", rating: "4.9 ★" }
      ];
    } else if (cityClean.includes("delhi") || cityClean.includes("noida") || cityClean.includes("ncr") || cityClean.includes("gurugram") || cityClean.includes("gurgaon")) {
      pois = [
        { id: "poi-hos1", type: "Hospital", title: "Fortis emergency Hospital Noida", lat: 28.5412, lng: 77.3780, phone: "+91-120-6622222", distance: "1.4 km", rating: "4.7 ★" },
        { id: "poi-hos2", type: "Hospital", title: "Metro MultiSpeciality Trauma Center", lat: 28.5280, lng: 77.3980, phone: "+91-120-4300000", distance: "2.1 km", rating: "4.5 ★" },
        
        { id: "poi-pet1", type: "Petrol Pump", title: "Indian Oil Sector 62 Refill Center", lat: 28.5380, lng: 77.3910, hours: "Open 24 hrs", distance: "0.8 km", rating: "4.2 ★" },
        { id: "poi-pet2", type: "Petrol Pump", title: "HP Supercharge Fuel Station Sector 18", lat: 28.5290, lng: 77.3610, hours: "Open 24 hrs", distance: "1.6 km", rating: "4.3 ★" },
        
        { id: "poi-srv1", type: "Service Station", title: "Maruti Authorized Road Assist & Tow", lat: 28.5320, lng: 77.3730, services: "Towing, Battery, Mechanical", distance: "1.9 km", rating: "4.6 ★" }
      ];
    } else if (cityClean.includes("mumbai") || cityClean.includes("bombay")) {
      pois = [
        { id: "poi-hos1", type: "Hospital", title: "Lilavati Trauma Emergency Bandra", lat: 19.0412, lng: 72.8280, phone: "+91-22-26442644", distance: "1.2 km", rating: "4.8 ★" },
        { id: "poi-hos2", type: "Hospital", title: "KEM Public Emergency Hospital Unit", lat: 19.0180, lng: 72.8480, phone: "+91-22-24107000", distance: "2.3 km", rating: "4.4 ★" },
        
        { id: "poi-pet1", type: "Petrol Pump", title: "BPCL Bandra Kurla Auto Refill", lat: 19.0550, lng: 72.8680, hours: "Open 24 hrs", distance: "0.9 km", rating: "4.5 ★" },
        
        { id: "poi-srv1", type: "Service Station", title: "Mumbai Highway Mechanical Rescue", lat: 19.0480, lng: 72.8560, services: "Towing, Crane, Battery", distance: "2.0 km", rating: "4.7 ★" }
      ];
    } else {
      pois = [
        { id: "poi-hos1", type: "Hospital", title: `${userCity} Emergency Trauma Hospital`, lat: userLat + 0.005, lng: userLng - 0.012, phone: "+91-99999 10810", distance: "1.2 km", rating: "4.6 ★" },
        { id: "poi-pet1", type: "Petrol Pump", title: `${userCity} Premium Auto Fuels (24h)`, lat: userLat - 0.008, lng: userLng + 0.015, hours: "Open 24 hrs", distance: "0.9 km", rating: "4.3 ★" },
        { id: "poi-srv1", type: "Service Station", title: `${userCity} Mechanical Towing Guild`, lat: userLat + 0.012, lng: userLng + 0.008, services: "Full Recovery Towing, Mechanical Repair", distance: "1.5 km", rating: "4.7 ★" }
      ];
    }

    return pois;
  }, [userCity, userLat, userLng]);

  // Destination coordinates derived for live routing paths
  const destinationCoords = useMemo(() => {
    if (!selectedDestination) return null;
    const match = calibration.find(p => p.title === selectedDestination);
    if (match) return { lat: match.lat, lng: match.lng };
    const potholeMatch = potholes.find(pot => pot.title === selectedDestination);
    if (potholeMatch) return { lat: potholeMatch.lat, lng: potholeMatch.lng };
    const alertMatch = alerts.find(a => a.message === selectedDestination);
    if (alertMatch) return { lat: alertMatch.lat, lng: alertMatch.lng };
    return null;
  }, [selectedDestination, calibration, potholes, alerts]);

  // Tile layer source configuration based on active Map style
  const tileLayerUrl = useMemo(() => {
    // Dark Theme: CartoDB Dark Matter tile layer
    if (mapStyle === "dark") {
      return "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
    }
    // Terrain / Topo Theme: OpenTopoMap
    if (mapStyle === "terrain") {
      return "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png";
    }
    // Standard Theme: Standard OpenStreetMap Tiles
    return "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  }, [mapStyle]);

  // 1. Initial Map Setup Hook
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Reset container element if already initialized
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Create custom Leaflet Map Instance
    const map = L.map(mapContainerRef.current, {
      center: [userLat, userLng],
      zoom: 13,
      zoomControl: false, // Custom styled zoom controls
      attributionControl: false
    });

    const tiles = L.tileLayer(tileLayerUrl, {
      maxZoom: 19
    }).addTo(map);

    // Feature group to pack responsive overlays
    const markersGroup = L.featureGroup().addTo(map);
    markersGroupRef.current = markersGroup;

    // Register Click to Report Pothole Event
    map.on("click", (e) => {
      const { lat, lng } = e.latlng;
      onMapClickReportPothole(lat, lng);
    });

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Tile Layer dynamically when style changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    // Remove any current tile layers and add new one
    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    L.tileLayer(tileLayerUrl, {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
  }, [tileLayerUrl]);

  // Recenter Map view on city or user coordinate shift
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([userLat, userLng], 13);
    }
  }, [userLat, userLng]);

  // Render Markers and Polyline Route Layer on updates
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !markersGroupRef.current) return;

    const markersGroup = markersGroupRef.current;
    
    // Clear previous live markers
    markersGroup.clearLayers();

    // 1. Current User Vehicle position Custom HTML Marker
    const vehicleIcon = L.divIcon({
      html: `
        <div class="relative flex items-center justify-center w-8 h-8">
          <div class="absolute inset-0 bg-cyan-400/30 rounded-full animate-ping scale-150"></div>
          <div class="w-6 h-6 bg-cyan-400 border-2 border-slate-950 rounded-full shadow-lg flex items-center justify-center">
            <span class="text-xs">🚗</span>
          </div>
        </div>
      `,
      className: "custom-leaflet-icon",
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });

    L.marker([userLat, userLng], { icon: vehicleIcon })
      .addTo(markersGroup)
      .bindPopup(`<strong class="text-slate-900">Your Vehicle Position</strong><br class="mb-1"/><span class="text-xs text-slate-500">${userCity} Live Tracker</span>`);

    // 2. Calibration Points of Interest Markers
    calibration
      .filter(p => activeSearchType === null || p.type === activeSearchType)
      .map(poi => {
        const isTargeted = selectedDestination === poi.title;
        let colorClass = "bg-slate-500";
        let emoji = "📍";
        
        if (poi.type === "Hospital") {
          colorClass = "bg-rose-500";
          emoji = "🏥";
        } else if (poi.type === "Petrol Pump") {
          colorClass = "bg-amber-500";
          emoji = "⛽";
        } else if (poi.type === "Service Station") {
          colorClass = "bg-sky-500";
          emoji = "🛠️";
        }

        const poiIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center w-8 h-8 transition-transform ${isTargeted ? 'scale-125' : 'hover:scale-110'}">
              <div class="w-7 h-7 ${colorClass} text-white border border-slate-900 rounded-lg shadow-md flex items-center justify-center text-xs">
                ${emoji}
              </div>
            </div>
          `,
          className: "custom-leaflet-icon-poi",
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        const marker = L.marker([poi.lat, poi.lng], { icon: poiIcon })
          .addTo(markersGroup)
          .on("click", () => {
            setSelectedDestination(poi.title);
            setActiveSearchType(poi.type as any);
            setActivePoiDetail({
              title: poi.title,
              desc: poi.type === "Hospital" 
                ? `📞 Emergency Help: ${poi.phone} | Rating: ${poi.rating} | Dist: ${poi.distance}` 
                : poi.type === "Petrol Pump" 
                  ? `⛽ Status: ${poi.hours} | Rating: ${poi.rating} | Dist: ${poi.distance}` 
                  : `🛠️ Assist: ${poi.services} | Rating: ${poi.rating} | Dist: ${poi.distance}`
            });
          });
      });

    // 3. Potholes / Damage Hazards
    potholes
      .filter(pot => pot.city.toLowerCase() === userCity.toLowerCase() || pot.city === "" || pot.city == null)
      .map(pot => {
        const isTargeted = selectedDestination === pot.title;
        const colorClass = pot.severity === "Critical" ? "bg-red-600 animate-pulse" : pot.severity === "High" ? "bg-orange-500" : "bg-yellow-500";

        const potIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center w-8 h-8 transition-transform ${isTargeted ? 'scale-125' : 'hover:scale-110'}">
              <div class="w-6 h-6 ${colorClass} text-slate-950 border-2 border-white rounded-full shadow-lg flex items-center justify-center font-bold text-[9px]">
                ⚠️
              </div>
            </div>
          `,
          className: "custom-leaflet-icon-pothole",
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        L.marker([pot.lat, pot.lng], { icon: potIcon })
          .addTo(markersGroup)
          .on("click", () => {
            setSelectedDestination(pot.title);
            setActivePoiDetail({
              title: `Pothole: ${pot.title}`,
              desc: `🚨 Severity: ${pot.severity} | Reported at: ${new Date(pot.reportedAt).toLocaleTimeString()} | Reporter: ${pot.reportedBy}`,
              img: pot.imageUrl
            });
          });
      });

    // 4. SOS Distress Emergency Alerts
    alerts
      .filter(al => (al.city.toLowerCase() === userCity.toLowerCase() || al.city == null) && al.status !== "Resolved")
      .map(al => {
        const isTargeted = selectedDestination === al.message;

        const sosIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center w-10 h-10 cursor-pointer">
              <div class="absolute inset-0 bg-red-600/30 rounded-full animate-ping scale-150"></div>
              <div class="w-7 h-7 rounded-full bg-red-600 border border-white flex items-center justify-center text-xs shadow-xl animate-bounce">
                🚨
              </div>
            </div>
          `,
          className: "custom-leaflet-icon-sos",
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });

        L.marker([al.lat, al.lng], { icon: sosIcon })
          .addTo(markersGroup)
          .on("click", () => {
            setSelectedDestination(al.message);
            setActivePoiDetail({
              title: `Emergency SOS Distress!`,
              desc: `🚨 Category: ${al.type} | Message: ${al.message} | Registered Phone: ${al.phone}`
            });
          });
      });

    // 5. Draw Polyline route dynamically if selectedDestination and destinationCoords exist
    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    if (destinationCoords) {
      const livePath = [
        [userLat, userLng] as [number, number],
        [destinationCoords.lat, destinationCoords.lng] as [number, number]
      ];

      const routeLine = L.polyline(livePath, {
        color: "#06b6d4",
        weight: 4,
        opacity: 0.8,
        dashArray: "8, 8",
        lineJoin: "round"
      }).addTo(map);

      routeLineRef.current = routeLine;

      // Fit map boundary viewport to capture both key pins
      const bounds = L.latLngBounds(livePath);
      map.fitBounds(bounds, { padding: [50, 50] });
    }

  }, [userLat, userLng, userCity, calibration, potholes, alerts, selectedDestination, destinationCoords, activeSearchType]);

  return (
    <div id="interactive-map-root" className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative">
      {/* Map Control Header info */}
      <div className="bg-slate-950 p-4 border-b border-slate-800 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-500 border border-emerald-500/20">
            <Compass className="w-5 h-5 animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              Companion Live OpenMap &mdash; <span className="text-emerald-400 font-mono tracking-tight font-extrabold uppercase">{userCity}</span>
              <span className="text-xs bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 px-2.5 py-0.5 rounded-full font-mono font-medium">
                Leaflet + OSM Active
              </span>
            </h3>

          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Map Style Switcher */}
          <button 
            onClick={() => setMapStyle(prev => prev === "dark" ? "standard" : prev === "standard" ? "terrain" : "dark")}
            className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 hover:bg-slate-700 transition font-mono flex items-center gap-1.5"
            id="map-view-style"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            Style: {mapStyle.toUpperCase()}
          </button>
          
          <button 
            onClick={() => {
              setActiveSearchType(null);
              setSelectedDestination(null);
              setActivePoiDetail(null);
            }}
            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg text-xs text-rose-400 transition font-mono"
            id="clear-nav-route"
          >
            Clear Route
          </button>
        </div>
      </div>

      {/* Map visualization canvas viewport */}
      <div 
        ref={mapContainerRef} 
        className="relative overflow-hidden bg-slate-950 h-[380px] sm:h-[450px] z-10" 
        style={{ width: "100%" }}
      />

      {/* Floating details popup card overlay */}
      {activePoiDetail && (
        <div className="absolute top-20 left-4 right-4 sm:left-4 sm:right-auto bg-slate-950/95 backdrop-blur-md border border-slate-800 p-4 rounded-xl shadow-2xl z-20 max-w-sm animate-fade-in text-slate-100 space-y-2.5">
          <div className="flex justify-between items-start gap-2">
            <span className="text-xs uppercase tracking-widest font-black text-cyan-400 font-mono">
              Selected Checkpoint
            </span>
            <button 
              onClick={() => setActivePoiDetail(null)}
              className="text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activePoiDetail.img && (
            <div className="w-full h-32 rounded-lg overflow-hidden border border-slate-800 bg-slate-900 select-none">
              <img src={activePoiDetail.img} alt="Spot snapshot" className="w-full h-full object-cover" />
            </div>
          )}

          <div>
            <h4 className="text-sm font-extrabold text-slate-100">{activePoiDetail.title}</h4>
            <p className="text-[11px] text-slate-400 leading-tight mt-1 font-mono">{activePoiDetail.desc}</p>
          </div>
        </div>
      )}

      {/* Bottom indicator overlay */}
      <div className="absolute bottom-16 left-4 bg-slate-950/90 backdrop-blur-md border border-slate-800 p-3 rounded-xl shadow-lg flex flex-col gap-1 max-w-[240px] z-20 text-slate-200">
        <span className="text-[9px] uppercase tracking-wider font-bold text-cyan-400 font-mono">
          Report Hazards Live
        </span>
        <p className="text-[10px] leading-tight text-slate-400">
          Simply click or tap anywhere on the real open-source Map to instantly pinpoint and submit a new pothole alert.
        </p>
      </div>

      {/* Map Control Footer */}
      <div className="bg-slate-900 p-3 border-t border-slate-800 flex flex-wrap gap-4 items-center justify-between text-xs text-slate-300 font-mono">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Companion Map Layer Active &bull; No API Keys Required</span>
        </div>

        {selectedDestination && (
          <div className="flex items-center gap-2 bg-cyan-950/40 border border-cyan-800/30 px-3 py-1 rounded-full text-[11px] text-cyan-400 max-w-[300px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">Route line enabled to: <strong>{selectedDestination.substring(0, 18)}...</strong></span>
          </div>
        )}

        <div className="flex items-center gap-1 text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Leaflet Vector Engine</span>
        </div>
      </div>
    </div>
  );
}
