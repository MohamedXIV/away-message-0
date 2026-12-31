import {
  DEFAULT_STAGE_PREVIEW_CONFIG,
  DEFAULT_SURFACE_MATERIAL_CONFIG,
  applyPainterlyPresetToMaterial,
  applyPortraitPbrPresetToMaterial,
  extractPainterlyConfigFromMaterial,
  extractPortraitPbrConfigFromMaterial,
  type PortraitPbrPresetId,
  type StageAtmospherePreviewConfig,
  type StageTimePreviewPreset,
  type StageWeatherPreviewPreset,
  type SurfaceMaterialConfig,
} from "../phaser/layeredMaterialPipeline";
import {
  setActivePainterlyUnifierConfig,
  type PainterlyUnifierPresetId,
} from "../shaders/painterlyUnifierShader";
import { setActivePortraitPbrConfig } from "../shaders/portraitPbrMaterial";

export interface GraphicsSettingsPanelProps {
  readonly materialConfig: SurfaceMaterialConfig;
  readonly onChangeMaterial: (next: SurfaceMaterialConfig) => void;
  readonly stagePreview: StageAtmospherePreviewConfig;
  readonly onChangePreview: (next: StageAtmospherePreviewConfig) => void;
}

type MaterialBooleanKey = {
  [K in keyof SurfaceMaterialConfig]: SurfaceMaterialConfig[K] extends boolean
    ? K
    : never;
}[keyof SurfaceMaterialConfig];

interface ToggleItem {
  readonly key: MaterialBooleanKey;
  readonly label: string;
}

const LAYER_TOGGLES: readonly ToggleItem[] = [
  { key: "enableSkyLayer", label: "Sky Layer" },
  { key: "enableFarHorizon", label: "Far Mountain Horizon" },
  { key: "enableLivingWindows", label: "Living Window Portals" },
  { key: "enableFloraLayers", label: "Trees & Shrubs" },
  { key: "enableStandaloneLamps", label: "Courtyard Lamps" },
  { key: "enableForegroundBoughs", label: "Foreground Boughs" },
  { key: "enableFallingLeaves", label: "Falling Leaves" },
];

const ATMOSPHERE_OPTICS_TOGGLES: readonly ToggleItem[] = [
  { key: "enableSkyDomeShader", label: "Dynamic Sky Shader" },
  { key: "enableDepthMist", label: "Depth Mist & Fog" },
  { key: "enableEnvironmentReflections", label: "Env Reflections" },
  { key: "enableOpticalBloom", label: "Optical Bloom & Halos" },
  { key: "enableDepthOfField", label: "Depth of Field (DoF)" },
  { key: "enableMipmapsAndLod", label: "Mipmaps, LOD & Haze" },
  { key: "enableAtmosphericMotes", label: "Dust & Rain Motes" },
];

const LIGHTING_TOGGLES: readonly ToggleItem[] = [
  { key: "enableNormalMaps", label: "Normal Maps" },
  { key: "enableAmbientOcclusion", label: "Ambient Occlusion" },
  { key: "enableContactShadows", label: "Contact AO Shadows" },
  { key: "enableSunCastShadows", label: "Sun Cast Shadows" },
  { key: "enableEmissiveGlow", label: "Emissive Glow" },
  { key: "enableRimLighting", label: "Rim Lighting" },
  { key: "enableGodRays", label: "God Rays" },
];

const SHADER_TOGGLES: readonly ToggleItem[] = [
  { key: "enablePortraitPbr", label: "Portrait PBR (Normal/ORM)" },
  { key: "enablePainterlyUnifier", label: "Painterly Style Unifier" },
  { key: "enableFoliageSway", label: "Tree Wind Sway" },
  { key: "enableWindowRainGlass", label: "Rain-on-Glass Refraction" },
  { key: "enableWetGroundShader", label: "Wet Ground Ripples" },
  { key: "enableParallax", label: "Depth Parallax" },
  { key: "enablePhysicsProps", label: "Physics Props" },
  { key: "enableSpringBones", label: "Foreground Sway" },
];

const PAINTERLY_PRESETS: readonly {
  readonly id: PainterlyUnifierPresetId;
  readonly label: string;
}[] = [
  { id: "off", label: "Raw PBR (Off)" },
  { id: "subtle_studio", label: "Subtle Studio" },
  { id: "soft_painterly", label: "Soft Painterly" },
  { id: "storybook_gouache", label: "Storybook Gouache" },
];

const PORTRAIT_PBR_PRESETS: readonly {
  readonly id: PortraitPbrPresetId;
  readonly label: string;
}[] = [
  { id: "off", label: "Off" },
  { id: "dry_studio", label: "Dry Studio" },
  { id: "rainy_alderbrook", label: "Rainy Alderbrook" },
  { id: "neon_dusk", label: "Neon Dusk" },
];

const TIME_PRESETS: readonly {
  readonly id: StageTimePreviewPreset;
  readonly label: string;
}[] = [
  { id: "live", label: "Live Clock" },
  { id: "morning", label: "Morning" },
  { id: "sunset", label: "Golden Sunset" },
  { id: "rainy_dusk", label: "Rainy Dusk" },
  { id: "night", label: "Deep Night" },
];

const WEATHER_PRESETS: readonly {
  readonly id: StageWeatherPreviewPreset;
  readonly label: string;
}[] = [
  { id: "live", label: "Live" },
  { id: "clear", label: "Clear" },
  { id: "overcast", label: "Overcast" },
  { id: "light_rain", label: "Light Rain" },
];

export function GraphicsSettingsPanel({
  materialConfig,
  onChangeMaterial,
  stagePreview,
  onChangePreview,
}: GraphicsSettingsPanelProps) {
  const applyMaterialUpdate = (next: SurfaceMaterialConfig): void => {
    setActivePainterlyUnifierConfig(extractPainterlyConfigFromMaterial(next));
    setActivePortraitPbrConfig(extractPortraitPbrConfigFromMaterial(next));
    onChangeMaterial(next);
  };

  const toggleFlag = (key: MaterialBooleanKey): void => {
    applyMaterialUpdate({
      ...materialConfig,
      [key]: !materialConfig[key],
    });
  };

  const renderToggleGroup = (
    title: string,
    items: readonly ToggleItem[],
  ) => (
    <div className="vn-modal-section">
      <h3>{title}</h3>
      <div className="vn-toggle-grid">
        {items.map((item) => {
          const active = materialConfig[item.key];
          return (
            <button
              key={item.key}
              type="button"
              className={
                active
                  ? "vn-toggle-chip vn-toggle-chip--on"
                  : "vn-toggle-chip"
              }
              aria-pressed={active}
              onClick={() => toggleFlag(item.key)}
            >
              <span className="vn-toggle-chip__label">{item.label}</span>
              <span className="vn-toggle-chip__state">
                {active ? "ON" : "OFF"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="vn-graphics-lab">
      {/* Non-destructive Time & Weather Visual Preview */}
      <div className="vn-modal-section">
        <div className="vn-section-head">
          <h3>Scene Preview (Non-Destructive)</h3>
          <button
            type="button"
            className="vn-reset-btn"
            onClick={() => {
              applyMaterialUpdate(DEFAULT_SURFACE_MATERIAL_CONFIG);
              onChangePreview(DEFAULT_STAGE_PREVIEW_CONFIG);
            }}
          >
            Reset Defaults
          </button>
        </div>
        <div className="vn-preset-row">
          {TIME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={
                stagePreview.timePreset === preset.id
                  ? "vn-preset-btn vn-preset-btn--active"
                  : "vn-preset-btn"
              }
              onClick={() =>
                onChangePreview({
                  ...stagePreview,
                  timePreset: preset.id,
                })
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="vn-preset-row">
          {WEATHER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={
                stagePreview.weatherPreset === preset.id
                  ? "vn-preset-btn vn-preset-btn--active"
                  : "vn-preset-btn"
              }
              onClick={() =>
                onChangePreview({
                  ...stagePreview,
                  weatherPreset: preset.id,
                })
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {renderToggleGroup("Atmosphere, Optics & LOD", ATMOSPHERE_OPTICS_TOGGLES)}
      {renderToggleGroup("Scene Layers", LAYER_TOGGLES)}
      {renderToggleGroup("Lighting, Shadows & PBR", LIGHTING_TOGGLES)}
      {renderToggleGroup("Shaders & Motion", SHADER_TOGGLES)}

      {/* Configurable Painterly Style Unifier */}
      <div className="vn-modal-section">
        <h3>Character Style Unifier (Painterly Shader)</h3>
        <div className="vn-preset-row">
          {PAINTERLY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="vn-preset-btn"
              onClick={() =>
                applyMaterialUpdate(
                  applyPainterlyPresetToMaterial(materialConfig, preset.id),
                )
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="vn-slider-list">
          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Painterly Strength</strong>
              <span>{`${Math.round(materialConfig.painterlyStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={materialConfig.painterlyStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  enablePainterlyUnifier: Number(e.target.value) > 0,
                  painterlyStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Brush Radius</strong>
              <span>{`${materialConfig.painterlyBrushRadius} px`}</span>
            </span>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              value={materialConfig.painterlyBrushRadius}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  painterlyBrushRadius: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Edge Preservation (Eyes & Line)</strong>
              <span>{`${Math.round(materialConfig.painterlyEdgePreservation * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={materialConfig.painterlyEdgePreservation}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  painterlyEdgePreservation: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Canvas Grain</strong>
              <span>{`${Math.round(materialConfig.painterlyCanvasGrain * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.2}
              step={0.005}
              value={materialConfig.painterlyCanvasGrain}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  painterlyCanvasGrain: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Color Harmony</strong>
              <span>{`${Math.round(materialConfig.painterlyColorHarmony * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={materialConfig.painterlyColorHarmony}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  painterlyColorHarmony: Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      </div>

      {/* Still-Portrait PBR (Normal + Packed ORM + Dynamic Wetness + Emissive Rim) */}
      <div className="vn-modal-section">
        <h3>Character Portrait PBR &amp; Wetness (Normal / ORM)</h3>
        <div className="vn-preset-row">
          {PORTRAIT_PBR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="vn-preset-btn"
              onClick={() =>
                applyMaterialUpdate(
                  applyPortraitPbrPresetToMaterial(materialConfig, preset.id),
                )
              }
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="vn-slider-list">
          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Normal Relief</strong>
              <span>{`${Math.round(materialConfig.portraitPbrNormalDepth * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.5}
              step={0.05}
              value={materialConfig.portraitPbrNormalDepth}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  enablePortraitPbr: true,
                  portraitPbrNormalDepth: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Cavity AO (ORM-R)</strong>
              <span>{`${Math.round(materialConfig.portraitPbrAoStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={materialConfig.portraitPbrAoStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  enablePortraitPbr: true,
                  portraitPbrAoStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Specular Sheen (ORM-G)</strong>
              <span>{`${Math.round(materialConfig.portraitPbrSpecularStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={materialConfig.portraitPbrSpecularStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  enablePortraitPbr: true,
                  portraitPbrSpecularStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Dynamic Wetness Sheen</strong>
              <span>{`${Math.round(materialConfig.portraitPbrWetness * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={materialConfig.portraitPbrWetness}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  enablePortraitPbr: true,
                  portraitPbrWetness: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Emissive Rim Light</strong>
              <span>{`${Math.round(materialConfig.portraitPbrEmissiveRimStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={materialConfig.portraitPbrEmissiveRimStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  enablePortraitPbr: true,
                  portraitPbrEmissiveRimStrength: Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      </div>

      {/* Optical & Atmospheric Tuning Sliders */}
      <div className="vn-modal-section">
        <h3>Atmosphere & Optical Tuning</h3>
        <div className="vn-slider-list">
          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Mist & Fog Density</strong>
              <span>{`${Math.round(materialConfig.mistDensity * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.0}
              step={0.05}
              value={materialConfig.mistDensity}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  mistDensity: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Volumetric Bloom / Halo</strong>
              <span>{`${Math.round(materialConfig.bloomIntensity * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.0}
              step={0.05}
              value={materialConfig.bloomIntensity}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  bloomIntensity: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Depth of Field (DoF)</strong>
              <span>{`${Math.round(materialConfig.dofStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.0}
              step={0.05}
              value={materialConfig.dofStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  dofStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Aerial Perspective Haze</strong>
              <span>{`${Math.round(materialConfig.aerialHazeStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.0}
              step={0.05}
              value={materialConfig.aerialHazeStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  aerialHazeStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Environment Reflection</strong>
              <span>{`${Math.round(materialConfig.envReflectStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.0}
              step={0.05}
              value={materialConfig.envReflectStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  envReflectStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Glass Condensation</strong>
              <span>{`${Math.round(materialConfig.windowCondensationStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={materialConfig.windowCondensationStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  windowCondensationStrength: Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      </div>

      {/* Material & Motion Sliders */}
      <div className="vn-modal-section">
        <h3>Material & Motion Sliders</h3>
        <div className="vn-slider-list">
          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Normal Relief</strong>
              <span>{`${Math.round(materialConfig.normalStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1.8}
              step={0.05}
              value={materialConfig.normalStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  normalStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Ambient Occlusion</strong>
              <span>{`${Math.round(materialConfig.aoStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1.0}
              step={0.05}
              value={materialConfig.aoStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  aoStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Emissive Glow</strong>
              <span>{`${Math.round(materialConfig.emissiveIntensity * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={materialConfig.emissiveIntensity}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  emissiveIntensity: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Wind Strength</strong>
              <span>{`${Math.round(materialConfig.windStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2.0}
              step={0.05}
              value={materialConfig.windStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  windStrength: Number(e.target.value),
                })
              }
            />
          </label>

          <label className="vn-slider-row">
            <span className="vn-slider-row__meta">
              <strong>Parallax Depth</strong>
              <span>{`${Math.round(materialConfig.parallaxStrength * 100)}%`}</span>
            </span>
            <input
              type="range"
              min={0}
              max={1.8}
              step={0.05}
              value={materialConfig.parallaxStrength}
              onChange={(e) =>
                applyMaterialUpdate({
                  ...materialConfig,
                  parallaxStrength: Number(e.target.value),
                })
              }
            />
          </label>
        </div>
      </div>
    </div>
  );
}
