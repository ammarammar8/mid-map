/* ==========================================================================
   MedMap GIS — Interactive Hospital Finder & Route Simulator
   Built with Leaflet.js, OpenStreetMap, Overpass API, Nominatim & OSRM
   ========================================================================== */

(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // Built-in GIS Hospital Dataset (Fallback + Instant Local Search)
  // --------------------------------------------------------------------------
  const BUILTIN_HOSPITALS = [
    {
      id: "must-kafafi",
      name: "Souad Kafafi University Hospital (MUST)",
      lat: 29.99741,
      lng: 30.96597,
      address: "26th of July Corridor, MUST campus, 6th of October",
      emergency: true,
      phone: "16111",
    },
    {
      id: "oct-fouad",
      name: "Dar Al Fouad Hospital (6th of October)",
      lat: 29.99764,
      lng: 30.9673,
      address: "26th of July Corridor, 6th of October",
      emergency: true,
      phone: "",
    },
    {
      id: "zayed-spec",
      name: "Sheikh Zayed Specialized Hospital",
      lat: 30.03214,
      lng: 31.00341,
      address: "Dr. Ali Lotfy St, Sheikh Zayed",
      emergency: true,
      phone: "",
    },
    {
      id: "zayed-central",
      name: "Sheikh Zayed Central Hospital",
      lat: 30.03992,
      lng: 31.00895,
      address: "Sheikh Zayed City, Giza",
      emergency: true,
      phone: "",
    },
    {
      id: "builtin-1",
      name: "Anglo-American Hospital",
      lat: 30.0442,
      lng: 31.2241,
      address: "El Borg St, Zamalek, Cairo",
      emergency: true,
      phone: "+20 2 2735 6162",
    },
    {
      id: "builtin-2",
      name: "Kasr Al Ainy Teaching Hospital",
      lat: 30.0315,
      lng: 31.2292,
      address: "Al Kasr Al Aini St, El Sayeda Zeinab, Cairo",
      emergency: true,
      phone: "+20 2 2365 4060",
    },
    {
      id: "builtin-3",
      name: "Al-Qasr Al-Aini French Teaching Hospital",
      lat: 30.0294,
      lng: 31.2278,
      address: "Al Manial, Cairo",
      emergency: true,
      phone: "+20 2 2364 1088",
    },
    {
      id: "builtin-4",
      name: "Coptic Hospital",
      lat: 30.0628,
      lng: 31.2498,
      address: "175 Ramses St, Al Azbakeya, Cairo",
      emergency: true,
      phone: "+20 2 2589 9644",
    },
    {
      id: "builtin-5",
      name: "Children's Cancer Hospital Egypt 57357",
      lat: 30.0231,
      lng: 31.2377,
      address: "1 Sekat Al-Emam, El Sayeda Zeinab, Cairo",
      emergency: true,
      phone: "19057",
    },
    {
      id: "builtin-6",
      name: "El Demerdash University Hospital",
      lat: 30.0762,
      lng: 31.2775,
      address: "56 Ramses St, Abbassia, Cairo",
      emergency: true,
      phone: "+20 2 2685 0505",
    },
    {
      id: "builtin-7",
      name: "Al-Salam Hospital (Mohandessin)",
      lat: 30.0566,
      lng: 31.2044,
      address: "3 Syria St, Mohandessin, Giza",
      emergency: true,
      phone: "19885",
    },
    {
      id: "builtin-8",
      name: "As-Salam International Hospital",
      lat: 29.9854,
      lng: 31.2314,
      address: "Corniche El Nil, Maadi, Cairo",
      emergency: true,
      phone: "19885",
    },
    {
      id: "builtin-9",
      name: "Cleopatra Hospital",
      lat: 30.0928,
      lng: 31.3298,
      address: "39 Cleopatra St, Heliopolis, Cairo",
      emergency: true,
      phone: "19662",
    },
    {
      id: "builtin-10",
      name: "Dar Al Fouad Hospital (Nasr City)",
      lat: 30.0659,
      lng: 31.3196,
      address: "El Nasr Rd, Nasr City, Cairo",
      emergency: true,
      phone: "16370",
    },
    {
      id: "builtin-11",
      name: "Saudi German Hospital Cairo",
      lat: 30.1322,
      lng: 31.3847,
      address: "Joseph Tito St, El Nozha, Cairo",
      emergency: true,
      phone: "16259",
    },
    {
      id: "builtin-12",
      name: "Maadi Armed Forces Medical Complex",
      lat: 29.9693,
      lng: 31.2455,
      address: "Corniche El Nil, Maadi, Cairo",
      emergency: true,
      phone: "+20 2 2525 6289",
    },
  ];

  // --------------------------------------------------------------------------
  // Application State
  // --------------------------------------------------------------------------
  const state = {
    userLocation: { lat: 30.0444, lng: 31.2357 }, // Default: Downtown Cairo (Tahrir)
    searchRadius: 5000,
    travelMode: "driving", // "driving" | "foot"
    hospitals: [],
    nearestHospital: null,
    selectedHospital: null,
    activeRouteCoords: [],
    activeRouteSteps: [],
    activeRouteMeta: { distance: 0, duration: 0 },
    pickMode: false,
    toastTimer: null,
    nav: {
      active: false,
      source: "sim", // "sim" | "gps"
      followCamera: true,
      voiceEnabled: true,
      timer: null,
      watchId: null,
      marker: null,
      traveledLine: null,
      remainingCasing: null,
      remainingLine: null,
      pathPoints: [],
      pathCumDist: [],
      totalPathDist: 0,
      currentPathIdx: 0,
      currentStepIdx: 0,
      lastSpokenStepIdx: -1,
    },
  };

  // --------------------------------------------------------------------------
  // DOM Elements
  // --------------------------------------------------------------------------
  const dom = {
    sidebar: document.getElementById("sidebar"),
    toggleSidebarBtn: document.getElementById("toggleSidebarBtn"),
    openSidebarBtn: document.getElementById("openSidebarBtn"),
    searchForm: document.getElementById("searchForm"),
    searchInput: document.getElementById("hospitalSearchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    searchDropdown: document.getElementById("searchResultsDropdown"),
    radiusSelect: document.getElementById("radiusSelect"),
    userAddressText: document.getElementById("userAddressText"),
    userCoordsText: document.getElementById("userCoordsText"),
    useGpsBtn: document.getElementById("useGpsBtn"),
    pickLocationBtn: document.getElementById("pickLocationBtn"),
    directionsPanel: document.getElementById("directionsPanel"),
    routeTargetName: document.getElementById("routeTargetName"),
    routeDistance: document.getElementById("routeDistance"),
    routeDuration: document.getElementById("routeDuration"),
    startNavBtn: document.getElementById("startNavBtn"),
    toggleStepsBtn: document.getElementById("toggleStepsBtn"),
    stepsCountBadge: document.getElementById("stepsCountBadge"),
    directionsStepsList: document.getElementById("directionsStepsList"),
    modeButtons: document.querySelectorAll(".mode-btn"),
    nearestHospitalContainer: document.getElementById("nearestHospitalContainer"),
    otherHospitalsList: document.getElementById("otherHospitalsList"),
    hospitalCountBadge: document.getElementById("hospitalCountBadge"),
    dataSourceBadge: document.getElementById("dataSourceBadge"),
    mapEl: document.getElementById("map"),
    mapLegend: document.querySelector(".map-legend"),
    pickModeBanner: document.getElementById("pickModeBanner"),
    cancelPickBtn: document.getElementById("cancelPickBtn"),
    navTopHud: document.getElementById("navTopHud"),
    navManeuverIcon: document.getElementById("navManeuverIcon"),
    navNextDist: document.getElementById("navNextDist"),
    navInstruction: document.getElementById("navInstruction"),
    navVoiceBtn: document.getElementById("navVoiceBtn"),
    navBottomHud: document.getElementById("navBottomHud"),
    navProgressBar: document.getElementById("navProgressBar"),
    navRemainingTime: document.getElementById("navRemainingTime"),
    navRemainingDist: document.getElementById("navRemainingDist"),
    navDestinationLabel: document.getElementById("navDestinationLabel"),
    navSourceToggleBtn: document.getElementById("navSourceToggleBtn"),
    navFollowBtn: document.getElementById("navFollowBtn"),
    stopNavBtn: document.getElementById("stopNavBtn"),
    toast: document.getElementById("toast"),
    recenterBtn: document.getElementById("recenterBtn"),
    fitRouteBtn: document.getElementById("fitRouteBtn"),
    layerMenuBtn: document.getElementById("layerMenuBtn"),
    layerMenu: document.getElementById("layerMenu"),
    layerOptions: document.querySelectorAll(".layer-option"),
  };

  // --------------------------------------------------------------------------
  // Initialize Leaflet GIS Map & Tile Layers (OpenStreetMap / Esri — No API Key)
  // --------------------------------------------------------------------------
  const tileLayers = {
    osm: L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }),
    streets: L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri",
        maxZoom: 19,
      }
    ),
    satellite: L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics",
        maxZoom: 19,
      }
    ),
    topo: L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri",
        maxZoom: 19,
      }
    ),
  };

  let currentTileLayer = tileLayers.osm;

  const map = L.map("map", {
    center: [state.userLocation.lat, state.userLocation.lng],
    zoom: 14,
    zoomControl: false,
    layers: [currentTileLayer],
  });

  // Place zoom control in bottom-left of map area
  L.control.zoom({ position: "bottomleft" }).addTo(map);

  // Layer groups for markers and routes
  const userLayer = L.layerGroup().addTo(map);
  const hospitalLayer = L.layerGroup().addTo(map);
  const routeLayer = L.layerGroup().addTo(map);

  // Map marker references by hospital ID
  const markerMap = new Map();

  // --------------------------------------------------------------------------
  // Utility Functions
  // --------------------------------------------------------------------------
  function haversineDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000; // meters
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDistance(meters) {
    if (!Number.isFinite(meters)) return "--";
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(2)} km`;
  }

  function formatDuration(seconds) {
    if (!Number.isFinite(seconds)) return "--";
    const mins = Math.max(1, Math.round(seconds / 60));
    if (mins < 60) return `${mins} min`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
  }

  function computeBearingDegrees(lat1, lng1, lat2, lng2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const toDeg = (r) => (r * 180) / Math.PI;
    const dLng = toRad(lng2 - lng1);
    const y = Math.sin(dLng) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  function getBearingLabel(lat1, lng1, lat2, lng2) {
    const brng = computeBearingDegrees(lat1, lng1, lat2, lng2);
    const dirs = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
    return dirs[Math.round(brng / 45) % 8];
  }

  function stripHtml(html) {
    return String(html || "").replace(/<[^>]*>/g, "");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(message, durationMs = 3000) {
    dom.toast.textContent = message;
    dom.toast.classList.remove("hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      dom.toast.classList.add("hidden");
    }, durationMs);
  }

  // --------------------------------------------------------------------------
  // Custom Leaflet DivIcons
  // --------------------------------------------------------------------------
  function createUserIcon() {
    return L.divIcon({
      className: "",
      html: `<div class="user-gps-marker" title="Your Location"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }

  function createHospitalIcon(variant = "standard") {
    const isNearest = variant === "nearest";
    const size = isNearest ? 38 : 32;
    const cls =
      variant === "nearest"
        ? "pin-nearest"
        : variant === "selected"
        ? "pin-selected"
        : "pin-standard";
    return L.divIcon({
      className: "",
      html: `<div class="hospital-pin ${cls}"><span>H</span></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      popupAnchor: [0, -size + 4],
    });
  }

  function createNavArrowIcon(angleDeg = 0) {
    return L.divIcon({
      className: "",
      html: `
        <div class="nav-arrow-wrapper">
          <div class="nav-arrow-puck" style="transform: rotate(${Math.round(angleDeg)}deg);">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" />
            </svg>
          </div>
        </div>
      `,
      iconSize: [42, 42],
      iconAnchor: [21, 21],
    });
  }

  // --------------------------------------------------------------------------
  // User Location Management & Reverse Geocoding
  // --------------------------------------------------------------------------
  async function setUserLocation(lat, lng, labelOverride = null) {
    stopNavigation(false);
    state.userLocation = { lat, lng };

    // Update coordinate readout immediately
    dom.userCoordsText.textContent = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}`;
    dom.userAddressText.textContent = labelOverride || "Resolving address...";

    // Draw user marker + search radius circle
    userLayer.clearLayers();
    state.radiusCircle = L.circle([lat, lng], {
      radius: state.searchRadius,
      color: "#2563eb",
      weight: 1.5,
      opacity: 0.45,
      fillColor: "#3b82f6",
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(userLayer);

    L.marker([lat, lng], { icon: createUserIcon(), zIndexOffset: 900 })
      .bindPopup(
        `<div class="popup-title">Your Current Location</div>
         <div class="popup-meta">${lat.toFixed(5)}, ${lng.toFixed(5)}</div>`
      )
      .addTo(userLayer);

    map.setView([lat, lng], map.getZoom() < 12 ? 13 : map.getZoom(), { animate: true });

    // Reverse geocode + load nearby hospitals in parallel
    if (!labelOverride) {
      reverseGeocode(lat, lng);
    }
    await loadNearbyHospitals();
  }

  async function reverseGeocode(lat, lng) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("Reverse geocode failed");
      const data = await res.json();
      const addr = data.address || {};
      const shortParts = [
        addr.road || addr.neighbourhood || addr.suburb,
        addr.city || addr.town || addr.state,
        addr.country,
      ].filter(Boolean);
      dom.userAddressText.textContent =
        shortParts.length > 0 ? shortParts.join(", ") : data.display_name || "Current Position";
    } catch {
      dom.userAddressText.textContent = "Simulated GIS Position";
    }
  }

  function detectGpsLocation(silentFallback = false) {
    if (!navigator.geolocation) {
      if (!silentFallback) showToast("Geolocation is not supported by this browser.");
      return;
    }

    if (!silentFallback) {
      showToast("Detecting your GPS location...");
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        showToast("GPS location detected!");
        setUserLocation(latitude, longitude);
      },
      () => {
        if (!silentFallback) {
          showToast("GPS permission unavailable. You can click 'Set on Map' to choose your location.");
        }
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }

  // --------------------------------------------------------------------------
  // Road distance & time (FOSSGIS OSRM servers: separate car and foot profiles)
  // --------------------------------------------------------------------------
  function routingBase() {
    const profile = state.travelMode === "foot" ? "foot" : "car";
    return `https://routing.openstreetmap.de/routed-${profile}`;
  }

  // Road distance when known, otherwise straight line marked with "≈"
  function distLabel(h) {
    return Number.isFinite(h.roadDistance)
      ? formatDistance(h.roadDistance)
      : `≈ ${formatDistance(h.distance)}`;
  }

  async function rankByRoadDistance(list = state.allHospitals || []) {
    const { lat, lng } = state.userLocation;
    const base = routingBase();
    for (let start = 0; start < list.length; start += 90) {
      const batch = list.slice(start, start + 90);
      let distances = [];
      try {
        const coords = [[lng, lat], ...batch.map((h) => [h.lng, h.lat])].map((p) => p.join(",")).join(";");
        const res = await fetch(`${base}/table/v1/driving/${coords}?sources=0&annotations=distance,duration`);
        if (res.ok) distances = (await res.json()).distances?.[0] || [];
      } catch {
        // Keep straight-line values (shown with "≈")
      }
      batch.forEach((h, k) => {
        const d = distances[k + 1];
        if (Number.isFinite(d)) h.roadDistance = d;
        else delete h.roadDistance;
      });
    }
    list.sort((a, b) => (a.roadDistance ?? a.distance) - (b.roadDistance ?? b.distance));
  }

  // Show only hospitals whose distance is within the selected radius
  async function applyRadius() {
    state.hospitals = (state.allHospitals || []).filter(
      (h) => (h.roadDistance ?? h.distance) <= state.searchRadius
    );
    state.nearestHospital = state.hospitals[0] || null;

    const current = state.selectedHospital;
    const keep = current && state.hospitals.some((h) => h.id === current.id);
    state.selectedHospital = state.customDest || (keep ? current : state.nearestHospital);

    renderHospitalMarkers();
    renderHospitalLists();

    if (!state.selectedHospital) {
      stopNavigation(false);
      routeLayer.clearLayers();
      state.activeRouteCoords = [];
      dom.directionsPanel.classList.add("hidden");
    } else if (!current || current.id !== state.selectedHospital.id || state.activeRouteCoords.length < 2) {
      await routeToHospital(state.selectedHospital, false);
    }
  }

  // --------------------------------------------------------------------------
  // Hospital Discovery (Overpass API + Built-in Fallback)
  // --------------------------------------------------------------------------
  async function loadNearbyHospitals() {
    const seq = (state.loadSeq = (state.loadSeq || 0) + 1);
    state.loading = true;
    stopNavigation(false);
    routeLayer.clearLayers();
    hospitalLayer.clearLayers();
    markerMap.clear();
    state.hospitals = [];
    state.allHospitals = [];
    state.nearestHospital = null;
    state.selectedHospital = null;
    state.activeRouteCoords = [];
    dom.directionsPanel.classList.add("hidden");
    const maxRadius = 20000;
    dom.nearestHospitalContainer.innerHTML = `<div class="empty-state">Scanning GIS map for nearby hospitals...</div>`;
    dom.otherHospitalsList.innerHTML = "";
    dom.hospitalCountBadge.textContent = "...";

    const { lat, lng } = state.userLocation;
    let foundHospitals = [];
    let sourceLabel = "OSM Live";

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);

      const query = `
        [out:json][timeout:25];
        (
          node["amenity"="hospital"](around:${maxRadius},${lat},${lng});
          way["amenity"="hospital"](around:${maxRadius},${lat},${lng});
          relation["amenity"="hospital"](around:${maxRadius},${lat},${lng});
        );
        out center 1000;
      `;

      let res = null;
      for (const server of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
        try {
          res = await fetch(server, {
            method: "POST",
            body: `data=${encodeURIComponent(query)}`,
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            signal: controller.signal,
          });
          if (res.ok) break;
        } catch {
          // try the next server
        }
      }
      clearTimeout(timeoutId);
      if (!res || !res.ok) throw new Error("Overpass API error");

      const json = await res.json();

      const seenNames = new Set();
      for (const el of json.elements || []) {
        const hLat = el.lat ?? el.center?.lat;
        const hLng = el.lon ?? el.center?.lon;
        if (!hLat || !hLng) continue;

        const tags = el.tags || {};
        const name = tags["name:en"] || tags.name || tags["name:ar"];
        if (!name) continue;

        const norm = name.trim().toLowerCase();
        if (seenNames.has(norm)) continue;
        seenNames.add(norm);

        const addressParts = [tags["addr:street"], tags["addr:suburb"] || tags["addr:city"]].filter(Boolean);
        foundHospitals.push({
          id: `osm-${el.type}-${el.id}`,
          name: name.trim(),
          lat: hLat,
          lng: hLng,
          address: addressParts.join(", ") || "Medical Facility (OpenStreetMap)",
          emergency: tags.emergency !== "no",
          phone: tags.phone || tags["contact:phone"] || "",
        });
      }
    } catch {
      // Fall back cleanly if Overpass is rate-limited or offline
      foundHospitals = [];
    }

    // Add built-in hospitals that the live data does not already contain
    if (foundHospitals.length > 0) {
      // Always use our exact MUST entry instead of any live duplicate
      foundHospitals = foundHospitals.filter((h) => !/kafafi|كفافي/i.test(h.name));
      const missing = BUILTIN_HOSPITALS.filter(
        (b) =>
          haversineDistance(lat, lng, b.lat, b.lng) <= maxRadius &&
          (b.id === "must-kafafi" ||
            !foundHospitals.some((h) => haversineDistance(h.lat, h.lng, b.lat, b.lng) < 100))
      );
      foundHospitals.push(...missing.map((b) => ({ ...b })));
    }

    // Built-in data only when live data is unavailable (never invented points)
    if (foundHospitals.length === 0) {
      sourceLabel = "Local GIS";
      foundHospitals = BUILTIN_HOSPITALS.map((h) => ({ ...h }));
    }

    const all = foundHospitals
      .map((h) => ({ ...h, distance: haversineDistance(lat, lng, h.lat, h.lng) }))
      .filter((h) => h.distance <= maxRadius)
      .sort((x, y) => x.distance - y.distance)
      .slice(0, 270);

    await rankByRoadDistance(all);
    // A newer location was chosen while this one was loading
    if (seq !== state.loadSeq) return;

    state.loading = false;
    state.allHospitals = all;
    dom.dataSourceBadge.textContent = sourceLabel;
    await applyRadius();
  }

  // --------------------------------------------------------------------------
  // Render Map Markers & Sidebar Lists
  // --------------------------------------------------------------------------
  function renderHospitalMarkers() {
    hospitalLayer.clearLayers();
    markerMap.clear();

    // Ensure selectedHospital is included even if it came from a global search
    const allToRender = [...state.hospitals];
    if (
      state.selectedHospital &&
      !allToRender.some((h) => h.id === state.selectedHospital.id)
    ) {
      allToRender.push(state.selectedHospital);
    }

    allToRender.forEach((h) => {
      const isNearest = state.nearestHospital && h.id === state.nearestHospital.id;
      const isSelected = state.selectedHospital && h.id === state.selectedHospital.id;
      const variant = isSelected && !isNearest ? "selected" : isNearest ? "nearest" : "standard";

      const marker = L.marker([h.lat, h.lng], {
        icon: createHospitalIcon(variant),
        zIndexOffset: isNearest ? 700 : isSelected ? 650 : 500,
      });

      const popupHtml = `
        <div class="popup-title">${escapeHtml(h.name)}</div>
        <div class="popup-meta">
          ${isNearest ? "<strong>Nearest Hospital</strong> &bull; " : ""}
          ${distLabel(h)} away<br/>
          ${escapeHtml(h.address || "")}
          ${h.phone ? `<br/>Tel: ${escapeHtml(h.phone)}` : ""}
        </div>
        <button class="popup-btn" data-hospital-id="${escapeHtml(h.id)}">Get Directions</button>
      `;

      marker.bindPopup(popupHtml);
      marker.on("click", () => {
        selectHospital(h);
      });

      marker.addTo(hospitalLayer);
      markerMap.set(h.id, marker);
    });
  }

  // Delegate popup "Get Directions" clicks
  map.on("popupopen", (e) => {
    const popupEl = e.popup.getElement();
    if (!popupEl) return;
    const btn = popupEl.querySelector(".popup-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-hospital-id");
        const target =
          state.hospitals.find((h) => h.id === id) ||
          (state.selectedHospital && state.selectedHospital.id === id ? state.selectedHospital : null);
        if (target) {
          selectHospital(target);
          map.closePopup();
        }
      });
    }
  });

  function renderHospitalLists() {
    if (!state.nearestHospital) {
      dom.nearestHospitalContainer.innerHTML = `<div class="empty-state">No hospitals within ${state.searchRadius / 1000} km. Try increasing the radius.</div>`;
      dom.otherHospitalsList.innerHTML = "";
      dom.hospitalCountBadge.textContent = "0";
      return;
    }

    // Nearest Hospital Card
    dom.nearestHospitalContainer.innerHTML = buildHospitalCardHtml(state.nearestHospital, true);

    // Other Nearby Hospitals
    const others = state.hospitals.filter((h) => h.id !== state.nearestHospital.id);
    dom.hospitalCountBadge.textContent = String(others.length);

    if (others.length === 0) {
      dom.otherHospitalsList.innerHTML = `<div class="empty-state">No other hospitals found within ${state.searchRadius / 1000} km.</div>`;
    } else {
      dom.otherHospitalsList.innerHTML = others
        .map((h) => buildHospitalCardHtml(h, false))
        .join("");
    }

    // Bind click listeners on all cards
    document.querySelectorAll(".hospital-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-id");
        const target = state.hospitals.find((h) => h.id === id);
        if (target) selectHospital(target);
      });
    });
  }

  function buildHospitalCardHtml(h, isNearest) {
    const isSelected = state.selectedHospital && state.selectedHospital.id === h.id;
    return `
      <article class="hospital-card ${isNearest ? "nearest-card" : ""} ${isSelected ? "selected" : ""}" data-id="${escapeHtml(h.id)}">
        ${isNearest ? `<span class="nearest-pill">Nearest to You</span>` : ""}
        <div class="hospital-card-top">
          <h3 class="hospital-name">${escapeHtml(h.name)}</h3>
          <span class="dist-pill">${distLabel(h)}</span>
        </div>
        <p class="hospital-meta">${escapeHtml(h.address || "Medical Center")}</p>
        <div class="hospital-card-footer">
          <span class="tag-emergency">${h.emergency ? "24/7 Emergency" : "Hospital"}</span>
          <button type="button" class="card-route-btn">Directions</button>
        </div>
      </article>
    `;
  }

  async function selectHospital(hospital) {
    clearCustomDest();
    state.selectedHospital = hospital;
    renderHospitalMarkers();
    renderHospitalLists();
    await routeToHospital(hospital, true);
  }

  // --------------------------------------------------------------------------
  // Routing & Turn-by-Turn Directions (OSRM + Fallback)
  // --------------------------------------------------------------------------
  async function routeToHospital(hospital, openPopup = false) {
    stopNavigation(false);
    routeLayer.clearLayers();

    dom.directionsPanel.classList.remove("hidden");
    dom.routeTargetName.textContent = hospital.name;
    dom.routeDistance.textContent = "Calculating...";
    dom.routeDuration.textContent = "...";
    dom.directionsStepsList.innerHTML = `<li class="step-item"><span class="step-icon">&hellip;</span><div class="step-text">Calculating best route...</div></li>`;

    const start = state.userLocation;
    const end = { lat: hospital.lat, lng: hospital.lng };
    const profile = state.travelMode === "foot" ? "foot" : "driving";
    const mode = state.travelMode;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);

      const url = `${routingBase()}/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error("OSRM routing failed");
      const data = await res.json();
      if (!data.routes || data.routes.length === 0) throw new Error("No route found");

      const route = data.routes[0];
      const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      state.activeRouteCoords = latLngs;
      state.activeRouteMeta = {
        distance: route.distance,
        duration: route.duration,
      };

      drawRoutePolyline(latLngs);

      dom.routeDistance.textContent = formatDistance(route.distance);
      dom.routeDuration.textContent = formatDuration(route.duration);

      const rawSteps = route.legs?.[0]?.steps || [];
      state.activeRouteSteps = rawSteps.map((step, idx) => {
        const htmlText = formatManeuverText(step, hospital.name);
        const loc = step.maneuver?.location
          ? [step.maneuver.location[1], step.maneuver.location[0]]
          : idx === rawSteps.length - 1
          ? [end.lat, end.lng]
          : [start.lat, start.lng];
        return {
          index: idx,
          htmlText,
          plainText: stripHtml(htmlText),
          icon: getManeuverSymbol(step),
          distance: step.distance || 0,
          location: loc,
        };
      });

      renderDirectionSteps(state.activeRouteSteps, hospital.name);
    } catch {
      // Clean fallback direct GIS path if OSRM is unreachable
      const latLngs = [
        [start.lat, start.lng],
        [end.lat, end.lng],
      ];
      state.activeRouteCoords = latLngs;
      drawRoutePolyline(latLngs, true);

      const straightDist = haversineDistance(start.lat, start.lng, end.lat, end.lng);
      const speedMps = profile === "foot" ? 1.35 : 9.5; // ~5 km/h walk, ~34 km/h city drive
      const estDuration = straightDist / speedMps;
      state.activeRouteMeta = {
        distance: straightDist,
        duration: estDuration,
      };

      dom.routeDistance.textContent = `≈ ${formatDistance(straightDist)}`;
      dom.routeDuration.textContent = `≈ ${formatDuration(estDuration)}`;
      showToast("Routing server unavailable: showing a straight-line estimate only.", 5000);

      const dir = getBearingLabel(start.lat, start.lng, end.lat, end.lng);
      state.activeRouteSteps = [
        {
          index: 0,
          htmlText: `Head <strong>${dir}</strong> toward <strong>${escapeHtml(hospital.name)}</strong>`,
          plainText: `Head ${dir} toward ${hospital.name}`,
          icon: "&#8593;",
          distance: straightDist,
          location: [start.lat, start.lng],
        },
        {
          index: 1,
          htmlText: `Arrive at <strong>${escapeHtml(hospital.name)}</strong>`,
          plainText: `Arrive at ${hospital.name}`,
          icon: "&#9873;",
          distance: 0,
          location: [end.lat, end.lng],
        },
      ];
      renderDirectionSteps(state.activeRouteSteps, hospital.name);
    }

    fitActiveRoute();

    if (openPopup) {
      const marker = markerMap.get(hospital.id);
      if (marker) marker.openPopup();
    }
  }

  function drawRoutePolyline(latLngs, isFallback = false) {
    routeLayer.clearLayers();

    // Outer casing line for high-contrast Google Maps look
    L.polyline(latLngs, {
      color: "#1e40af",
      weight: 8,
      opacity: 0.35,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    // Main route line
    L.polyline(latLngs, {
      color: "#2563eb",
      weight: 5,
      opacity: 0.95,
      dashArray: isFallback ? "8, 8" : null,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);
  }

  function formatManeuverText(step, destinationName) {
    const m = step.maneuver || {};
    const type = m.type || "continue";
    const mod = m.modifier ? m.modifier.replace(/_/g, " ") : "";
    const road = step.name ? ` onto <strong>${escapeHtml(step.name)}</strong>` : "";

    switch (type) {
      case "depart":
        return `Head ${mod || "forward"}${road}`;
      case "arrive":
        return `Arrive at <strong>${escapeHtml(destinationName)}</strong>`;
      case "turn":
        return `Turn ${mod}${road}`;
      case "merge":
        return `Merge ${mod}${road}`;
      case "roundabout":
      case "rotary":
        return `Enter roundabout and take exit ${m.exit || 1}${road}`;
      case "fork":
        return `Keep ${mod} at the fork${road}`;
      case "end of road":
        return `At the end of the road, turn ${mod}${road}`;
      default:
        return `Continue ${mod}${road}`;
    }
  }

  function getManeuverSymbol(step) {
    const m = step.maneuver || {};
    if (m.type === "arrive") return "&#9873;";
    if (m.type === "roundabout" || m.type === "rotary") return "&#8635;";
    const mod = m.modifier || "";
    if (mod.includes("left")) return "&#8624;";
    if (mod.includes("right")) return "&#8625;";
    if (mod.includes("uturn")) return "&#8630;";
    return "&#8593;";
  }

  function renderDirectionSteps(steps, destinationName) {
    dom.stepsCountBadge.textContent = `${steps.length} steps`;
    if (steps.length === 0) {
      dom.directionsStepsList.innerHTML = `<li class="step-item"><span class="step-icon">&#9873;</span><div class="step-text">You are right next to ${escapeHtml(destinationName)}.</div></li>`;
      return;
    }

    dom.directionsStepsList.innerHTML = steps
      .map((step, idx) => {
        const distHtml =
          step.distance > 0 ? `<div class="step-dist">${formatDistance(step.distance)}</div>` : "";
        return `
          <li class="step-item" data-step-index="${idx}">
            <span class="step-icon" aria-hidden="true">${step.icon}</span>
            <div class="step-text">
              <div>${step.htmlText}</div>
              ${distHtml}
            </div>
          </li>
        `;
      })
      .join("");
  }

  function fitActiveRoute() {
    if (state.activeRouteCoords.length >= 2) {
      const bounds = L.latLngBounds(state.activeRouteCoords);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
    }
  }

  // --------------------------------------------------------------------------
  // Live Turn-by-Turn Road Navigation Mode (Zoom-In + Camera Follow + HUD)
  // --------------------------------------------------------------------------
  function buildDenseRoadPath(coords, spacingMeters = 14) {
    const points = [coords[0]];
    const cumDist = [0];
    let total = 0;

    for (let i = 0; i < coords.length - 1; i++) {
      const [lat1, lng1] = coords[i];
      const [lat2, lng2] = coords[i + 1];
      const segDist = haversineDistance(lat1, lng1, lat2, lng2);
      const subSteps = Math.max(1, Math.ceil(segDist / spacingMeters));

      for (let s = 1; s <= subSteps; s++) {
        const t = s / subSteps;
        const pLat = lat1 + (lat2 - lat1) * t;
        const pLng = lng1 + (lng2 - lng1) * t;
        const prev = points[points.length - 1];
        total += haversineDistance(prev[0], prev[1], pLat, pLng);
        points.push([pLat, pLng]);
        cumDist.push(total);
      }
    }

    return { points, cumDist, total };
  }

  function speakInstruction(text) {
    if (!state.nav.voiceEnabled || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.05;
      utter.lang = "en-US";
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }

  function toggleNavigation() {
    if (state.nav.active) {
      stopNavigation(true);
    } else {
      startNavigation();
    }
  }

  function startNavigation() {
    if (state.activeRouteCoords.length < 2 || !state.selectedHospital) {
      showToast("Select a hospital first to start navigation.");
      return;
    }

    stopNavigation(false);
    map.closePopup();

    const nav = state.nav;
    nav.active = true;
    nav.followCamera = true;
    nav.currentPathIdx = 0;
    nav.currentStepIdx = 0;
    nav.lastSpokenStepIdx = -1;

    // Build smooth road path points
    const dense = buildDenseRoadPath(state.activeRouteCoords, 14);
    nav.pathPoints = dense.points;
    nav.pathCumDist = dense.cumDist;
    nav.totalPathDist = Math.max(1, dense.total);

    // Pre-map each OSRM maneuver step to its closest index along the dense path
    let searchStart = 0;
    state.activeRouteSteps.forEach((step, idx) => {
      if (idx === state.activeRouteSteps.length - 1) {
        step.pathIdx = nav.pathPoints.length - 1;
        return;
      }
      let bestIdx = searchStart;
      let bestDist = Infinity;
      for (let i = searchStart; i < nav.pathPoints.length; i++) {
        const d = haversineDistance(
          step.location[0],
          step.location[1],
          nav.pathPoints[i][0],
          nav.pathPoints[i][1]
        );
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      step.pathIdx = bestIdx;
      searchStart = bestIdx;
    });

    // Update UI to Navigation Mode
    dom.startNavBtn.classList.add("navigating");
    dom.startNavBtn.innerHTML = "&#9632; Stop";
    dom.navTopHud.classList.remove("hidden");
    dom.navBottomHud.classList.remove("hidden");
    dom.navFollowBtn.classList.add("hidden");
    dom.navDestinationLabel.textContent = state.selectedHospital.name;
    if (dom.mapLegend) dom.mapLegend.classList.add("hidden");
    updateNavSourceButtonUI();

    // Draw dynamic traveled (gray) + remaining (blue) road polylines
    routeLayer.clearLayers();
    nav.traveledLine = L.polyline([nav.pathPoints[0]], {
      color: "#94a3b8",
      weight: 6,
      opacity: 0.75,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    nav.remainingCasing = L.polyline(nav.pathPoints, {
      color: "#1e40af",
      weight: 9,
      opacity: 0.35,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    nav.remainingLine = L.polyline(nav.pathPoints, {
      color: "#2563eb",
      weight: 6,
      opacity: 0.98,
      lineCap: "round",
      lineJoin: "round",
    }).addTo(routeLayer);

    // Place directional navigation arrow on the user's starting position
    const p0 = nav.pathPoints[0];
    const p1 = nav.pathPoints[Math.min(2, nav.pathPoints.length - 1)];
    const initialBearing = computeBearingDegrees(p0[0], p0[1], p1[0], p1[1]);
    nav.marker = L.marker(p0, {
      icon: createNavArrowIcon(initialBearing),
      zIndexOffset: 1200,
      draggable: true,
    }).addTo(routeLayer);
    nav.marker.on("dragend", (e) => {
      const p = e.target.getLatLng();
      moveManual(p.lat, p.lng);
    });
    updateNavSourceButtonUI();

    // Zoom closely onto the user to start road navigation!
    map.flyTo(p0, 17, { duration: 0.9, easeLinearity: 0.35 });

    updateNavigationAtPathIndex(0, initialBearing, true);

    if (nav.source === "gps") {
      startGpsNavWatch();
    } else if (nav.source === "sim") {
      startSimNavLoop();
    }
  }

  function startSimNavLoop() {
    clearNavTrackers();
    const nav = state.nav;
    // Wait briefly for the initial zoom-in flyTo animation, then drive smoothly along the road
    setTimeout(() => {
      if (!nav.active || nav.source !== "sim") return;
      const stepMs = state.travelMode === "foot" ? 160 : 95;
      nav.timer = setInterval(() => {
        if (!nav.active) return;
        nav.currentPathIdx += 1;
        if (nav.currentPathIdx >= nav.pathPoints.length - 1) {
          const lastIdx = nav.pathPoints.length - 1;
          const prev = nav.pathPoints[Math.max(0, lastIdx - 1)];
          const curr = nav.pathPoints[lastIdx];
          const bearing = computeBearingDegrees(prev[0], prev[1], curr[0], curr[1]);
          updateNavigationAtPathIndex(lastIdx, bearing, false);
          clearNavTrackers();
          showToast(`You have arrived at ${state.selectedHospital.name}!`, 4500);
          speakInstruction(`You have arrived at ${state.selectedHospital.name}`);
          return;
        }
        const curr = nav.pathPoints[nav.currentPathIdx];
        const next = nav.pathPoints[Math.min(nav.currentPathIdx + 1, nav.pathPoints.length - 1)];
        const bearing = computeBearingDegrees(curr[0], curr[1], next[0], next[1]);
        updateNavigationAtPathIndex(nav.currentPathIdx, bearing, false);
      }, stepMs);
    }, 850);
  }

  function startGpsNavWatch() {
    clearNavTrackers();
    if (!navigator.geolocation) {
      showToast("Live GPS is unavailable in this browser. Switching back to Road Sim.");
      state.nav.source = "sim";
      updateNavSourceButtonUI();
      startSimNavLoop();
      return;
    }

    showToast("Live GPS: checking your position...");
    let onRoute = false;
    state.nav.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!state.nav.active || state.nav.source !== "gps") return;
        const { latitude, longitude, heading } = pos.coords;

        // Snap to closest point on the route to update remaining road & steps
        let bestIdx = state.nav.currentPathIdx;
        let bestDist = Infinity;
        for (let i = 0; i < state.nav.pathPoints.length; i++) {
          const d = haversineDistance(
            latitude,
            longitude,
            state.nav.pathPoints[i][0],
            state.nav.pathPoints[i][1]
          );
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }

        const next = state.nav.pathPoints[Math.min(bestIdx + 1, state.nav.pathPoints.length - 1)];
        const computedBearing =
          Number.isFinite(heading) && heading !== null
            ? heading
            : computeBearingDegrees(latitude, longitude, next[0], next[1]);

        // Device is not on this route (e.g. the start was picked on the map):
        // keep the chosen start point and simulate instead of jumping away
        if (!onRoute && bestDist > 300) {
          showToast("You are not on this route. Switched to Manual mode from your selected point.", 5000);
          clearNavTrackers();
          state.nav.source = "manual";
          updateNavSourceButtonUI();
          return;
        }
        onRoute = true;

        state.nav.currentPathIdx = bestIdx;
        updateNavigationAtPathIndex(bestIdx, computedBearing, false, [latitude, longitude]);
      },
      () => {
        showToast("GPS signal unavailable. Using Road Simulation instead.");
        state.nav.source = "sim";
        updateNavSourceButtonUI();
        startSimNavLoop();
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 8000 }
    );
  }

  function updateNavigationAtPathIndex(pathIdx, bearingDeg, isInitial, overrideLatLng = null) {
    const nav = state.nav;
    const pos = overrideLatLng || nav.pathPoints[pathIdx];

    // Move & rotate the directional navigation arrow
    if (nav.marker) {
      nav.marker.setLatLng(pos);
      const puck = nav.marker.getElement()?.querySelector(".nav-arrow-puck");
      if (puck) {
        puck.style.transform = `rotate(${Math.round(bearingDeg)}deg)`;
      } else {
        nav.marker.setIcon(createNavArrowIcon(bearingDeg));
      }
    }

    // Update traveled vs remaining route polylines
    if (nav.traveledLine) {
      nav.traveledLine.setLatLngs(nav.pathPoints.slice(0, pathIdx + 1));
    }
    const remainingPts = nav.pathPoints.slice(pathIdx);
    if (nav.remainingCasing) nav.remainingCasing.setLatLngs(remainingPts);
    if (nav.remainingLine) nav.remainingLine.setLatLngs(remainingPts);

    // Follow camera smoothly along the road (unless user panned away)
    if (nav.followCamera && !isInitial) {
      map.panTo(pos, { animate: true, duration: 0.25, noMoveStart: true });
    }

    // Update remaining distance, ETA, and progress bar
    const traveledDist = nav.pathCumDist[pathIdx] || 0;
    const fractionDone = Math.min(1, traveledDist / nav.totalPathDist);
    const totalMetaDist = state.activeRouteMeta.distance || nav.totalPathDist;
    const totalMetaDur = state.activeRouteMeta.duration || 60;
    const remainingDist = Math.max(0, totalMetaDist * (1 - fractionDone));
    const remainingDur = Math.max(0, totalMetaDur * (1 - fractionDone));

    dom.navProgressBar.style.width = `${(fractionDone * 100).toFixed(1)}%`;
    dom.navRemainingDist.textContent =
      remainingDist < 20 ? "Arrived" : formatDistance(remainingDist);
    dom.navRemainingTime.textContent =
      remainingDist < 20 ? "Arrived" : formatDuration(remainingDur);

    // Determine active / upcoming turn-by-turn step
    const steps = state.activeRouteSteps;
    if (steps.length > 0) {
      let upcomingIdx = steps.length - 1;
      for (let i = 0; i < steps.length; i++) {
        if ((steps[i].pathIdx ?? 0) > pathIdx) {
          upcomingIdx = i;
          break;
        }
      }

      // Show current maneuver on initial start, then upcoming maneuver
      const displayIdx = pathIdx === 0 ? 0 : upcomingIdx;
      const step = steps[displayIdx];
      nav.currentStepIdx = displayIdx;

      const stepPathDist = nav.pathCumDist[step.pathIdx ?? pathIdx] ?? traveledDist;
      const distToStep = Math.max(0, stepPathDist - traveledDist);

      dom.navManeuverIcon.innerHTML = step.icon;
      dom.navInstruction.innerHTML = step.htmlText;
      dom.navNextDist.textContent =
        displayIdx === steps.length - 1 && distToStep < 25
          ? "Arriving now"
          : distToStep < 15
          ? "Now"
          : `In ${formatDistance(distToStep)}`;

      // Highlight current step in sidebar list
      dom.directionsStepsList.querySelectorAll(".step-item").forEach((el, idx) => {
        el.classList.toggle("active-step", idx === displayIdx);
      });

      // Speak new turn instruction once
      if (displayIdx !== nav.lastSpokenStepIdx) {
        nav.lastSpokenStepIdx = displayIdx;
        speakInstruction(step.plainText);
      }
    }
  }

  function clearNavTrackers() {
    if (state.nav.timer) {
      clearInterval(state.nav.timer);
      state.nav.timer = null;
    }
    if (state.nav.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(state.nav.watchId);
      state.nav.watchId = null;
    }
  }

  function stopNavigation(restoreOverview = true) {
    const wasActive = state.nav.active;
    clearNavTrackers();
    state.nav.active = false;
    state.nav.marker = null;
    if (map.keyboard) map.keyboard.enable();
    state.nav.traveledLine = null;
    state.nav.remainingCasing = null;
    state.nav.remainingLine = null;

    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    dom.startNavBtn.classList.remove("navigating");
    dom.startNavBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" />
      </svg>
      Start
    `;
    dom.navTopHud.classList.add("hidden");
    dom.navBottomHud.classList.add("hidden");
    dom.navFollowBtn.classList.add("hidden");
    if (dom.mapLegend) dom.mapLegend.classList.remove("hidden");

    dom.directionsStepsList.querySelectorAll(".step-item.active-step").forEach((el) => {
      el.classList.remove("active-step");
    });

    if (wasActive && restoreOverview && state.activeRouteCoords.length >= 2) {
      drawRoutePolyline(state.activeRouteCoords, false);
      fitActiveRoute();
      showToast("Navigation ended.");
    }
  }

  function updateNavSourceButtonUI() {
    const isGps = state.nav.source === "gps";
    const isManual = state.nav.source === "manual";
    dom.navSourceToggleBtn.textContent = isGps ? "Live GPS" : isManual ? "Manual" : "Road Sim";
    document.getElementById("navBackBtn").classList.toggle("hidden", !isManual);
    document.getElementById("navFwdBtn").classList.toggle("hidden", !isManual);
    const drag = state.nav.marker?.dragging;
    if (drag) isManual ? drag.enable() : drag.disable();
    if (map.keyboard) isManual && state.nav.active ? map.keyboard.disable() : map.keyboard.enable();
    dom.navSourceToggleBtn.classList.toggle("gps-active", isGps);
  }

  // --------------------------------------------------------------------------
  // Search Any Hospital by Name (Local + Live Nominatim GIS Search)
  // --------------------------------------------------------------------------
  function getSearchPool() {
    const mapByName = new Map();
    const { lat, lng } = state.userLocation;

    [...state.hospitals, ...BUILTIN_HOSPITALS].forEach((h) => {
      const key = h.name.toLowerCase();
      if (!mapByName.has(key)) {
        mapByName.set(key, {
          ...h,
          distance: haversineDistance(lat, lng, h.lat, h.lng),
        });
      }
    });

    return Array.from(mapByName.values()).sort((a, b) => a.distance - b.distance);
  }

  function handleSearchInput() {
    const query = dom.searchInput.value.trim();
    dom.clearSearchBtn.classList.toggle("hidden", query.length === 0);

    if (query.length < 1) {
      dom.searchDropdown.classList.add("hidden");
      return;
    }

    const qLower = query.toLowerCase();
    const localMatches = getSearchPool()
      .filter((h) => h.name.toLowerCase().includes(qLower) || (h.address || "").toLowerCase().includes(qLower))
      .slice(0, 6);

    renderSearchDropdown(localMatches, query);
  }

  function renderSearchDropdown(matches, rawQuery) {
    const itemsHtml = matches
      .map(
        (h) => `
        <button type="button" class="search-item" data-local-id="${escapeHtml(h.id)}">
          <div>
            <div class="search-item-name">${escapeHtml(h.name)}</div>
            <div class="search-item-sub">${escapeHtml(h.address || "Hospital")}</div>
          </div>
          <span class="search-item-dist">${formatDistance(h.distance)}</span>
        </button>
      `
      )
      .join("");

    const onlineSearchBtn = `
      <button type="button" class="search-item" id="remoteSearchAction">
        <div>
          <div class="search-item-name">Search map for "${escapeHtml(rawQuery)}"</div>
          <div class="search-item-sub">Find any hospital on OpenStreetMap</div>
        </div>
        <span class="search-item-dist">GIS &rarr;</span>
      </button>
    `;

    dom.searchDropdown.innerHTML = itemsHtml + onlineSearchBtn;
    dom.searchDropdown.classList.remove("hidden");

    // Bind local match clicks
    dom.searchDropdown.querySelectorAll("[data-local-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-local-id");
        const found = getSearchPool().find((h) => h.id === id);
        if (found) {
          dom.searchInput.value = found.name;
          dom.searchDropdown.classList.add("hidden");
          focusSearchedHospital(found);
        }
      });
    });

    // Bind online search click
    const remoteBtn = document.getElementById("remoteSearchAction");
    if (remoteBtn) {
      remoteBtn.addEventListener("click", () => {
        searchHospitalOnline(rawQuery);
      });
    }
  }

  async function searchHospitalOnline(query) {
    const trimmed = query.trim();
    if (!trimmed) return;

    dom.searchDropdown.classList.add("hidden");

    // First check exact/strong local match
    const localMatch = getSearchPool().find((h) =>
      h.name.toLowerCase().includes(trimmed.toLowerCase())
    );

    showToast(`Searching GIS map for "${trimmed}"...`);

    try {
      const { lat, lng } = state.userLocation;
      const viewbox = `${lng - 0.6},${lat + 0.6},${lng + 0.6},${lat - 0.6}`;
      const qTerm = /hospital|clinic|medical|مستشفى/i.test(trimmed)
        ? trimmed
        : `${trimmed} hospital`;

      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        qTerm
      )}&limit=5&viewbox=${viewbox}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("Nominatim search failed");

      const results = await res.json();
      if (results.length > 0) {
        const best = results[0];
        const hLat = parseFloat(best.lat);
        const hLng = parseFloat(best.lon);
        const found = {
          id: `search-${best.place_id}`,
          name: best.name || best.display_name.split(",")[0],
          lat: hLat,
          lng: hLng,
          address: best.display_name,
          emergency: true,
          phone: "",
          distance: haversineDistance(lat, lng, hLat, hLng),
        };
        focusSearchedHospital(found);
        showToast(`Showing "${found.name}"`);
        return;
      }
    } catch {
      // Fallback to local match below
    }

    if (localMatch) {
      focusSearchedHospital(localMatch);
      showToast(`Showing "${localMatch.name}"`);
    } else {
      showToast(`No hospital named "${trimmed}" was found. Try a different spelling.`);
    }
  }

  async function focusSearchedHospital(hospital) {
    clearCustomDest();
    // Add to state.hospitals if not present so it remains visible
    if (!state.hospitals.some((h) => h.id === hospital.id)) {
      // Outside the radius: route to it without adding it to the nearby list
      await rankByRoadDistance([hospital]);
    }
    await selectHospital(hospital);
  }

  // --------------------------------------------------------------------------
  // Pick-Location-on-Map Mode
  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // Custom destination & manual movement (no GPS needed)
  // --------------------------------------------------------------------------
  const destLayer = L.layerGroup().addTo(map);

  function clearCustomDest() {
    state.customDest = null;
    destLayer.clearLayers();
  }

  function setDestPickMode(enabled) {
    state.pickDest = enabled;
    document.getElementById("setDestBtn").classList.toggle("active", enabled);
    dom.mapEl.classList.toggle("pick-cursor", enabled);
  }

  async function setDestination(lat, lng) {
    state.customDest = { id: "custom-dest", name: "Selected destination", lat, lng };
    state.selectedHospital = state.customDest;
    destLayer.clearLayers();
    L.marker([lat, lng]).bindPopup("Selected destination").addTo(destLayer);
    await routeToHospital(state.customDest, false);
    showToast("Route ready. Press Start, then choose Road Sim or Manual.");
  }

  function nearestPathPoint(lat, lng) {
    let idx = 0;
    let dist = Infinity;
    state.nav.pathPoints.forEach((p, i) => {
      const d = haversineDistance(lat, lng, p[0], p[1]);
      if (d < dist) {
        dist = d;
        idx = i;
      }
    });
    return { idx, dist };
  }

  function showPathIndex(idx) {
    const pts = state.nav.pathPoints;
    const last = pts.length - 1;
    const from = pts[Math.min(idx, last - 1)];
    const to = pts[Math.min(idx + 1, last)];
    state.nav.currentPathIdx = idx;
    updateNavigationAtPathIndex(idx, computeBearingDegrees(from[0], from[1], to[0], to[1]), false);
    if (idx === last) showToast("You have arrived at your destination!");
  }

  function stepManual(delta) {
    const nav = state.nav;
    if (!nav.active || nav.source !== "manual") return;
    showPathIndex(Math.max(0, Math.min(nav.pathPoints.length - 1, nav.currentPathIdx + delta)));
  }

  // Move anywhere: stay on the route if close to it, otherwise re-route from there
  async function moveManual(lat, lng) {
    const { idx, dist } = nearestPathPoint(lat, lng);
    if (dist <= 60) {
      showPathIndex(idx);
      return;
    }
    showToast("Off route: calculating a new route from here...");
    const savedStart = state.userLocation;
    state.userLocation = { lat, lng };
    const pending = routeToHospital(state.selectedHospital, false);
    state.userLocation = savedStart;
    await pending;
    startNavigation();
  }

  document.getElementById("setDestBtn").addEventListener("click", () => {
    setPickMode(false);
    setDestPickMode(!state.pickDest);
    if (state.pickDest) showToast("Tap the map to choose your destination.");
  });
  document.getElementById("navBackBtn").addEventListener("click", () => stepManual(-3));
  document.getElementById("navFwdBtn").addEventListener("click", () => stepManual(3));
  document.addEventListener("keydown", (e) => {
    if (!state.nav.active || state.nav.source !== "manual" || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") stepManual(3);
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") stepManual(-3);
    else return;
    e.preventDefault();
  });

  function setPickMode(enabled) {
    if (enabled) setDestPickMode(false);
    state.pickMode = enabled;
    dom.pickModeBanner.classList.toggle("hidden", !enabled);
    dom.pickLocationBtn.classList.toggle("active", enabled);
    dom.mapEl.classList.toggle("pick-cursor", enabled);
  }

  map.on("click", (e) => {
    if (state.pickDest) {
      setDestPickMode(false);
      setDestination(e.latlng.lat, e.latlng.lng);
      return;
    }
    if (!state.pickMode) {
      if (state.nav.active && state.nav.source === "manual") moveManual(e.latlng.lat, e.latlng.lng);
      return;
    }
    setPickMode(false);
    showToast("Location updated! Recalculating nearest hospitals...");
    setUserLocation(e.latlng.lat, e.latlng.lng);
  });

  // Right-click shortcut anywhere on the map to relocate immediately
  map.on("contextmenu", (e) => {
    showToast("Location moved to clicked point!");
    setUserLocation(e.latlng.lat, e.latlng.lng);
  });

  // --------------------------------------------------------------------------
  // UI Event Listeners
  // --------------------------------------------------------------------------
  dom.toggleSidebarBtn.addEventListener("click", () => {
    dom.sidebar.classList.add("collapsed");
    dom.openSidebarBtn.classList.remove("hidden");
    setTimeout(() => map.invalidateSize(), 260);
  });

  dom.openSidebarBtn.addEventListener("click", () => {
    dom.sidebar.classList.remove("collapsed");
    dom.openSidebarBtn.classList.add("hidden");
    setTimeout(() => map.invalidateSize(), 260);
  });

  dom.searchInput.addEventListener("input", handleSearchInput);

  dom.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    searchHospitalOnline(dom.searchInput.value);
  });

  dom.clearSearchBtn.addEventListener("click", () => {
    dom.searchInput.value = "";
    dom.clearSearchBtn.classList.add("hidden");
    dom.searchDropdown.classList.add("hidden");
    dom.searchInput.focus();
  });

  // Close dropdown when clicking outside
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-section")) {
      dom.searchDropdown.classList.add("hidden");
    }
    if (!e.target.closest(".layer-switcher")) {
      dom.layerMenu.classList.add("hidden");
    }
  });

  dom.radiusSelect.addEventListener("change", () => {
    state.searchRadius = Number(dom.radiusSelect.value);
    state.radiusCircle?.setRadius(state.searchRadius);
    if (!state.loading) applyRadius();
  });

  dom.useGpsBtn.addEventListener("click", () => detectGpsLocation(false));

  dom.pickLocationBtn.addEventListener("click", () => setPickMode(!state.pickMode));
  dom.cancelPickBtn.addEventListener("click", () => setPickMode(false));

  dom.modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      dom.modeButtons.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.travelMode = btn.dataset.mode;
      if (!state.loading) rankByRoadDistance().then(applyRadius);
      if (state.selectedHospital) {
        routeToHospital(state.selectedHospital, false);
      }
    });
  });

  dom.toggleStepsBtn.addEventListener("click", () => {
    const isHidden = dom.directionsStepsList.classList.toggle("hidden");
    dom.toggleStepsBtn.setAttribute("aria-expanded", String(!isHidden));
  });

  dom.startNavBtn.addEventListener("click", toggleNavigation);
  dom.stopNavBtn.addEventListener("click", () => stopNavigation(true));

  dom.navVoiceBtn.addEventListener("click", () => {
    state.nav.voiceEnabled = !state.nav.voiceEnabled;
    dom.navVoiceBtn.innerHTML = state.nav.voiceEnabled ? "&#128266;" : "&#128263;";
    showToast(state.nav.voiceEnabled ? "Voice guidance ON" : "Voice guidance muted");
  });

  dom.navSourceToggleBtn.addEventListener("click", () => {
    if (!state.nav.active) return;
    state.nav.source = { sim: "manual", manual: "gps", gps: "sim" }[state.nav.source];
    clearNavTrackers();
    updateNavSourceButtonUI();
    if (state.nav.source === "gps") {
      startGpsNavWatch();
    } else if (state.nav.source === "manual") {
      showToast("Manual mode: drag the arrow, tap the map, or use the Move buttons / arrow keys.", 6000);
    } else {
      showToast("Switched to Road Simulation mode.");
      startSimNavLoop();
    }
  });

  dom.navFollowBtn.addEventListener("click", () => {
    if (!state.nav.active) return;
    state.nav.followCamera = true;
    dom.navFollowBtn.classList.add("hidden");
    const pos = state.nav.marker?.getLatLng();
    if (pos) {
      map.flyTo(pos, 17, { duration: 0.5 });
    }
  });

  // Pause auto-follow if the user drags the map during live navigation
  map.on("dragstart", () => {
    if (state.nav.active && state.nav.followCamera) {
      state.nav.followCamera = false;
      dom.navFollowBtn.classList.remove("hidden");
    }
  });

  dom.recenterBtn.addEventListener("click", () => {
    map.setView([state.userLocation.lat, state.userLocation.lng], 15, { animate: true });
  });

  dom.fitRouteBtn.addEventListener("click", fitActiveRoute);

  dom.layerMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dom.layerMenu.classList.toggle("hidden");
  });

  dom.layerOptions.forEach((opt) => {
    opt.addEventListener("click", () => {
      const key = opt.dataset.layer;
      if (!tileLayers[key]) return;
      map.removeLayer(currentTileLayer);
      currentTileLayer = tileLayers[key];
      currentTileLayer.addTo(map);
      dom.layerOptions.forEach((o) => o.classList.remove("active"));
      opt.classList.add("active");
      dom.layerMenu.classList.add("hidden");
    });
  });

  // --------------------------------------------------------------------------
  // Boot Application
  // --------------------------------------------------------------------------
  setUserLocation(state.userLocation.lat, state.userLocation.lng);
})();
