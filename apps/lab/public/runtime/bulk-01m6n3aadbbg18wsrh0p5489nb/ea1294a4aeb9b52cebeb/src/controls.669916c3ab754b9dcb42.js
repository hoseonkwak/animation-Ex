import { Pane } from "tweakpane";
import { applyPreset, presetNames, randomPresetName } from "/runtime/bulk-01m6n3aadbbg18wsrh0p5489nb/ea1294a4aeb9b52cebeb/src/presets.edc2c1036f44b4eee670.js";
export function createControls(cfg, initialPreset, cb) {
    const pane = new Pane({ title: "gradient drift", expanded: false });
    const state = { preset: initialPreset };
    const applyAndRefresh = (name) => {
        applyPreset(cfg, name);
        buildPaletteBindings();
        pane.refresh();
        cb.onDownsampleChange();
        cb.onRebuild();
    };
    pane
        .addBinding(state, "preset", {
        options: Object.fromEntries(presetNames.map((n) => [n, n])),
    })
        .on("change", (ev) => applyAndRefresh(ev.value));
    pane.addButton({ title: "randomize" }).on("click", () => {
        state.preset = randomPresetName(state.preset);
        applyAndRefresh(state.preset);
    });
    pane
        .addBinding(cfg, "count", { min: 3, max: 12, step: 1 })
        .on("change", (ev) => {
        if (ev.last)
            cb.onRebuild();
    });
    pane
        .addBinding(cfg, "seed", { min: 1, max: 9999, step: 1 })
        .on("change", (ev) => {
        if (ev.last)
            cb.onRebuild();
    });
    pane.addBinding(cfg, "driftSpeed", { min: 0, max: 4 });
    pane.addBinding(cfg, "driftAmplitude", { min: 0, max: 0.6 });
    pane.addBinding(cfg, "opacity", { min: 0, max: 1 });
    pane.addBinding(cfg, "feather", { min: 0.01, max: 1 });
    pane.addBinding(cfg, "background", { view: "color" });
    const blur = pane.addFolder({ title: "blur", expanded: false });
    blur.addBinding(cfg, "blurSigma", { min: 0, max: 32 });
    blur
        .addBinding(cfg, "blurDownsample", {
        options: { full: 1, half: 2, quarter: 4 },
    })
        .on("change", () => cb.onDownsampleChange());
    const wave = pane.addFolder({ title: "glass wave", expanded: false });
    wave.addBinding(cfg.wave, "enabled");
    wave.addBinding(cfg.wave, "amp", { min: 0, max: 0.2 });
    wave.addBinding(cfg.wave, "scale", { min: 0, max: 4 });
    wave.addBinding(cfg.wave, "phase", { min: 0, max: 6.283 });
    wave.addBinding(cfg.wave, "phaseSpeed", {
        label: "phase speed",
        min: -2,
        max: 2,
    });
    wave.addBinding(cfg.wave, "moveX", { label: "move x", min: -0.1, max: 0.1 });
    wave.addBinding(cfg.wave, "moveY", { label: "move y", min: -0.1, max: 0.1 });
    const light = pane.addFolder({ title: "light", expanded: false });
    light.addBinding(cfg.light, "azimuth", { min: 0, max: 6.283 });
    light.addBinding(cfg.light, "elevation", { min: 0.1, max: 1.5 });
    light.addBinding(cfg.light, "intensity", { min: 0, max: 2 });
    light.addBinding(cfg.light, "gloss", { min: 2, max: 128 });
    pane.addBinding(cfg, "distortPasses", {
        label: "distort passes",
        options: { combined: 1, sequential: 2 },
    });
    addDistortFolder(pane, "distort 1", cfg.distort1);
    addDistortFolder(pane, "distort 2", cfg.distort2);
    // Palette bindings are rebuilt on preset change — presets can carry
    // different palette lengths, so the bindings can't just be refreshed.
    const palette = pane.addFolder({ title: "palette", expanded: false });
    function buildPaletteBindings() {
        for (const child of [...palette.children])
            palette.remove(child);
        cfg.palette.forEach((hex, i) => {
            const proxy = { value: hex };
            palette
                .addBinding(proxy, "value", { view: "color", label: `colour ${i + 1}` })
                .on("change", (ev) => {
                cfg.palette[i] = ev.value;
                cb.onPaletteChange();
            });
        });
    }
    buildPaletteBindings();
    return pane;
}
function addDistortFolder(pane, title, layer) {
    const folder = pane.addFolder({ title, expanded: false });
    folder.addBinding(layer, "enabled");
    folder.addBinding(layer, "axis", { options: { x: "x", y: "y" } });
    folder.addBinding(layer, "cells", { min: 1, max: 80, step: 1 });
    folder.addBinding(layer, "strength", { label: "depth", min: 0, max: 0.5 });
    folder.addBinding(layer, "bulge", { min: 0, max: 1 });
    folder.addBinding(layer, "soft", { label: "softness", min: 0, max: 1 });
    folder.addBinding(layer, "shading", { min: 0, max: 1 });
    folder.addBinding(layer, "jitter", { min: 0, max: 0.5 });
    folder.addBinding(layer, "blend", { min: 0, max: 0.5 });
}
