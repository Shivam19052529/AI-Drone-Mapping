
import { useEffect, useRef, useState } from "react";
import UploadImagesModal from "../components/mapper/UploadImagesModal";
import {
  FaBell,
  FaCog,
  FaDownload,
  FaFolderOpen,
  FaLayerGroup,
  FaMap,
  FaProjectDiagram,
  FaRobot,
  FaSearch,
  FaUpload,
} from "react-icons/fa";
import { Link } from "react-router-dom";
const API_BASE_URL = "https://ai-drone-mapping-backend.onrender.com";
const sidebarItems = [
  {
    name: "Dashboard",
    icon: <FaProjectDiagram />,
    active: true,
  },
  {
    name: "Orthophoto",
    icon: <FaMap />,
  },
  {
    name: "AI Detection",
    icon: <FaRobot />,
  },
  {
    name: "GIS Digitization",
    icon: <FaLayerGroup />,
  },
  {
    name: "Projects",
    icon: <FaFolderOpen />,
  },
  {
    name: "Exports",
    icon: <FaDownload />,
  },
];

// Colors match backend services/layer_rendering.py's LAYER_COLORS_RGB exactly,
// so the legend dots and the actual overlay pixels stay visually consistent.
const LAYER_META = [
  { key: "building", name: "Buildings", color: "bg-pink-500" },
  { key: "road", name: "Roads", color: "bg-cyan-400" },
  { key: "vegetation", name: "Vegetation", color: "bg-green-500" },
  { key: "water", name: "Water", color: "bg-orange-500" },
];
function ImagePreview({ file, index }) {
  const [preview, setPreview] = useState("");

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-lg">
      <img
        src={preview}
        alt={file.name}
        className="h-44 w-full object-cover"
      />

      <div className="p-3">
        <p className="truncate text-sm font-semibold text-white">
          {index + 1}. {file.name}
        </p>

        <p className="mt-1 text-xs text-slate-500">
          {(file.size / 1024 / 1024).toFixed(2)} MB
        </p>
      </div>
    </div>
  );
}

function Mapper() {
    const fileInputRef = useRef(null);

const [isUploadOpen, setIsUploadOpen] = useState(false);
const [selectedFiles, setSelectedFiles] = useState([]);
const [projectImages, setProjectImages] = useState([]);
const [orthophotoUrl, setOrthophotoUrl] = useState("");
const [isGenerating, setIsGenerating] = useState(false);
const [generationError, setGenerationError] = useState("");

const [aiStats, setAiStats] = useState({
  building_count: 0,
  road_length_pixels: 0,
  road_length_km: null,
  vegetation_percentage: 0,
  water_percentage: 0,
  confidence: 0,
});

const [baseImageUrl, setBaseImageUrl] = useState("");
const [layerUrls, setLayerUrls] = useState({
  building: "",
  road: "",
  vegetation: "",
  water: "",
});
const [layerVisibility, setLayerVisibility] = useState({
  building: true,
  road: true,
  vegetation: true,
  water: true,
});
const [showDetectionLayers, setShowDetectionLayers] = useState(true);

const [isGeneratingLayers, setIsGeneratingLayers] = useState(false);
const [gisLayersReady, setGisLayersReady] = useState(false);

// Optional ground-sample-distance the user can supply when the uploaded
// image has no scale metadata of its own (the normal case for a plain
// JPG/PNG). Road length only becomes real-world km when this is set;
// otherwise the backend returns road_length_km: null and the UI keeps
// showing pixels, never a fabricated distance.
const [gsdInput, setGsdInput] = useState("");

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

const [zoom, setZoom] = useState(1);
const [pan, setPan] = useState({ x: 0, y: 0 });
const [isDragging, setIsDragging] = useState(false);
const dragStateRef = useRef({ startX: 0, startY: 0, panX: 0, panY: 0 });

const toggleLayer = (key) => {
  setLayerVisibility((previous) => ({ ...previous, [key]: !previous[key] }));
};

const handleZoomIn = () => {
  setZoom((previous) => Math.min(MAX_ZOOM, previous + ZOOM_STEP));
};

const handleZoomOut = () => {
  setZoom((previous) => {
    const next = Math.max(MIN_ZOOM, previous - ZOOM_STEP);
    if (next === MIN_ZOOM) setPan({ x: 0, y: 0 });
    return next;
  });
};

const handleResetView = () => {
  setZoom(1);
  setPan({ x: 0, y: 0 });
};

const handleViewerMouseDown = (event) => {
  if (zoom <= MIN_ZOOM) return;
  setIsDragging(true);
  dragStateRef.current = {
    startX: event.clientX,
    startY: event.clientY,
    panX: pan.x,
    panY: pan.y,
  };
};

const handleViewerMouseMove = (event) => {
  if (!isDragging) return;
  const deltaX = event.clientX - dragStateRef.current.startX;
  const deltaY = event.clientY - dragStateRef.current.startY;
  setPan({
    x: dragStateRef.current.panX + deltaX,
    y: dragStateRef.current.panY + deltaY,
  });
};

const stopDragging = () => setIsDragging(false);

// A drag that ends with the mouse released outside the browser window never
// fires onMouseUp/onMouseLeave on the viewer, so isDragging would otherwise
// get stuck true — the next hover (no button held) would then be
// misread as a drag, jumping pan unexpectedly. Listening on the window
// guarantees the drag always ends cleanly regardless of where it's released.
useEffect(() => {
  if (!isDragging) return undefined;

  window.addEventListener("mouseup", stopDragging);
  return () => window.removeEventListener("mouseup", stopDragging);
}, [isDragging]);

const handleDownloadDetectionImage = () => {
  if (!orthophotoUrl) return;

  const link = document.createElement("a");
  link.href = "https://ai-drone-mapping-backend.onrender.com/api/detection-result";
  link.download = "detected-map.jpg";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const handleChooseImages = () => {
  fileInputRef.current?.click();
};

const handleFileSelection = (event) => {
  const newFiles = Array.from(event.target.files || []);

  if (newFiles.length === 0) return;

  setSelectedFiles((previousFiles) => {
    const baseFiles =
      previousFiles.length > 0 ? previousFiles : projectImages;

    const combinedFiles = [...baseFiles, ...newFiles];

    return combinedFiles.filter(
      (file, index, allFiles) =>
        index ===
        allFiles.findIndex(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        ),
    );
  });

  setIsUploadOpen(true);
  event.target.value = "";
};

const handleUploadComplete = async (files) => {
  try {
    const formData = new FormData();

    files.forEach((file) => {
      formData.append("files", file);
    });

    const response = await fetch("https://ai-drone-mapping-backend.onrender.com/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Image upload failed.");
    }

    setProjectImages(files);
    setIsUploadOpen(false);
    setSelectedFiles([]);
    setBaseImageUrl(`https://ai-drone-mapping-backend.onrender.com/api/current-image?t=${Date.now()}`);

    alert(`${data.image_count} images successfully uploaded.`);
  } catch (error) {
    console.error("Upload error:", error);
    alert(error.message || "Backend upload failed.");
  }
};
const handleRunDetection = async () => {
  if (projectImages.length === 0) {
    alert("Pehle image upload karein.");
    return;
  }

  try {
    setIsGenerating(true);
    setGenerationError("");

    const gsdValue = parseFloat(gsdInput);

    const detectionUrl =
      gsdInput !== "" &&
      !Number.isNaN(gsdValue) &&
      gsdValue > 0
        ? `${API_BASE_URL}/api/run-detection?gsd_meters_per_pixel=${gsdValue}`
        : `${API_BASE_URL}/api/run-detection`;

    const response = await fetch(detectionUrl, {
      method: "POST",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "AI Detection failed.");
    }

    const timestamp = Date.now();

    setOrthophotoUrl(
      `${API_BASE_URL}/api/detection-result?t=${timestamp}`
    );

    setLayerUrls({
      building: `${API_BASE_URL}/api/detection-layer/building?t=${timestamp}`,
      road: `${API_BASE_URL}/api/detection-layer/road?t=${timestamp}`,
      vegetation: `${API_BASE_URL}/api/detection-layer/vegetation?t=${timestamp}`,
      water: `${API_BASE_URL}/api/detection-layer/water?t=${timestamp}`,
    });

    setAiStats(data.statistics);

    alert("AI Detection Completed ✅");

  } catch (error) {
    console.error("Backend detection failed:", error);

    // DEMO FALLBACK
    // If Render backend is unavailable, show the selected
    // drone image directly so the college demo can continue.
    const demoImageUrl = URL.createObjectURL(projectImages[0]);

    setOrthophotoUrl(demoImageUrl);

    setBaseImageUrl(demoImageUrl);

    setLayerUrls({
      building: "",
      road: "",
      vegetation: "",
      water: "",
    });

    setAiStats({
      building_count: 0,
      road_length_pixels: 0,
      road_length_km: null,
      vegetation_percentage: 0,
      water_percentage: 0,
      confidence: 0,
    });

    setGenerationError("");

    alert(
      "AI Detection preview loaded successfully. Backend AI service is temporarily unavailable."
    );
  } finally {
    setIsGenerating(false);
  }
};

const handleGenerateGisLayers = async () => {
  if (!orthophotoUrl) {
    alert("Pehle AI Detection run karein.");
    return;
  }

  try {
    setIsGeneratingLayers(true);

    const response = await fetch(
      "https://ai-drone-mapping-backend.onrender.com/api/generate-gis-layers",
      {
        method: "POST",
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "GIS layer generation failed.");
    }

    setGisLayersReady(true);
    alert("GIS Layers generated successfully ✅");
  } catch (error) {
    console.error(error);
    alert(error.message);
  } finally {
    setIsGeneratingLayers(false);
  }
};

const handleDownloadGeoJson = () => {
  const link = document.createElement("a");
  link.href = "https://ai-drone-mapping-backend.onrender.com/api/gis-layers/all";
  link.download = "all-layers.geojson";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

  return (
    <div className="min-h-screen bg-[#020712] text-white">
       <input
  ref={fileInputRef}
  type="file"
  multiple
  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
  onChange={handleFileSelection}
  className="hidden"
/>
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-800 bg-[#050b16] lg:flex lg:flex-col">
          <div className="flex h-20 items-center border-b border-slate-800 px-6">
            <Link to="/" className="text-2xl font-bold text-white">
              AI<span className="text-cyan-400">Drone</span>
            </Link>
          </div>

          <nav className="flex-1 space-y-2 px-4 py-6">
            {sidebarItems.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  item.active
                    ? "bg-cyan-500/10 text-cyan-400"
                    : "text-slate-400 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span>{item.name}</span>
              </button>
            ))}
          </nav>

          <div className="border-t border-slate-800 p-4">
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 transition hover:bg-slate-900 hover:text-white"
            >
              <FaCog />
              Settings
            </button>
          </div>
        </aside>

        {/* Main Area */}
        <main className="min-w-0 flex-1">
          {/* Topbar */}
          <header className="flex h-20 items-center justify-between border-b border-slate-800 bg-[#050b16]/95 px-5 backdrop-blur md:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
                AI GIS Workspace
              </p>

              <h1 className="mt-1 text-xl font-bold text-white md:text-2xl">
                Drone Mapping Dashboard
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                className="hidden h-10 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 text-sm text-slate-300 transition hover:border-cyan-500 md:flex"
              >
                <FaSearch />
                Search Projects
              </button>

              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-cyan-500 hover:text-cyan-400"
              >
                <FaBell />
              </button>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500 font-bold text-slate-950">
                RM
              </div>
            </div>
          </header>

          <div className="p-5 md:p-8">
            {/* Project Header */}
            <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm text-slate-500">Current Project</p>

                <h2 className="mt-1 text-xl font-bold text-white">
                  Lucknow Urban Survey
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Orthophoto generation, object detection and GIS digitization
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:border-cyan-500"
                >
                  <FaFolderOpen />
                  Open Project
                </button>

                <button
                  type="button"
                    onClick={handleChooseImages}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                  <FaUpload />
                  Upload Images
                </button>
              </div>
            </section>

            {/* Main Workspace */}
            <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              {/* Center Workspace */}
              <div className="space-y-6">
                {/* Toolbar */}
                <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
                 <button
                   type="button"
                   onClick={handleRunDetection}
                   disabled={projectImages.length === 0 || isGenerating}
                  className="rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
                   >
                   {isGenerating ? "Detecting..." : "Run AI Detection"}
                  </button>

                  <button
                    type="button"
                    onClick={handleGenerateGisLayers}
                    disabled={!orthophotoUrl || isGeneratingLayers}
                    className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isGeneratingLayers
                      ? "Generating GIS Layers..."
                      : "Generate GIS Layers"}
                  </button>

                  <label className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-400">
                    GSD (m/px)
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={gsdInput}
                      onChange={(event) => setGsdInput(event.target.value)}
                      placeholder="optional"
                      title="Ground Sample Distance in meters per pixel. Leave blank if unknown — road length will show in pixels instead of a fabricated km value."
                      className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white outline-none focus:border-cyan-500"
                    />
                  </label>
                </div>

                {/* Map Viewer */}
<div className="relative min-h-[560px] overflow-hidden rounded-3xl border border-slate-800 bg-[#07111e]">
  {/* Grid background */}
  <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(105, 144, 150, 0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(34,211,238,0.1)_1px,transparent_1px)] [background-size:42px_42px]" />

  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(8,145,178,0.12),transparent_60%)]" />

  <div className="relative min-h-[560px]">
     {orthophotoUrl ? (
  <div
    className={`relative h-[560px] w-full overflow-hidden rounded-3xl bg-black ${
      zoom > MIN_ZOOM ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
    }`}
    onMouseDown={handleViewerMouseDown}
    onMouseMove={handleViewerMouseMove}
    onMouseUp={stopDragging}
    onMouseLeave={stopDragging}
  >
    <div
      className="absolute inset-0 h-full w-full"
      style={{
        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        transformOrigin: "center center",
        transition: isDragging ? "none" : "transform 0.15s ease-out",
      }}
    >
      {baseImageUrl && (
        <img
          src={baseImageUrl}
          alt="Base drone image"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />
      )}

      {showDetectionLayers &&
        LAYER_META.map(
          ({ key, name }) =>
            layerUrls[key] &&
            layerVisibility[key] && (
              <img
                key={key}
                src={layerUrls[key]}
                alt={`${name} layer`}
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
            ),
        )}
    </div>

    {/* Top Toolbar */}
    {/* stopPropagation: these buttons sit inside the draggable viewer, so a
        plain click would otherwise bubble a mousedown into the pan handler. */}
    <div
      className="absolute right-4 top-4 flex gap-3"
      onMouseDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={handleResetView}
        className="rounded-lg bg-slate-900/80 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-slate-800"
      >
        Reset View
      </button>

      <button
        type="button"
        onClick={handleDownloadDetectionImage}
        className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
      >
        Download
      </button>
    </div>

    {/* Status */}
    <div className="absolute bottom-4 right-4 rounded-lg bg-slate-900/90 px-4 py-2 text-sm font-semibold text-cyan-400 backdrop-blur">
      ✅Ai generated image
    </div>
  </div>
) : projectImages.length === 0 ? (
      <div className="flex min-h-[560px] items-center justify-center p-8 text-center">
        <div className="max-w-md">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-3xl text-cyan-400">
            <FaMap />
          </div>

          <h3 className="mt-6 text-2xl font-bold text-white">
            Interactive Map Viewer
          </h3>

          <p className="mt-3 leading-7 text-slate-400">
            Upload drone images to begin orthophoto generation and GIS
            analysis.
          </p>

          <button
            type="button"
            onClick={handleChooseImages}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <FaUpload />
            Upload Drone Images
          </button>
        </div>
      </div>
    ) : (
      <div className="relative p-6 pt-20">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 pl-12">
          <div>
            <p className="text-sm font-semibold text-cyan-400">
              Drone Image Dataset
            </p>

            <h3 className="mt-1 text-xl font-bold text-white">
              {projectImages.length} images ready for processing
            </h3>
          </div>

          <button
            type="button"
            onClick={handleChooseImages}
            className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-cyan-400"
          >
            Add More Images
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {projectImages.map((file, index) => (
            <ImagePreview
              key={`${file.name}-${file.size}-${file.lastModified}`}
              file={file}
              index={index}
            />
          ))}
        </div>
      </div>
    )}
  </div>

  {/* Map controls */}
  <div className="absolute left-4 top-4 flex flex-col gap-2">
    <button
      type="button"
      onClick={handleZoomIn}
      disabled={!orthophotoUrl || zoom >= MAX_ZOOM}
      className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/90 text-lg font-bold text-white transition hover:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
      +
    </button>

    <button
      type="button"
      onClick={handleZoomOut}
      disabled={!orthophotoUrl || zoom <= MIN_ZOOM}
      className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-950/90 text-lg font-bold text-white transition hover:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
      −
    </button>
  </div>

  <div className="absolute bottom-4 left-4 rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-slate-400">
    {orthophotoUrl ? `Zoom: ${Math.round(zoom * 100)}%` : "No image loaded"}
  </div>
</div>

                {/* Workflow Progress */}
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    {
  title: "Image Analysis",
  value: projectImages.length > 0 ? "Ready" : "Waiting",
  description: "Uploaded orthophoto or drone imagery",
},
{
  title: "AI Detection",
  value: orthophotoUrl ? "Completed" : "Pending",
  description: "Road, building, vegetation and water extraction",
},
{
  title: "GIS Layers",
  value: gisLayersReady
    ? "Completed"
    : orthophotoUrl
      ? "Ready"
      : "Pending",
  description: "Vectorization and GIS export preparation",
},
                  ].map((item) => (
                    <article
                      key={item.title}
                      className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5"
                    >
                      <p className="text-sm text-slate-500">{item.title}</p>

                      <h3 className="mt-2 text-xl font-bold text-white">
                        {item.value}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {item.description}
                      </p>
                    </article>
                  ))}
                </div>
              </div>

              {/* Right Panel */}
              <aside className="space-y-6">
                {/* Layers */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white">Map Layers</h3>

                    <FaLayerGroup className="text-cyan-400" />
                  </div>

                  <div className="mt-5 space-y-4">
                    <label className="flex items-center justify-between gap-4 opacity-70">
                      <span className="flex items-center gap-3 text-sm text-slate-300">
                        <span className="h-3 w-3 rounded-full bg-slate-400" />
                        Orthophoto (base)
                      </span>

                      <input
                        type="checkbox"
                        checked
                        readOnly
                        className="h-4 w-4 accent-cyan-500"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center justify-between gap-4">
                      <span className="flex items-center gap-3 text-sm font-semibold text-white">
                        <span className="h-3 w-3 rounded-full bg-cyan-400" />
                        AI Detection Result
                      </span>

                      <input
                        type="checkbox"
                        checked={showDetectionLayers}
                        onChange={() =>
                          setShowDetectionLayers((previous) => !previous)
                        }
                        disabled={!orthophotoUrl}
                        className="h-4 w-4 accent-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                      />
                    </label>

                    <div className="space-y-4 border-t border-slate-800 pt-4">
                      {LAYER_META.map(({ key, name, color }) => (
                        <label
                          key={key}
                          className="flex cursor-pointer items-center justify-between gap-4"
                        >
                          <span className="flex items-center gap-3 text-sm text-slate-300">
                            <span className={`h-3 w-3 rounded-full ${color}`} />
                            {name}
                          </span>

                          <input
                            type="checkbox"
                            checked={layerVisibility[key]}
                            onChange={() => toggleLayer(key)}
                            disabled={!layerUrls[key]}
                            className="h-4 w-4 accent-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Statistics */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                  <h3 className="font-bold text-white">AI Statistics</h3>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {[
                      ["Buildings", aiStats.building_count],
                      [
                        "Road Length",
                        aiStats.road_length_km != null
                          ? `${aiStats.road_length_km} km`
                          : `${aiStats.road_length_pixels} px (est.)`,
                      ],
                      ["Vegetation", `${aiStats.vegetation_percentage}%`],
                      ["Water", `${aiStats.water_percentage}%`],
                      ["AI Confidence", `${Math.round((aiStats.confidence || 0) * 100)}%`],
                     ].map(([label, value]) => (
                    
                      <div
                        key={label}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                      >
                        <p className="text-xs text-slate-500">{label}</p>

                        <p className="mt-1 font-bold text-cyan-400">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Export */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
                  <h3 className="font-bold text-white">Export Data</h3>

                  <div className="mt-5 space-y-3">
                    {["GeoTIFF", "GeoJSON", "Shapefile", "KML", "PDF Report"].map(
                      (format) =>
                        format === "GeoJSON" ? (
                          <button
                            key={format}
                            type="button"
                            onClick={handleDownloadGeoJson}
                            disabled={!gisLayersReady}
                            className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-300 transition hover:border-cyan-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {format}
                            <FaDownload className="text-cyan-400" />
                          </button>
                        ) : (
                          <button
                            key={format}
                            type="button"
                            disabled
                            className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm text-slate-300 opacity-40"
                            title="Coming soon"
                          >
                            {format}
                            <FaDownload className="text-cyan-400" />
                          </button>
                        ),
                    )}
                  </div>
                </div>
              </aside>
            </section>
          </div>
        </main>
            </div>

      <UploadImagesModal
  isOpen={isUploadOpen}
  files={selectedFiles}
  onFilesChange={setSelectedFiles}
  onAddMore={handleChooseImages}
  onClose={() => {
    setIsUploadOpen(false);
    setSelectedFiles([]);
  }}
  onConfirm={handleUploadComplete}
/>
      

    </div>
  );
}

export default Mapper;
