/*
 * themes.js — color themes for NOT FOLK.
 *
 * Layout is untouched; a theme only restyles the CSS custom properties.
 * Current default scheme ships as `logic-dark`; plus themes modeled on
 * popular IDEs (VS Code, Atom, JetBrains-style palettes, GitHub, Nord,
 * Dracula, Tokyo Night, Gruvbox, Solarized, Catppuccin, Monokai, Night Owl…),
 * in both dark and light modes.
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'lgsim.theme';

  /* complete token list (CSS custom property names) */
  var KEYS = [
    '--bg','--panel','--panel-2','--panel-3','--canvas','--grid',
    '--border','--border-2','--ink','--ink-2','--dim',
    '--accent','--accent-2','--accent-soft','--on-accent','--hover-bg','--hover-border',
    '--ok','--ok-ink','--ok-soft','--ok-fg',
    '--warn','--warn-soft','--danger','--danger-bg','--danger-fg','--danger-fg-2',
    '--z','--z-soft','--z-fg',
    '--wire','--wire-on','--glyph','--pin-stroke',
    '--knob-fill','--knob-on-fill','--track-fill','--switch-on-track',
    '--led-off-fill','--led-off-stroke','--led-lens-off-fill','--led-lens-off-stroke','--led-lens-on-stroke',
    '--pulse','--sel-fill','--shadow','--modal-bg','--scrollbar-thumb'
  ];

  /* ---------- base palettes ---------- */
  var DARK = {
    '--bg':'#14161b','--panel':'#1b1e25','--panel-2':'#20242c','--panel-3':'#262b34','--canvas':'#0f1115',
    '--grid':'rgba(140,160,190,.07)','--border':'#2b303b','--border-2':'#383e4b',
    '--ink':'#e6e9ef','--ink-2':'#aab2c0','--dim':'#7d8694',
    '--accent':'#3b82f6','--accent-2':'#60a5fa','--accent-soft':'rgba(59,130,246,.14)',
    '--on-accent':'#ffffff','--hover-bg':'#2e3440','--hover-border':'#444c5c',
    '--ok':'#22c55e','--ok-ink':'#04210f','--ok-soft':'rgba(34,197,94,.15)','--ok-fg':'#86efac',
    '--warn':'#f59e0b','--warn-soft':'rgba(245,158,11,.25)',
    '--danger':'#ef4444','--danger-bg':'rgba(239,68,68,.12)','--danger-fg':'#fca5a5','--danger-fg-2':'#fecaca',
    '--z':'#f59e0b','--z-soft':'rgba(245,158,11,.15)','--z-fg':'#fcd34d',
    '--wire':'#4a5a72','--wire-on':'#22c55e','--glyph':'#9fb4d6','--pin-stroke':'#9fb4d6',
    '--knob-fill':'#e6e9ef','--knob-on-fill':'#ffffff','--track-fill':'#0c1018','--switch-on-track':'rgba(59,130,246,.25)',
    '--led-off-fill':'#1c1418','--led-off-stroke':'#5b2430',
    '--led-lens-off-fill':'#2c0f18','--led-lens-off-stroke':'#7a2434','--led-lens-on-stroke':'#bbf7d0',
    '--pulse':'#d1fae5','--sel-fill':'rgba(59,130,246,.06)',
    '--shadow':'0 6px 24px rgba(0,0,0,.35)','--modal-bg':'rgba(0,0,0,.55)','--scrollbar-thumb':'#2f3644'
  };

  var LIGHT = {
    '--bg':'#ffffff','--panel':'#f3f3f3','--panel-2':'#ececec','--panel-3':'#e4e4e4','--canvas':'#ffffff',
    '--grid':'rgba(0,0,0,.06)','--border':'#d4d4d4','--border-2':'#c4c4c4',
    '--ink':'#1f1f1f','--ink-2':'#3b3b3b','--dim':'#6e6e6e',
    '--accent':'#005fb8','--accent-2':'#0078d4','--accent-soft':'rgba(0,95,184,.12)',
    '--on-accent':'#ffffff','--hover-bg':'#ececec','--hover-border':'#c4c4c4',
    '--ok':'#116329','--ok-ink':'#ffffff','--ok-soft':'rgba(17,99,41,.12)','--ok-fg':'#116329',
    '--warn':'#8a5300','--warn-soft':'rgba(138,83,0,.15)',
    '--danger':'#c72e0f','--danger-bg':'rgba(199,46,15,.08)','--danger-fg':'#c72e0f','--danger-fg-2':'#a0240e',
    '--z':'#8a5300','--z-soft':'rgba(138,83,0,.15)','--z-fg':'#8a5300',
    '--wire':'#94a3b8','--wire-on':'#116329','--glyph':'#3b3b3f','--pin-stroke':'#3b3b3f',
    '--knob-fill':'#ffffff','--knob-on-fill':'#ffffff','--track-fill':'#d4d4d4','--switch-on-track':'rgba(0,95,184,.25)',
    '--led-off-fill':'#f3f3f3','--led-off-stroke':'#c9c9c9',
    '--led-lens-off-fill':'#f6e9e9','--led-lens-off-stroke':'#d9a9a9','--led-lens-on-stroke':'#bbf7d0',
    '--pulse':'#bbf7d0','--sel-fill':'rgba(0,95,184,.07)',
    '--shadow':'0 6px 24px rgba(0,0,0,.12)','--modal-bg':'rgba(0,0,0,.35)','--scrollbar-thumb':'#c4c4c4'
  };

  function mkDark(o) { return Object.assign({}, DARK, o); }
  function mkLight(o) { return Object.assign({}, LIGHT, o); }

  /* ---------- theme registry ---------- */
  var THEMES = [

    /* =================== DARK =================== */

    /* current / original scheme */
    { id:'logic-dark', name:'Logic Dark (original)', mode:'dark', vars: mkDark({}) },

    /* palette recovered from an uploaded screenshot (dominant-color extraction) */
    { id:'midnight-navy', name:'Midnight Navy', mode:'dark', vars: mkDark({
      '--bg':'#001030','--panel':'#001040','--panel-2':'#002040','--panel-3':'#102040','--canvas':'#001030',
      '--grid':'rgba(144,176,208,.06)','--border':'#304060','--border-2':'#305070',
      '--ink':'#d0e0f0','--ink-2':'#a0b0d0','--dim':'#6070a0',
      '--accent':'#50b0d0','--accent-2':'#80d0e0','--accent-soft':'rgba(80,176,208,.18)','--on-accent':'#001030',
      '--hover-bg':'#102040','--hover-border':'#304060',
      '--ok':'#50d080','--ok-fg':'#50d080','--ok-soft':'rgba(80,208,128,.15)','--ok-ink':'#04210f',
      '--warn':'#e0a040','--warn-soft':'rgba(224,160,64,.15)','--z':'#e0a040','--z-soft':'rgba(224,160,64,.15)','--z-fg':'#e0a040',
      '--danger':'#d05060','--danger-bg':'rgba(208,80,96,.12)','--danger-fg':'#f08090','--danger-fg-2':'#f8a0b0',
      '--wire':'#304060','--wire-on':'#50d080','--glyph':'#80a0c0','--pin-stroke':'#80a0c0',
      '--knob-fill':'#d0e0f0','--knob-on-fill':'#ffffff','--track-fill':'#002040','--switch-on-track':'rgba(80,176,208,.25)',
      '--led-off-fill':'#300010','--led-off-stroke':'#602030',
      '--led-lens-off-fill':'#400010','--led-lens-off-stroke':'#603040','--led-lens-on-stroke':'#d1fae5',
      '--pulse':'#a0f0d0','--sel-fill':'rgba(80,176,208,.07)',
      '--modal-bg':'rgba(0,8,24,.55)','--scrollbar-thumb':'#304060'
    }) },

    { id:'dark-plus', name:'VS Code Dark+', mode:'dark', vars: mkDark({
      '--bg':'#1e1e1e','--panel':'#252526','--panel-2':'#2d2d30','--panel-3':'#3c3c3c','--canvas':'#1e1e1e',
      '--grid':'rgba(255,255,255,.06)','--border':'#3c3c3c','--border-2':'#4d4d4d',
      '--ink':'#d4d4d4','--ink-2':'#b8b8b8','--dim':'#858585',
      '--accent':'#007acc','--accent-2':'#4fc1ff','--accent-soft':'rgba(0,122,204,.18)',
      '--hover-bg':'#37373d','--hover-border':'#5a5a5a',
      '--ok':'#89d185','--ok-fg':'#89d185','--ok-soft':'rgba(137,209,133,.15)',
      '--warn':'#cca700','--warn-soft':'rgba(204,167,0,.18)','--z':'#cca700','--z-soft':'rgba(204,167,0,.15)','--z-fg':'#e2cc77',
      '--danger':'#f48771','--danger-bg':'rgba(244,135,113,.12)','--danger-fg':'#f48771','--danger-fg-2':'#f8b7a8',
      '--wire-on':'#89d185','--glyph':'#c8c8c8','--pin-stroke':'#c8c8c8','--knob-fill':'#e6e6e6','--track-fill':'#0c1018'
    }) },

    { id:'dark-modern', name:'VS Code Dark Modern', mode:'dark', vars: mkDark({
      '--bg':'#1f1f1f','--panel':'#181818','--panel-2':'#1f1f1f','--panel-3':'#2a2a2a','--canvas':'#1f1f1f',
      '--grid':'rgba(255,255,255,.05)','--border':'#2b2b2b','--border-2':'#3c3c3c',
      '--ink':'#cccccc','--ink-2':'#b0b0b0','--dim':'#7a7a7a',
      '--accent':'#0078d4','--accent-2':'#4daafc','--accent-soft':'rgba(0,120,212,.18)',
      '--hover-bg':'#2a2a2a','--hover-border':'#3c3c3c',
      '--ok':'#73c991','--ok-fg':'#73c991','--warn':'#cca700','--z':'#cca700','--z-fg':'#cca700',
      '--danger':'#f14c4c','--danger-fg':'#f14c4c','--wire-on':'#73c991'
    }) },

    { id:'one-dark-pro', name:'One Dark Pro', mode:'dark', vars: mkDark({
      '--bg':'#282c34','--panel':'#21252b','--panel-2':'#282c34','--panel-3':'#2c313c','--canvas':'#282c34',
      '--grid':'rgba(171,178,191,.06)','--border':'#3b3f4a','--border-2':'#4b5263',
      '--ink':'#abb2bf','--ink-2':'#9da5b4','--dim':'#7f848e',
      '--accent':'#61afef','--accent-2':'#528bff','--accent-soft':'rgba(97,175,239,.16)',
      '--hover-bg':'#2c313c','--hover-border':'#4b5263',
      '--ok':'#98c379','--ok-fg':'#98c379','--warn':'#e5c07b','--z':'#e5c07b','--z-fg':'#e5c07b','--z-soft':'rgba(229,192,123,.15)',
      '--danger':'#e06c75','--danger-fg':'#e06c75','--wire-on':'#98c379','--glyph':'#abb2bf','--pin-stroke':'#abb2bf'
    }) },

    { id:'dracula', name:'Dracula', mode:'dark', vars: mkDark({
      '--bg':'#282a36','--panel':'#21222c','--panel-2':'#2d2f3f','--panel-3':'#343746','--canvas':'#282a36',
      '--grid':'rgba(248,248,242,.05)','--border':'#44475a','--border-2':'#565a74',
      '--ink':'#f8f8f2','--ink-2':'#d6d6d6','--dim':'#6272a4',
      '--accent':'#bd93f9','--accent-2':'#ff79c6','--accent-soft':'rgba(189,147,249,.18)','--on-accent':'#282a36',
      '--hover-bg':'#343746','--hover-border':'#6272a4',
      '--ok':'#50fa7b','--ok-fg':'#50fa7b','--warn':'#f1fa8c','--z':'#ffb86c','--z-fg':'#ffb86c',
      '--danger':'#ff5555','--danger-fg':'#ff5555','--wire-on':'#50fa7b'
    }) },

    { id:'nord', name:'Nord', mode:'dark', vars: mkDark({
      '--bg':'#2e3440','--panel':'#3b4252','--panel-2':'#434c5e','--panel-3':'#4c566a','--canvas':'#2e3440',
      '--grid':'rgba(216,222,233,.05)','--border':'#434c5e','--border-2':'#4c566a',
      '--ink':'#eceff4','--ink-2':'#d8dee9','--dim':'#8a97ad',
      '--accent':'#88c0d0','--accent-2':'#81a1c1','--accent-soft':'rgba(136,192,208,.16)','--on-accent':'#2e3440',
      '--hover-bg':'#434c5e','--hover-border':'#4c566a',
      '--ok':'#a3be8c','--ok-fg':'#a3be8c','--warn':'#ebcb8b','--z':'#ebcb8b','--z-fg':'#ebcb8b',
      '--danger':'#bf616a','--danger-fg':'#bf616a','--wire-on':'#a3be8c'
    }) },

    { id:'monokai', name:'Monokai', mode:'dark', vars: mkDark({
      '--bg':'#272822','--panel':'#1e1f1c','--panel-2':'#2d2e27','--panel-3':'#3a3b34','--canvas':'#272822',
      '--grid':'rgba(248,248,242,.05)','--border':'#3e3d32','--border-2':'#56554a',
      '--ink':'#f8f8f2','--ink-2':'#cfcfc2','--dim':'#75715e',
      '--accent':'#66d9ef','--accent-2':'#a6e22e','--accent-soft':'rgba(102,217,239,.15)','--on-accent':'#272822',
      '--hover-bg':'#3a3b34','--hover-border':'#56554a',
      '--ok':'#a6e22e','--ok-fg':'#a6e22e','--warn':'#e6db74','--z':'#e6db74','--z-fg':'#e6db74',
      '--danger':'#f92672','--danger-fg':'#f92672','--wire-on':'#a6e22e'
    }) },

    { id:'github-dark', name:'GitHub Dark', mode:'dark', vars: mkDark({
      '--bg':'#0d1117','--panel':'#161b22','--panel-2':'#1f2630','--panel-3':'#262c36','--canvas':'#0d1117',
      '--grid':'rgba(177,186,196,.06)','--border':'#30363d','--border-2':'#3d444d',
      '--ink':'#e6edf3','--ink-2':'#b1bac4','--dim':'#7d8590',
      '--accent':'#2f81f7','--accent-2':'#58a6ff','--accent-soft':'rgba(47,129,247,.18)',
      '--hover-bg':'#21262d','--hover-border':'#3d444d',
      '--ok':'#3fb950','--ok-fg':'#3fb950','--warn':'#d29922','--z':'#d29922','--z-fg':'#d29922',
      '--danger':'#f85149','--danger-fg':'#f85149','--wire-on':'#3fb950'
    }) },

    { id:'tokyo-night', name:'Tokyo Night', mode:'dark', vars: mkDark({
      '--bg':'#1a1b26','--panel':'#16161e','--panel-2':'#1f2335','--panel-3':'#292e42','--canvas':'#1a1b26',
      '--grid':'rgba(192,202,245,.05)','--border':'#2f334d','--border-2':'#3b4261',
      '--ink':'#c0caf5','--ink-2':'#a9b1d6','--dim':'#565f89',
      '--accent':'#7aa2f7','--accent-2':'#bb9af7','--accent-soft':'rgba(122,162,247,.18)','--on-accent':'#1a1b26',
      '--hover-bg':'#292e42','--hover-border':'#3b4261',
      '--ok':'#9ece6a','--ok-fg':'#9ece6a','--warn':'#e0af68','--z':'#e0af68','--z-fg':'#e0af68',
      '--danger':'#f7768e','--danger-fg':'#f7768e','--wire-on':'#9ece6a'
    }) },

    { id:'catppuccin-mocha', name:'Catppuccin Mocha', mode:'dark', vars: mkDark({
      '--bg':'#1e1e2e','--panel':'#181825','--panel-2':'#313244','--panel-3':'#45475a','--canvas':'#1e1e2e',
      '--grid':'rgba(205,214,244,.05)','--border':'#313244','--border-2':'#45475a',
      '--ink':'#cdd6f4','--ink-2':'#bac2de','--dim':'#7f849c',
      '--accent':'#cba6f7','--accent-2':'#89b4fa','--accent-soft':'rgba(203,166,247,.16)','--on-accent':'#1e1e2e',
      '--hover-bg':'#313244','--hover-border':'#45475a',
      '--ok':'#a6e3a1','--ok-fg':'#a6e3a1','--warn':'#f9e2af','--z':'#fab387','--z-fg':'#fab387',
      '--danger':'#f38ba8','--danger-fg':'#f38ba8','--wire-on':'#a6e3a1'
    }) },

    { id:'gruvbox-dark', name:'Gruvbox Dark', mode:'dark', vars: mkDark({
      '--bg':'#282828','--panel':'#3c3836','--panel-2':'#32302f','--panel-3':'#504945','--canvas':'#282828',
      '--grid':'rgba(235,219,178,.05)','--border':'#3c3836','--border-2':'#504945',
      '--ink':'#ebdbb2','--ink-2':'#d5c4a1','--dim':'#a89984',
      '--accent':'#fabd2f','--accent-2':'#fe8019','--accent-soft':'rgba(250,189,47,.15)','--on-accent':'#282828',
      '--hover-bg':'#3c3836','--hover-border':'#504945',
      '--ok':'#b8bb26','--ok-fg':'#b8bb26','--warn':'#fe8019','--z':'#fe8019','--z-fg':'#fe8019',
      '--danger':'#fb4934','--danger-fg':'#fb4934','--wire-on':'#b8bb26'
    }) },

    { id:'solarized-dark', name:'Solarized Dark', mode:'dark', vars: mkDark({
      '--bg':'#002b36','--panel':'#073642','--panel-2':'#0a3d4a','--panel-3':'#134a59','--canvas':'#002b36',
      '--grid':'rgba(147,161,161,.08)','--border':'#0e4a59','--border-2':'#1a5666',
      '--ink':'#93a1a1','--ink-2':'#839496','--dim':'#657b83',
      '--accent':'#268bd2','--accent-2':'#2aa198','--accent-soft':'rgba(38,139,210,.18)','--on-accent':'#fdf6e3',
      '--hover-bg':'#0e4a59','--hover-border':'#1a5666',
      '--ok':'#859900','--ok-fg':'#859900','--warn':'#b58900','--z':'#cb4b16','--z-fg':'#cb4b16',
      '--danger':'#dc322f','--danger-fg':'#dc322f','--wire-on':'#859900'
    }) },

    { id:'night-owl', name:'Night Owl', mode:'dark', vars: mkDark({
      '--bg':'#011627','--panel':'#011221','--panel-2':'#0b2942','--panel-3':'#1d3b53','--canvas':'#011627',
      '--grid':'rgba(214,222,235,.05)','--border':'#1d3b53','--border-2':'#2e5a7a',
      '--ink':'#d6deeb','--ink-2':'#a7bbc9','--dim':'#5f7e97',
      '--accent':'#82aaff','--accent-2':'#c792ea','--accent-soft':'rgba(130,170,255,.16)','--on-accent':'#011627',
      '--hover-bg':'#1d3b53','--hover-border':'#2e5a7a',
      '--ok':'#22da6e','--ok-fg':'#22da6e','--warn':'#ffcb6b','--z':'#ffcb6b','--z-fg':'#ffcb6b',
      '--danger':'#ef5350','--danger-fg':'#ef5350','--wire-on':'#22da6e'
    }) },

    /* =================== LIGHT =================== */

    { id:'light-plus', name:'VS Code Light+', mode:'light', vars: mkLight({}) },

    { id:'github-light', name:'GitHub Light', mode:'light', vars: mkLight({
      '--bg':'#ffffff','--panel':'#f6f8fa','--panel-2':'#eaeef2','--panel-3':'#d8dee4','--canvas':'#ffffff',
      '--grid':'rgba(27,31,36,.06)','--border':'#d0d7de','--border-2':'#afb8c1',
      '--ink':'#1f2328','--ink-2':'#424a53','--dim':'#6e7781',
      '--accent':'#0969da','--accent-2':'#218bff','--accent-soft':'rgba(9,105,218,.12)',
      '--hover-bg':'#f3f4f6','--hover-border':'#d0d7de',
      '--ok':'#1a7f37','--ok-fg':'#1a7f37','--warn':'#9a6700','--z':'#9a6700','--z-fg':'#9a6700',
      '--danger':'#cf222e','--danger-fg':'#cf222e','--wire-on':'#1a7f37'
    }) },

    { id:'solarized-light', name:'Solarized Light', mode:'light', vars: mkLight({
      '--bg':'#fdf6e3','--panel':'#eee8d5','--panel-2':'#f4ecd8','--panel-3':'#e3dcc8','--canvas':'#fdf6e3',
      '--grid':'rgba(101,123,131,.10)','--border':'#ddd6c1','--border-2':'#c9c3ac',
      '--ink':'#586e75','--ink-2':'#657b83','--dim':'#93a1a1',
      '--accent':'#268bd2','--accent-2':'#2aa198','--accent-soft':'rgba(38,139,210,.12)','--on-accent':'#fdf6e3',
      '--hover-bg':'#eee8d5','--hover-border':'#c9c3ac',
      '--ok':'#859900','--ok-fg':'#859900','--warn':'#b58900','--z':'#cb4b16','--z-fg':'#cb4b16',
      '--danger':'#dc322f','--danger-fg':'#dc322f','--wire-on':'#859900'
    }) },

    { id:'one-light', name:'Atom One Light', mode:'light', vars: mkLight({
      '--bg':'#fafafa','--panel':'#f0f0f1','--panel-2':'#e5e5e6','--panel-3':'#d9d9d9','--canvas':'#fafafa',
      '--grid':'rgba(56,58,66,.07)','--border':'#dbdbdc','--border-2':'#c5c5c6',
      '--ink':'#383a42','--ink-2':'#4f525e','--dim':'#696c77',
      '--accent':'#4078f2','--accent-2':'#0184bc','--accent-soft':'rgba(64,120,242,.12)',
      '--hover-bg':'#e5e5e6','--hover-border':'#c5c5c6',
      '--ok':'#50a14f','--ok-fg':'#50a14f','--warn':'#c18401','--z':'#986801','--z-fg':'#986801',
      '--danger':'#e45649','--danger-fg':'#e45649','--wire-on':'#50a14f'
    }) },

    { id:'catppuccin-latte', name:'Catppuccin Latte', mode:'light', vars: mkLight({
      '--bg':'#eff1f5','--panel':'#e6e9ef','--panel-2':'#dce0e8','--panel-3':'#ccd0da','--canvas':'#eff1f5',
      '--grid':'rgba(76,79,105,.08)','--border':'#dce0e8','--border-2':'#ccd0da',
      '--ink':'#4c4f69','--ink-2':'#5c5f77','--dim':'#8c8fa1',
      '--accent':'#8839ef','--accent-2':'#1e66f5','--accent-soft':'rgba(136,57,239,.12)',
      '--hover-bg':'#dce0e8','--hover-border':'#ccd0da',
      '--ok':'#40a02b','--ok-fg':'#40a02b','--warn':'#df8e1d','--z':'#fe640b','--z-fg':'#fe640b',
      '--danger':'#d20f39','--danger-fg':'#d20f39','--wire-on':'#40a02b'
    }) },

    { id:'gruvbox-light', name:'Gruvbox Light', mode:'light', vars: mkLight({
      '--bg':'#fbf1c7','--panel':'#f9f5d7','--panel-2':'#f2e5bc','--panel-3':'#ebdbb2','--canvas':'#fbf1c7',
      '--grid':'rgba(60,56,54,.07)','--border':'#e4d5a8','--border-2':'#d5c4a1',
      '--ink':'#3c3836','--ink-2':'#504945','--dim':'#7c6f64',
      '--accent':'#b57614','--accent-2':'#af3a03','--accent-soft':'rgba(181,118,20,.14)','--on-accent':'#fbf1c7',
      '--hover-bg':'#f2e5bc','--hover-border':'#d5c4a1',
      '--ok':'#79740e','--ok-fg':'#79740e','--warn':'#b57614','--z':'#af3a03','--z-fg':'#af3a03',
      '--danger':'#9d0006','--danger-fg':'#9d0006','--wire-on':'#79740e'
    }) },

    { id:'quiet-light', name:'VS Code Quiet Light', mode:'light', vars: mkLight({
      '--bg':'#f5f5f5','--panel':'#ececec','--panel-2':'#f0f0f0','--panel-3':'#e4e4e4','--canvas':'#f5f5f5',
      '--grid':'rgba(0,0,0,.05)','--border':'#d9d9d9','--border-2':'#c8c8c8',
      '--ink':'#333333','--ink-2':'#555555','--dim':'#777777',
      '--accent':'#4a85c4','--accent-2':'#3d7ab5','--accent-soft':'rgba(74,133,196,.12)',
      '--hover-bg':'#e4e4e4','--hover-border':'#c8c8c8',
      '--ok':'#4d8b31','--ok-fg':'#4d8b31','--warn':'#a36d00','--z':'#a36d00','--z-fg':'#a36d00',
      '--danger':'#c72e0f','--danger-fg':'#c72e0f','--wire-on':'#4d8b31'
    }) },

    { id:'tokyo-night-day', name:'Tokyo Night Day', mode:'light', vars: mkLight({
      '--bg':'#e1e2e7','--panel':'#d0d5e3','--panel-2':'#c4c8da','--panel-3':'#b4b8cf','--canvas':'#e1e2e7',
      '--grid':'rgba(55,60,71,.08)','--border':'#b4b8cf','--border-2':'#9aa5ce',
      '--ink':'#373c47','--ink-2':'#4a5163','--dim':'#6172a0',
      '--accent':'#2e7de9','--accent-2':'#9854f1','--accent-soft':'rgba(46,125,233,.14)',
      '--hover-bg':'#c4c8da','--hover-border':'#9aa5ce',
      '--ok':'#587539','--ok-fg':'#587539','--warn':'#8f5e15','--z':'#8f5e15','--z-fg':'#8f5e15',
      '--danger':'#d20065','--danger-fg':'#d20065','--wire-on':'#587539'
    }) },

    { id:'nord-light', name:'Nord Light', mode:'light', vars: mkLight({
      '--bg':'#eceff4','--panel':'#e5e9f0','--panel-2':'#d8dee9','--panel-3':'#c7d0dd','--canvas':'#eceff4',
      '--grid':'rgba(46,52,64,.06)','--border':'#d8dee9','--border-2':'#c7d0dd',
      '--ink':'#2e3440','--ink-2':'#3b4252','--dim':'#4c566a',
      '--accent':'#5e81ac','--accent-2':'#81a1c1','--accent-soft':'rgba(94,129,172,.14)',
      '--hover-bg':'#d8dee9','--hover-border':'#c7d0dd',
      '--ok':'#a3be8c','--ok-fg':'#5a6f49','--warn':'#d08770','--z':'#d08770','--z-fg':'#d08770',
      '--danger':'#bf616a','--danger-fg':'#bf616a','--wire-on':'#a3be8c'
    }) },

    { id:'material-light', name:'Material Light', mode:'light', vars: mkLight({
      '--bg':'#fafafa','--panel':'#ffffff','--panel-2':'#f5f5f5','--panel-3':'#eeeeee','--canvas':'#fafafa',
      '--grid':'rgba(0,0,0,.05)','--border':'#e0e0e0','--border-2':'#bdbdbd',
      '--ink':'#212121','--ink-2':'#424242','--dim':'#757575',
      '--accent':'#1976d2','--accent-2':'#42a5f5','--accent-soft':'rgba(25,118,210,.10)',
      '--hover-bg':'#f5f5f5','--hover-border':'#bdbdbd',
      '--ok':'#388e3c','--ok-fg':'#388e3c','--warn':'#f57c00','--z':'#f57c00','--z-fg':'#f57c00',
      '--danger':'#d32f2f','--danger-fg':'#d32f2f','--wire-on':'#388e3c'
    }) }
  ];

  var current = null;

  function find(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return null; }

  function apply(id, persist) {
    var th = find(id) || find('logic-dark') || THEMES[0];
    var r = document.documentElement;
    for (var k = 0; k < KEYS.length; k++) r.style.removeProperty(KEYS[k]);
    for (var key in th.vars) r.style.setProperty(key, th.vars[key]);
    r.setAttribute('data-theme', th.id);
    r.setAttribute('data-mode', th.mode);
    current = th.id;
    if (persist !== false) { try { localStorage.setItem(STORAGE_KEY, th.id); } catch (e) {} }
    var sel = document.getElementById('themeSelect');
    if (sel && sel.value !== th.id) sel.value = th.id;
    return th;
  }

  function saved() { try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } }

  root.LGThemes = {
    THEMES: THEMES,
    KEYS: KEYS,
    apply: apply,
    saved: saved,
    current: function () { return current; },
    list: function (mode) { return mode ? THEMES.filter(function (t) { return t.mode === mode; }) : THEMES.slice(); },
    find: find,
    STORAGE_KEY: STORAGE_KEY
  };
})(typeof self !== 'undefined' ? self : this);
