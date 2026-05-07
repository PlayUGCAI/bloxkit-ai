#!/usr/bin/env node

import path from "node:path";

import YAML from "yaml";

import {
  ensureDir,
  fileExists,
  readYaml,
  slugifyFileName,
  validateAgainstSchema,
  writeJson,
  writeText
} from "./shared.mjs";

export const UI_PREFAB_ALLOWLIST = [
  "Screen",
  "Panel",
  "TopBar",
  "CurrencyPill",
  "Card",
  "ItemGrid",
  "ItemCard",
  "PrimaryButton",
  "SecondaryButton",
  "IconButton",
  "Modal",
  "UpgradeRow",
  "HUDBar",
  "ProgressBar",
  "Tooltip",
  "StatusBadge"
];

export const UI_PREFAB_RECIPES = [
  "shop",
  "inventory",
  "upgrade-menu",
  "settings",
  "daily-rewards",
  "quest-log",
  "leaderboard",
  "hud",
  "popup"
];

const THEME_PROFILE_ALIASES = new Map([
  ["simulator", "simulator"],
  ["tycoon", "tycoon"],
  ["rpg", "rpg"],
  ["fighting", "fighting"],
  ["obby", "obby"],
  ["horror", "horror"]
]);

const BASE_THEME = {
  version: "1.0",
  name: "Roblox Simulator",
  source: "external_spec",
  tokens: {
    colors: {
      background: [72, 191, 248],
      background_alt: [188, 232, 255],
      surface: [248, 248, 246],
      surface_alt: [238, 238, 236],
      text: [255, 255, 255],
      muted: [82, 95, 120],
      accent: [102, 255, 102],
      danger: [255, 107, 107],
      success: [102, 255, 102],
      panel_shell: [248, 248, 246],
      panel_shell_alt: [238, 238, 236],
      panel_shell_border: [44, 90, 122],
      panel_cream: [249, 243, 232],
      panel_cream_alt: [241, 233, 214],
      panel_sky: [91, 199, 255],
      panel_sky_alt: [0, 184, 212],
      hero_surface: [55, 133, 245],
      hero_surface_alt: [28, 99, 198],
      slot_inventory: [249, 243, 232],
      slot_inventory_alt: [241, 233, 214],
      stroke_dark: [35, 56, 79],
      stroke_soft: [89, 99, 122],
      white_text: [255, 255, 255],
      text_dark: [31, 41, 55],
      text_dark_soft: [103, 112, 133],
      green_action: [102, 255, 102],
      green_action_2: [0, 128, 0],
      purple_action: [181, 126, 220],
      purple_action_2: [75, 0, 130],
      cyan_action: [95, 236, 255],
      cyan_action_2: [0, 107, 125],
      red_action: [255, 107, 107],
      red_action_2: [127, 29, 29],
      yellow_feature: [255, 216, 61],
      yellow_feature_2: [246, 180, 37],
      orange_feature: [255, 167, 38],
      orange_feature_2: [245, 124, 0],
      gold_coin: [214, 143, 0],
      shop_blue: [74, 144, 226],
      shop_blue_alt: [46, 92, 138],
      shop_pink: [233, 30, 99],
      shop_pink_alt: [194, 24, 91],
      shop_orange: [255, 167, 38],
      shop_orange_alt: [245, 124, 0],
      selection: [0, 128, 0],
      selection_glow: [102, 255, 102],
      rarity_common: [153, 163, 176],
      rarity_uncommon: [27, 217, 106],
      rarity_rare: [67, 127, 255],
      rarity_epic: [171, 92, 255],
      rarity_legendary: [255, 170, 51]
    },
    numbers: {
      padding: 14,
      gutter: 20,
      shellRadius: 28,
      panelRadius: 24,
      cardRadius: 24,
      buttonRadius: 18,
      badgeRadius: 18,
      slotRadius: 20,
      borderWidth: 4,
      lightBorderWidth: 2,
      depthOffset: 6,
      bodyStrokeTransparency: 0.1
    }
  },
  metadata: {
    sourceOfTruth: "robloxui_engine",
    visualLanguage: "toybox_arcade"
  }
};

const PROFILE_OVERRIDES = {
  simulator: {
    name: "Roblox Simulator",
    colors: {}
  },
  tycoon: {
    name: "Roblox Tycoon",
    colors: {
      background: [120, 198, 255],
      panel_shell_border: [73, 59, 36],
      shop_blue: [211, 164, 63],
      shop_blue_alt: [124, 88, 25],
      shop_pink: [92, 183, 88],
      shop_pink_alt: [45, 112, 41]
    }
  },
  rpg: {
    name: "Roblox RPG",
    colors: {
      background: [94, 117, 191],
      background_alt: [34, 42, 84],
      panel_shell_border: [52, 41, 86],
      shop_pink: [132, 52, 166],
      shop_pink_alt: [89, 31, 112],
      green_action: [76, 208, 116],
      green_action_2: [37, 125, 68]
    }
  },
  fighting: {
    name: "Roblox Fighting",
    colors: {
      background: [255, 157, 87],
      background_alt: [255, 84, 70],
      panel_shell_border: [84, 32, 24],
      shop_blue: [255, 126, 50],
      shop_blue_alt: [178, 67, 12],
      green_action: [255, 200, 68],
      green_action_2: [200, 106, 0]
    }
  },
  obby: {
    name: "Roblox Obby",
    colors: {
      background: [77, 209, 255],
      background_alt: [255, 214, 100],
      panel_shell_border: [34, 79, 115],
      purple_action: [255, 120, 214],
      purple_action_2: [179, 56, 143]
    }
  },
  horror: {
    name: "Roblox Horror",
    colors: {
      background: [26, 31, 43],
      background_alt: [52, 12, 20],
      panel_shell: [237, 234, 229],
      panel_shell_alt: [217, 213, 208],
      panel_shell_border: [88, 22, 31],
      stroke_dark: [35, 15, 18],
      red_action: [205, 56, 56],
      red_action_2: [111, 17, 17]
    }
  }
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeTheme(base, override) {
  const merged = clone(base);
  merged.name = override.name;
  Object.assign(merged.tokens.colors, override.colors ?? {});
  return merged;
}

function titleCase(value) {
  return String(value ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function baseScreen({
  recipe,
  id,
  name,
  themeRef,
  themeProfile,
  width,
  height,
  initialState = {},
  notes = [],
  visualProfile
}) {
  return {
    version: "1.2",
    id,
    name,
    featureId: id,
    source: "external_spec",
    themeRef,
    autoRender: true,
    safeArea: true,
    responsiveProfile: "gamepad_desktop_mobile",
    initialState,
    metadata: {
      uiEngineManaged: true,
      prefabRecipe: recipe,
      prefabCategory: recipe === "hud" ? "hud" : recipe === "popup" ? "modal" : "menu",
      themeProfile,
      visualProfile,
      notes
    },
    layout: {
      position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 },
      anchorX: 0.5,
      anchorY: 0.5,
      width,
      height,
      maxWidth: width,
      maxHeight: height,
      padding: 24,
      spacing: 18
    },
    style: {
      surfaceToken: "panel_shell",
      borderToken: "panel_shell_border",
      borderWidth: 5,
      radiusToken: "shellRadius",
      gradient: {
        fromToken: "panel_shell",
        toToken: "panel_shell_alt",
        rotation: 90
      }
    },
    components: []
  };
}

function textComponent(id, text, options = {}) {
  return {
    id,
    kind: options.kind ?? "Text",
    text,
    size: options.size ?? 18,
    weight: options.weight ?? "bold",
    height: options.height,
    wrap: options.wrap,
    bind: options.bind,
    props: options.props,
    layout: options.layout,
    style: options.style
  };
}

function buttonComponent(id, text, options = {}) {
  return {
    id,
    kind: options.kind ?? "Button",
    text,
    bind: options.bind,
    size: options.size ?? 20,
    weight: options.weight ?? "bold",
    height: options.height ?? 58,
    layout: options.layout,
    style: options.style
  };
}

function panelComponent(id, children, options = {}) {
  return {
    id,
    kind: options.kind ?? "Panel",
    title: options.title,
    text: options.text,
    bind: options.bind,
    layout: options.layout,
    style: options.style,
    children
  };
}

function offerCard(config) {
  const {
    id,
    x,
    y,
    width,
    height,
    title,
    subtitle,
    themeToken,
    themeTokenAlt,
    iconText,
    primaryText,
    secondaryText,
    patternKind = "dots"
  } = config;

  const components = [
    panelComponent(id, [`${id}_title`, `${id}_subtitle`, `${id}_icon`, `${id}_primary`, `${id}_secondary`], {
      layout: {
        position: { xScale: 0, xOffset: x, yScale: 0, yOffset: y },
        size: { xScale: 0, xOffset: width, yScale: 0, yOffset: height }
      },
      style: {
        surfaceToken: themeToken,
        borderToken: "panel_shell_border",
        borderWidth: 6,
        radiusToken: "cardRadius",
        gradient: { fromToken: themeToken, toToken: themeTokenAlt, rotation: 90 },
        pattern: {
          kind: patternKind,
          colorToken: "stroke_dark",
          columns: 5,
          rows: 7,
          size: 18,
          transparency: 0.84
        }
      }
    }),
    textComponent(`${id}_title`, title, {
      size: 24,
      height: 56,
      wrap: true,
      layout: {
        position: { xScale: 0, xOffset: 24, yScale: 0, yOffset: 16 },
        size: { xScale: 1, xOffset: -48, yScale: 0, yOffset: 56 }
      },
      props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.42 },
      style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "arcade" }
    }),
    textComponent(`${id}_subtitle`, subtitle, {
      size: 13,
      height: 44,
      wrap: true,
      layout: {
        position: { xScale: 0, xOffset: 24, yScale: 0, yOffset: 74 },
        size: { xScale: 1, xOffset: -48, yScale: 0, yOffset: 44 }
      },
      props: { shadow: true, shadowOffsetX: 2, shadowOffsetY: 2, shadowColorToken: "stroke_dark", shadowTransparency: 0.5 },
      style: { variant: "text.label", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "arcade" }
    }),
    panelComponent(`${id}_icon`, [`${id}_icon_text`], {
      layout: {
        position: { xScale: 0, xOffset: 24, yScale: 0, yOffset: 156 },
        size: { xScale: 1, xOffset: -48, yScale: 0, yOffset: 178 }
      },
      style: {
        surfaceToken: "panel_cream",
        borderToken: "panel_shell_border",
        borderWidth: 3,
        radiusToken: "panelRadius",
        gradient: { fromToken: "panel_cream", toToken: "panel_cream_alt", rotation: 90 }
      }
    }),
    textComponent(`${id}_icon_text`, iconText, {
      size: 30,
      height: 152,
      wrap: false,
      layout: {
        position: { xScale: 0, xOffset: 0, yScale: 0, yOffset: 10 },
        size: { xScale: 1, xOffset: 0, yScale: 1, yOffset: -20 }
      },
      props: { align: "center" },
      style: { textToken: "text_dark", textStrokeToken: "stroke_dark", fontPreset: "title" }
    }),
    buttonComponent(`${id}_primary`, primaryText, {
      size: 24,
      layout: {
        position: { xScale: 0, xOffset: 22, yScale: 1, yOffset: -142 },
        size: { xScale: 1, xOffset: -44, yScale: 0, yOffset: 60 }
      },
      style: {
        variant: "button.success",
        surfaceToken: "green_action",
        textToken: "white_text",
        borderToken: "green_action_2",
        borderWidth: 5,
        radiusToken: "buttonRadius",
        fontPreset: "button"
      }
    })
  ];

  components.push(buttonComponent(`${id}_secondary`, secondaryText, {
    size: 24,
    layout: {
      position: { xScale: 0, xOffset: 22, yScale: 1, yOffset: -70 },
      size: { xScale: 1, xOffset: -44, yScale: 0, yOffset: 60 }
    },
    style: {
      variant: "button.purple",
      surfaceToken: "purple_action",
      textToken: "white_text",
      borderToken: "purple_action_2",
      borderWidth: 5,
      radiusToken: "buttonRadius",
      fontPreset: "button"
    }
  }));

  return components;
}

function wideOfferCard(config) {
  const {
    id,
    x,
    y,
    width,
    height,
    title,
    subtitle,
    themeToken,
    themeTokenAlt,
    iconText,
    actionText = "",
    patternKind = "dots",
    showAction = false,
    iconWidth = 108,
    iconHeight = 92,
    iconY = null
  } = config;

  const resolvedIconY = iconY ?? (showAction ? height - iconHeight - 108 : height - iconHeight - 24);
  const components = [
    panelComponent(id, [
      `${id}_title`,
      `${id}_subtitle`,
      `${id}_icon`,
      ...(showAction ? [`${id}_primary`] : [])
    ], {
      layout: {
        position: { xScale: 0, xOffset: x, yScale: 0, yOffset: y },
        size: { xScale: 0, xOffset: width, yScale: 0, yOffset: height }
      },
      style: {
        surfaceToken: themeToken,
        borderToken: "panel_shell_border",
        borderWidth: 6,
        radiusToken: "cardRadius",
        gradient: { fromToken: themeToken, toToken: themeTokenAlt, rotation: 90 },
        pattern: {
          kind: patternKind,
          colorToken: "stroke_dark",
          columns: 10,
          rows: 4,
          size: 15,
          transparency: 0.84
        }
      }
    }),
    textComponent(`${id}_title`, title, {
      size: 24,
      height: 46,
      wrap: false,
      layout: {
        position: { xScale: 0, xOffset: 22, yScale: 0, yOffset: 16 },
        size: { xScale: 1, xOffset: -44, yScale: 0, yOffset: 46 }
      },
      props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.42 },
      style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "arcade" }
    }),
    textComponent(`${id}_subtitle`, subtitle, {
      size: 13,
      height: showAction ? 52 : 62,
      wrap: true,
      layout: {
        position: { xScale: 0, xOffset: 22, yScale: 0, yOffset: 56 },
        size: { xScale: 1, xOffset: -44, yScale: 0, yOffset: showAction ? 52 : 62 }
      },
      props: { shadow: true, shadowOffsetX: 2, shadowOffsetY: 2, shadowColorToken: "stroke_dark", shadowTransparency: 0.5 },
      style: { variant: "text.label", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "arcade" }
    }),
    panelComponent(`${id}_icon`, [`${id}_icon_text`], {
      layout: {
        position: { xScale: 0.5, xOffset: Math.floor(-iconWidth / 2), yScale: 0, yOffset: resolvedIconY },
        size: { xScale: 0, xOffset: iconWidth, yScale: 0, yOffset: iconHeight }
      },
      style: {
        surfaceToken: "panel_cream",
        borderToken: "panel_shell_border",
        borderWidth: 3,
        radiusToken: "panelRadius",
        gradient: { fromToken: "panel_cream", toToken: "panel_cream_alt", rotation: 90 }
      }
    }),
    textComponent(`${id}_icon_text`, iconText, {
      size: showAction ? 28 : 24,
      height: iconHeight - 12,
      wrap: false,
      layout: {
        position: { xScale: 0, xOffset: 0, yScale: 0, yOffset: 6 },
        size: { xScale: 1, xOffset: 0, yScale: 1, yOffset: -12 }
      },
      props: { align: "center" },
      style: { textToken: "text_dark", textStrokeToken: "stroke_dark", fontPreset: "title" }
    })
  ];

  if (showAction) {
    components.push(buttonComponent(`${id}_primary`, actionText, {
      size: 24,
      layout: {
        position: { xScale: 0, xOffset: 22, yScale: 1, yOffset: -74 },
        size: { xScale: 1, xOffset: -44, yScale: 0, yOffset: 58 }
      },
      style: {
        variant: "button.success",
        surfaceToken: "green_action",
        textToken: "white_text",
        borderToken: "green_action_2",
        borderWidth: 5,
        radiusToken: "buttonRadius",
        fontPreset: "button"
      }
    }));
  }

  return components;
}

function buildShopPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "shop",
    id: "shop",
    name: "Shop",
    themeRef,
    themeProfile,
    width: 1360,
    height: 660,
    initialState: {
      currency: 10,
      offers: [
        { id: "premium", title: "Premium League!", subtitle: "League badge, $20000", icon: "LEAGUE", primary: "$6,500", secondary: "$150" },
        { id: "gems", title: "Gems Pack!", subtitle: "$500,000 + $50,000", icon: "CHEST", primary: "$6,500", secondary: "$150" },
        { id: "chat", title: "Chat Tag!", subtitle: "Gives you a unique chat tag color!", icon: "CHAT" },
        { id: "gift", title: "Mystery Gift!", subtitle: "Buy it to see what's inside this gift!", icon: "GIFT" },
        { id: "bag", title: "Bag Upgrade!", subtitle: "Upgrades your bag storage from 150 to 160!", icon: "BAG" }
      ]
    },
    visualProfile: `roblox_${themeProfile}_shop_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in shop prefab recipe.",
      description ? `User intent: ${description}` : "Optimized for simulator-style premium shop layouts."
    ]
  });

  screen.style.surfaceTransparency = 0.02;

  screen.components = [
    textComponent("shop_title", "shop!", {
      size: 60,
      height: 80,
      layout: { position: { xScale: 0, xOffset: 34, yScale: 0, yOffset: 20 }, size: { xScale: 0, xOffset: 280, yScale: 0, yOffset: 86 } },
      props: { shadow: true, shadowOffsetX: 5, shadowOffsetY: 5, shadowColorToken: "stroke_dark", shadowTransparency: 0.4 },
      style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "arcade" }
    }),
    buttonComponent("gift_button", "GIFT!", {
      size: 24,
      layout: { position: { xScale: 0, xOffset: 802, yScale: 0, yOffset: 28 }, size: { xScale: 0, xOffset: 182, yScale: 0, yOffset: 70 } },
      style: { variant: "button.cyan", surfaceToken: "cyan_action", borderToken: "cyan_action_2", borderWidth: 5, radiusToken: "buttonRadius", fontPreset: "button", textToken: "white_text" }
    }),
    panelComponent("currency_badge", ["currency_symbol", "currency_value"], {
      layout: {
        flow: "horizontal",
        spacing: 12,
        padding: 14,
        position: { xScale: 0, xOffset: 1000, yScale: 0, yOffset: 28 },
        size: { xScale: 0, xOffset: 204, yScale: 0, yOffset: 70 }
      },
      style: { surfaceToken: "panel_shell", borderToken: "stroke_soft", borderWidth: 4, radiusToken: "buttonRadius" }
    }),
    textComponent("currency_symbol", "$", {
      kind: "PillBadge",
      size: 26,
      height: 48,
      layout: { size: { xScale: 0, xOffset: 56, yScale: 0, yOffset: 46 } },
      style: { surfaceToken: "gold_coin", textToken: "white_text", borderToken: "panel_shell_border", borderWidth: 3, radiusToken: "badgeRadius", fontPreset: "button" }
    }),
    textComponent("currency_value", "10", {
      size: 30,
      height: 48,
      layout: { size: { xScale: 1, xOffset: -68, yScale: 0, yOffset: 48 } },
      style: { textToken: "text_dark", fontPreset: "title" }
    }),
    buttonComponent("plus_button", "+", {
      size: 30,
      layout: { position: { xScale: 0, xOffset: 1224, yScale: 0, yOffset: 28 }, size: { xScale: 0, xOffset: 72, yScale: 0, yOffset: 70 } },
      style: { variant: "button.success", surfaceToken: "green_action", borderToken: "green_action_2", borderWidth: 5, radiusToken: "buttonRadius", fontPreset: "button" }
    }),
    buttonComponent("close_button", "×", {
      size: 30,
      layout: { position: { xScale: 0, xOffset: 1308, yScale: 0, yOffset: 28 }, size: { xScale: 0, xOffset: 72, yScale: 0, yOffset: 70 } },
      style: { variant: "button.danger", surfaceToken: "red_action", borderToken: "red_action_2", borderWidth: 5, radiusToken: "buttonRadius", fontPreset: "button" }
    }),
    ...offerCard({ id: "premium_card", x: 30, y: 118, width: 292, height: 500, title: "PREMIUM LEAGUE!", subtitle: "LEAGUE BADGE, $20000", themeToken: "shop_blue", themeTokenAlt: "shop_blue_alt", iconText: "LEAGUE", primaryText: "$6,500", secondaryText: "$150", patternKind: "rings" }),
    ...offerCard({ id: "gems_card", x: 348, y: 118, width: 292, height: 500, title: "GEMS PACK!", subtitle: "$500,000 + $50,000", themeToken: "shop_pink", themeTokenAlt: "shop_pink_alt", iconText: "CHEST", primaryText: "$6,500", secondaryText: "$150", patternKind: "stars" }),
    ...wideOfferCard({ id: "chat_card", x: 670, y: 118, width: 302, height: 214, title: "CHAT TAG!", subtitle: "GIVES YOU A UNIQUE CHAT TAG COLOR!", themeToken: "shop_orange", themeTokenAlt: "shop_orange_alt", iconText: "CHAT", iconY: 108 }),
    ...wideOfferCard({ id: "gift_card", x: 998, y: 118, width: 302, height: 214, title: "MYSTERY GIFT!", subtitle: "BUY IT TO SEE WHAT'S INSIDE THIS GIFT!", themeToken: "shop_orange", themeTokenAlt: "shop_orange_alt", iconText: "GIFT", iconY: 108 }),
    ...wideOfferCard({ id: "bag_card", x: 670, y: 356, width: 630, height: 262, title: "BAG UPGRADE!", subtitle: "UPGRADES YOUR BAG STORAGE FROM 150 TO 160!", themeToken: "shop_orange", themeTokenAlt: "shop_orange_alt", iconText: "BAG", iconWidth: 132, iconHeight: 92, iconY: 142 })
  ];

  return screen;
}

function buildInventoryPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "inventory",
    id: "inventory",
    name: "Inventory",
    themeRef,
    themeProfile,
    width: 1480,
    height: 820,
    initialState: {
      inventoryItems: [
        { id: "1", label: "Blazing Sword", description: "A legendary blade forged in dragon fire.", quantityLabel: "1x", rarityLabel: "LEGENDARY", rarity: "Legendary", typeLabel: "Weapon", primaryActionLabel: "Equipped", sellLabel: "Sell for 50 Gold", badge: "★", equipped: true },
        { id: "2", label: "Diamond Shield", description: "A shield cut from pure crystal.", quantityLabel: "1x", rarityLabel: "EPIC", rarity: "Epic", typeLabel: "Armor", primaryActionLabel: "Equip", sellLabel: "Sell for 40 Gold", badge: "★", equipped: false },
        { id: "3", label: "Speed Boots", description: "Run faster across the whole map.", quantityLabel: "1x", rarityLabel: "RARE", rarity: "Rare", typeLabel: "Accessory", primaryActionLabel: "Equip", sellLabel: "Sell for 20 Gold", badge: "★", equipped: false },
        { id: "4", label: "Health Potion", description: "Restore health quickly.", quantityLabel: "8x", rarityLabel: "COMMON", rarity: "Common", typeLabel: "Consumable", primaryActionLabel: "Use", sellLabel: "Sell for 10 Gold", badge: "★", equipped: false },
        { id: "5", label: "Magic Scroll", description: "Unleash a spell on nearby enemies.", quantityLabel: "2x", rarityLabel: "EPIC", rarity: "Epic", typeLabel: "Consumable", primaryActionLabel: "Use", sellLabel: "Sell for 80 Gold", badge: "★", equipped: false },
        { id: "6", label: "Golden Crown", description: "A shiny crown with bonus luck.", quantityLabel: "1x", rarityLabel: "LEGENDARY", rarity: "Legendary", typeLabel: "Accessory", primaryActionLabel: "Equip", sellLabel: "Sell for 120 Gold", badge: "★", equipped: false }
      ],
      selectedItem: {
        id: "1",
        label: "Blazing Sword",
        description: "A legendary blade forged in dragon fire.",
        quantityLabel: "1x",
        rarityLabel: "LEGENDARY",
        rarity: "Legendary",
        typeLabel: "Weapon",
        primaryActionLabel: "Equipped",
        sellLabel: "Sell for 50 Gold",
        badge: "★",
        equipped: true
      }
    },
    visualProfile: `roblox_${themeProfile}_inventory_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in inventory prefab recipe.",
      description ? `User intent: ${description}` : "Optimized for simulator-style item collections."
    ]
  });

  screen.components = [
    panelComponent("content_row", ["inventory_panel", "detail_panel"], {
      layout: { flow: "horizontal", spacing: 28, padding: 0, size: { xScale: 1, xOffset: 0, yScale: 1, yOffset: 0 } },
      style: { surfaceToken: "panel_shell", borderWidth: 0, surfaceTransparency: 1 }
    }),
    panelComponent("inventory_panel", ["items_header", "inventory_grid"], {
      layout: { flow: "vertical", spacing: 20, padding: 24, size: { xScale: 0.66, xOffset: 0, yScale: 1, yOffset: 0 } },
      style: { surfaceToken: "panel_shell", borderToken: "panel_shell_border", borderWidth: 3, radiusToken: "panelRadius", surfaceTransparency: 0.01 }
    }),
    {
      id: "items_header",
      kind: "PanelHeader",
      text: "Items",
      size: 32,
      props: { iconText: "⬢" },
      style: { textToken: "white_text", accentToken: "panel_sky", borderToken: "stroke_dark", borderWidth: 3, radiusToken: "badgeRadius", gradient: { fromToken: "panel_sky", toToken: "panel_sky_alt", rotation: 90 } }
    },
    {
      id: "inventory_grid",
      kind: "CardGrid",
      itemsBind: "inventoryItems",
      localSelectStatePath: "selectedItem",
      localSelectMatchField: "id",
      height: 700,
      capacity: 18,
      layout: { flow: "grid", spacing: 18, columns: 6, cellWidth: 128, cellHeight: 128, size: { xScale: 1, xOffset: 0, yScale: 1, yOffset: 0 } },
      style: { surfaceToken: "slot_inventory", selectedSurfaceToken: "panel_sky", textToken: "text_dark", borderToken: "stroke_soft", selectedBorderToken: "selection", borderWidth: 0, radiusToken: "slotRadius", surfaceTransparency: 1 }
    },
    panelComponent("detail_panel", ["detail_hero", "selected_name", "selected_rarity", "description_card", "stats_row", "action_row", "sell_button"], {
      layout: { flow: "vertical", spacing: 20, padding: 24, size: { xScale: 0.34, xOffset: 0, yScale: 1, yOffset: 0 } },
      style: { surfaceToken: "panel_shell", borderToken: "panel_shell_border", borderWidth: 3, radiusToken: "panelRadius", surfaceTransparency: 0.01 }
    }),
    { id: "detail_hero", kind: "DetailHeroCard", itemBind: "selectedItem", height: 228, style: { surfaceToken: "hero_surface", borderToken: "stroke_dark", borderWidth: 3, radiusToken: "cardRadius", gradient: { fromToken: "hero_surface", toToken: "hero_surface_alt", rotation: 90 } } },
    { id: "selected_name", kind: "SectionHeader", bind: "selectedItem.label", size: 30, weight: "bold", props: { align: "center" }, style: { variant: "text.title", textToken: "white_text", textStrokeTransparency: 0 } },
    { id: "selected_rarity", kind: "PillBadge", bind: "selectedItem.rarityLabel", size: 18, weight: "bold", props: { align: "center", rarityBind: "selectedItem.rarity" }, layout: { size: { xScale: 0, xOffset: 180, yScale: 0, yOffset: 38 } }, style: { variant: "badge.rarity", textToken: "white_text" } },
    panelComponent("description_card", ["description_label", "description_body"], {
      layout: { flow: "vertical", spacing: 10, padding: 18, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 146 } },
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius", gradient: { fromToken: "panel_cream", toToken: "panel_cream_alt", rotation: 90 } }
    }),
    textComponent("description_label", "DESCRIPTION", { size: 16, style: { textToken: "text_dark_soft", textStrokeToken: "stroke_dark", textStrokeTransparency: 0.85 } }),
    textComponent("description_body", "", { bind: "selectedItem.description", wrap: true, height: 96, size: 18, style: { textToken: "text_dark", textStrokeToken: "stroke_dark", textStrokeTransparency: 0.9 } }),
    panelComponent("stats_row", ["type_card", "quantity_card"], {
      kind: "ActionButtonRow",
      layout: { flow: "horizontal", spacing: 18, padding: 0, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 112 } },
      style: { surfaceToken: "panel_shell", borderWidth: 0, surfaceTransparency: 1 }
    }),
    { id: "type_card", kind: "StatCard", title: "TYPE", bind: "selectedItem.typeLabel", height: 92, style: { surfaceToken: "panel_cream", textToken: "text_dark", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" } },
    { id: "quantity_card", kind: "StatCard", title: "QUANTITY", bind: "selectedItem.quantityLabel", height: 92, style: { surfaceToken: "panel_cream", textToken: "text_dark", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" } },
    panelComponent("action_row", ["equip_button", "drop_button"], {
      kind: "ActionButtonRow",
      layout: { flow: "horizontal", spacing: 18, padding: 0, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 70 } },
      style: { surfaceToken: "panel_shell", borderWidth: 0, surfaceTransparency: 1 }
    }),
    buttonComponent("equip_button", "", { bind: "selectedItem.primaryActionLabel", size: 20, layout: { size: { xScale: 0.5, xOffset: -9, yScale: 0, yOffset: 62 } }, style: { variant: "button.success", surfaceToken: "green_action", textToken: "white_text", borderToken: "green_action_2", borderWidth: 3, radiusToken: "buttonRadius" } }),
    buttonComponent("drop_button", "Drop", { size: 20, layout: { size: { xScale: 0.5, xOffset: -9, yScale: 0, yOffset: 62 } }, style: { variant: "button.danger", surfaceToken: "red_action", textToken: "white_text", borderToken: "red_action_2", borderWidth: 3, radiusToken: "buttonRadius" } }),
    buttonComponent("sell_button", "", { bind: "selectedItem.sellLabel", size: 22, height: 68, layout: { size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 68 } }, style: { variant: "button.feature", surfaceToken: "yellow_feature", textToken: "white_text", borderToken: "orange_feature_2", borderWidth: 3, radiusToken: "buttonRadius" } })
  ];

  return screen;
}

function buildUpgradeMenuPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "upgrade-menu",
    id: "upgrade_menu",
    name: "UpgradeMenu",
    themeRef,
    themeProfile,
    width: 1260,
    height: 680,
    initialState: {
      upgrades: [
        { id: "damage", title: "Damage Boost", level: "5", progress: 0.62, price: "150 Coins" },
        { id: "speed", title: "Speed Boost", level: "3", progress: 0.4, price: "120 Coins" },
        { id: "luck", title: "Lucky Drops", level: "7", progress: 0.78, price: "250 Coins" }
      ]
    },
    visualProfile: `roblox_${themeProfile}_upgrade_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in upgrade menu prefab recipe.",
      description ? `User intent: ${description}` : "Built for top-level rebirth and progression menus."
    ]
  });

  screen.components = [
    textComponent("upgrade_title", "UPGRADES", {
      size: 56,
      height: 72,
      layout: { position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 20 }, size: { xScale: 0, xOffset: 420, yScale: 0, yOffset: 72 } },
      props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.45 },
      style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" }
    }),
    panelComponent("upgrade_list", ["upgrade_rows"], {
      layout: { flow: "vertical", spacing: 18, padding: 24, position: { xScale: 0, xOffset: 28, yScale: 0, yOffset: 112 }, size: { xScale: 0, xOffset: 760, yScale: 0, yOffset: 530 } },
      style: { surfaceToken: "shop_blue", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_blue", toToken: "shop_blue_alt", rotation: 90 } }
    }),
    {
      id: "upgrade_rows",
      kind: "List",
      items: [
        { label: "Damage Boost", description: "LEVEL 5 • 150 COINS" },
        { label: "Speed Boost", description: "LEVEL 3 • 120 COINS" },
        { label: "Lucky Drops", description: "LEVEL 7 • 250 COINS" }
      ],
      emptyText: "No upgrades unlocked yet.",
      height: 460,
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    },
    panelComponent("upgrade_detail", ["detail_header", "detail_progress", "detail_description", "buy_upgrade"], {
      layout: { flow: "vertical", spacing: 18, padding: 24, position: { xScale: 0, xOffset: 820, yScale: 0, yOffset: 112 }, size: { xScale: 0, xOffset: 412, yScale: 0, yOffset: 530 } },
      style: { surfaceToken: "shop_orange", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_orange", toToken: "shop_orange_alt", rotation: 90 } }
    }),
    textComponent("detail_header", "DAMAGE BOOST", { kind: "SectionHeader", size: 32, height: 42, style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" } }),
    { id: "detail_progress", kind: "ProgressBar", title: "NEXT LEVEL", progress: 0.62, size: 18, style: { surfaceToken: "panel_cream", accentToken: "green_action", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "badgeRadius", textToken: "text_dark" } },
    panelComponent("detail_description", ["detail_copy"], {
      layout: { flow: "vertical", spacing: 8, padding: 16, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 180 } },
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    }),
    textComponent("detail_copy", "Increase your sword damage to clear waves faster and beat bosses more easily.", { wrap: true, size: 18, height: 132, style: { textToken: "text_dark", textStrokeToken: "stroke_dark", textStrokeTransparency: 0.9 } }),
    buttonComponent("buy_upgrade", "BUY UPGRADE", { size: 24, height: 72, style: { variant: "button.success", surfaceToken: "green_action", borderToken: "green_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } })
  ];

  return screen;
}

function buildSettingsPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "settings",
    id: "settings",
    name: "Settings",
    themeRef,
    themeProfile,
    width: 1120,
    height: 640,
    initialState: {
      settingsRows: [
        { label: "Music", description: "On" },
        { label: "SFX", description: "High" },
        { label: "Camera Shake", description: "Off" },
        { label: "Notifications", description: "On" }
      ]
    },
    visualProfile: `roblox_${themeProfile}_settings_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in settings prefab recipe.",
      description ? `User intent: ${description}` : "Built for native options and accessibility screens."
    ]
  });

  screen.components = [
    textComponent("settings_title", "SETTINGS", {
      size: 54,
      height: 70,
      layout: { position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 20 }, size: { xScale: 0, xOffset: 360, yScale: 0, yOffset: 70 } },
      props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.45 },
      style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" }
    }),
    panelComponent("settings_panel", ["settings_list", "settings_actions"], {
      layout: { flow: "vertical", spacing: 18, padding: 24, position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 110 }, size: { xScale: 0, xOffset: 1056, yScale: 0, yOffset: 486 } },
      style: { surfaceToken: "shop_blue", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_blue", toToken: "shop_blue_alt", rotation: 90 } }
    }),
    {
      id: "settings_list",
      kind: "List",
      itemsBind: "settingsRows",
      emptyText: "No settings available.",
      height: 320,
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    },
    panelComponent("settings_actions", ["apply_button", "close_settings"], {
      kind: "ActionButtonRow",
      layout: { flow: "horizontal", spacing: 18, padding: 0, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 82 } },
      style: { surfaceToken: "panel_shell", borderWidth: 0, surfaceTransparency: 1 }
    }),
    buttonComponent("apply_button", "APPLY", { size: 24, layout: { size: { xScale: 0.5, xOffset: -9, yScale: 0, yOffset: 72 } }, style: { variant: "button.success", surfaceToken: "green_action", borderToken: "green_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } }),
    buttonComponent("close_settings", "CLOSE", { size: 24, layout: { size: { xScale: 0.5, xOffset: -9, yScale: 0, yOffset: 72 } }, style: { variant: "button.danger", surfaceToken: "red_action", borderToken: "red_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } })
  ];

  return screen;
}

function buildDailyRewardsPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "daily-rewards",
    id: "daily_rewards",
    name: "DailyRewards",
    themeRef,
    themeProfile,
    width: 1240,
    height: 700,
    initialState: {
      rewardDays: Array.from({ length: 7 }, (_, index) => ({
        label: `DAY ${index + 1}`,
        description: index === 0 ? "CLAIMED" : index === 1 ? "READY" : "LOCKED"
      }))
    },
    visualProfile: `roblox_${themeProfile}_rewards_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in daily rewards prefab recipe.",
      description ? `User intent: ${description}` : "Built for streak and login reward surfaces."
    ]
  });

  screen.components = [
    textComponent("rewards_title", "DAILY REWARDS", { size: 56, height: 72, layout: { position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 20 }, size: { xScale: 0, xOffset: 440, yScale: 0, yOffset: 72 } }, props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.45 }, style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" } }),
    {
      id: "reward_grid",
      kind: "CardGrid",
      itemsBind: "rewardDays",
      height: 470,
      capacity: 7,
      layout: { flow: "grid", spacing: 18, columns: 4, cellWidth: 260, cellHeight: 150, position: { xScale: 0, xOffset: 34, yScale: 0, yOffset: 118 }, size: { xScale: 0, xOffset: 1170, yScale: 0, yOffset: 470 } },
      style: { surfaceToken: "panel_cream", borderToken: "panel_shell_border", borderWidth: 4, radiusToken: "panelRadius", textToken: "text_dark" }
    },
    buttonComponent("claim_button", "CLAIM TODAY'S REWARD", { size: 24, height: 74, layout: { position: { xScale: 0.5, xOffset: -190, yScale: 1, yOffset: -100 }, size: { xScale: 0, xOffset: 380, yScale: 0, yOffset: 74 } }, style: { variant: "button.feature", surfaceToken: "yellow_feature", borderToken: "orange_feature_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } }),
    buttonComponent("close_rewards", "LATER", { size: 24, height: 74, layout: { position: { xScale: 0.5, xOffset: 14, yScale: 1, yOffset: -100 }, size: { xScale: 0, xOffset: 220, yScale: 0, yOffset: 74 } }, style: { variant: "button.neutral", surfaceToken: "cyan_action", borderToken: "cyan_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } })
  ];

  return screen;
}

function buildQuestLogPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "quest-log",
    id: "quest_log",
    name: "QuestLog",
    themeRef,
    themeProfile,
    width: 1300,
    height: 720,
    initialState: {
      quests: [
        { label: "Defeat 10 Slimes", description: "Progress 4 / 10" },
        { label: "Open 3 Chests", description: "Progress 2 / 3" },
        { label: "Reach Zone 5", description: "Progress 1 / 1" }
      ]
    },
    visualProfile: `roblox_${themeProfile}_quests_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in quest log prefab recipe.",
      description ? `User intent: ${description}` : "Built for objective tracking and story/task hubs."
    ]
  });

  screen.components = [
    textComponent("quest_title", "QUEST LOG", { size: 56, height: 72, layout: { position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 20 }, size: { xScale: 0, xOffset: 400, yScale: 0, yOffset: 72 } }, props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.45 }, style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" } }),
    panelComponent("quest_list_panel", ["quest_list"], {
      layout: { flow: "vertical", spacing: 18, padding: 20, position: { xScale: 0, xOffset: 30, yScale: 0, yOffset: 118 }, size: { xScale: 0, xOffset: 420, yScale: 0, yOffset: 552 } },
      style: { surfaceToken: "shop_blue", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_blue", toToken: "shop_blue_alt", rotation: 90 } }
    }),
    {
      id: "quest_list",
      kind: "List",
      itemsBind: "quests",
      emptyText: "No quests active.",
      height: 470,
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    },
    panelComponent("quest_detail_panel", ["quest_detail_title", "quest_detail_body", "quest_reward_title", "quest_reward_bar", "track_button"], {
      layout: { flow: "vertical", spacing: 18, padding: 24, position: { xScale: 0, xOffset: 474, yScale: 0, yOffset: 118 }, size: { xScale: 0, xOffset: 794, yScale: 0, yOffset: 552 } },
      style: { surfaceToken: "shop_orange", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_orange", toToken: "shop_orange_alt", rotation: 90 } }
    }),
    textComponent("quest_detail_title", "DEFEAT 10 SLIMES", { kind: "SectionHeader", size: 32, height: 42, style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" } }),
    panelComponent("quest_detail_body", ["quest_detail_copy"], {
      layout: { flow: "vertical", spacing: 8, padding: 16, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 250 } },
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    }),
    textComponent("quest_detail_copy", "Slimes are spawning near the meadow. Defeat 10 of them to earn a bonus chest and coins.", { wrap: true, size: 20, height: 180, style: { textToken: "text_dark", textStrokeToken: "stroke_dark", textStrokeTransparency: 0.9 } }),
    textComponent("quest_reward_title", "REWARD", { size: 18, height: 30, style: { variant: "text.label", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "arcade" } }),
    { id: "quest_reward_bar", kind: "ProgressBar", title: "BONUS CHEST", progress: 0.75, style: { surfaceToken: "panel_cream", accentToken: "green_action", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "badgeRadius", textToken: "text_dark" } },
    buttonComponent("track_button", "TRACK QUEST", { size: 22, height: 68, style: { variant: "button.success", surfaceToken: "green_action", borderToken: "green_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } })
  ];

  return screen;
}

function buildLeaderboardPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "leaderboard",
    id: "leaderboard",
    name: "Leaderboard",
    themeRef,
    themeProfile,
    width: 1180,
    height: 720,
    initialState: {
      categories: [
        { label: "KILLS", description: "Top fighters" },
        { label: "COINS", description: "Top earners" },
        { label: "LEVEL", description: "Top heroes" }
      ],
      leaderboardRows: [
        { label: "1. PixelKnight", description: "248 KILLS" },
        { label: "2. NovaStar", description: "211 KILLS" },
        { label: "3. ShadowFox", description: "189 KILLS" },
        { label: "4. ByteWizard", description: "167 KILLS" },
        { label: "5. EmberDrake", description: "144 KILLS" },
        { label: "6. RuneSmith", description: "128 KILLS" },
        { label: "7. CometRider", description: "112 KILLS" },
        { label: "8. FrostHowl", description: "98 KILLS" },
        { label: "9. AeroBlitz", description: "82 KILLS" },
        { label: "10. SunChaser", description: "71 KILLS" }
      ]
    },
    visualProfile: `roblox_${themeProfile}_leaderboard_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in leaderboard prefab recipe.",
      description ? `User intent: ${description}` : "Built for top-N player rankings by a configurable stat."
    ]
  });

  screen.components = [
    textComponent("leaderboard_title", "LEADERBOARD", { size: 56, height: 72, layout: { position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 20 }, size: { xScale: 0, xOffset: 480, yScale: 0, yOffset: 72 } }, props: { shadow: true, shadowOffsetX: 4, shadowOffsetY: 4, shadowColorToken: "stroke_dark", shadowTransparency: 0.45 }, style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" } }),
    panelComponent("category_tabs", ["category_list"], {
      kind: "ActionButtonRow",
      layout: { flow: "horizontal", spacing: 14, padding: 0, position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 110 }, size: { xScale: 0, xOffset: 1116, yScale: 0, yOffset: 70 } },
      style: { surfaceToken: "panel_shell", borderWidth: 0, surfaceTransparency: 1 }
    }),
    {
      id: "category_list",
      kind: "List",
      itemsBind: "categories",
      emptyText: "No categories.",
      height: 70,
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    },
    panelComponent("leaderboard_panel", ["leaderboard_header", "leaderboard_list"], {
      layout: { flow: "vertical", spacing: 18, padding: 24, position: { xScale: 0, xOffset: 32, yScale: 0, yOffset: 198 }, size: { xScale: 0, xOffset: 1116, yScale: 0, yOffset: 444 } },
      style: { surfaceToken: "shop_blue", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_blue", toToken: "shop_blue_alt", rotation: 90 } }
    }),
    {
      id: "leaderboard_header",
      kind: "PanelHeader",
      text: "TOP 10 PLAYERS",
      size: 28,
      props: { iconText: "★" },
      style: { textToken: "white_text", accentToken: "yellow_feature", borderToken: "stroke_dark", borderWidth: 3, radiusToken: "badgeRadius", gradient: { fromToken: "yellow_feature", toToken: "yellow_feature_2", rotation: 90 } }
    },
    {
      id: "leaderboard_list",
      kind: "List",
      itemsBind: "leaderboardRows",
      emptyText: "No players ranked yet.",
      height: 340,
      style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" }
    },
    buttonComponent("close_leaderboard", "CLOSE", { size: 24, height: 72, layout: { position: { xScale: 0.5, xOffset: -130, yScale: 1, yOffset: -90 }, size: { xScale: 0, xOffset: 260, yScale: 0, yOffset: 72 } }, style: { variant: "button.danger", surfaceToken: "red_action", borderToken: "red_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } })
  ];

  return screen;
}

function buildHudPrefab(themeRef, themeProfile, description = "") {
  const screen = baseScreen({
    recipe: "hud",
    id: "hud_overlay",
    name: "HudOverlay",
    themeRef,
    themeProfile,
    width: 1120,
    height: 180,
    initialState: {
      coins: 1250,
      gems: 85,
      quest: "Open 3 chests",
      questProgress: 0.66
    },
    visualProfile: `roblox_${themeProfile}_hud_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in HUD prefab recipe.",
      description ? `User intent: ${description}` : "Built for top-of-screen economy and quest overlays."
    ]
  });

  screen.layout = {
    position: { xScale: 0.5, xOffset: 0, yScale: 0, yOffset: 18 },
    anchorX: 0.5,
    anchorY: 0,
    width: 1120,
    height: 180,
    maxWidth: 1120,
    maxHeight: 180,
    padding: 16,
    spacing: 16
  };

  screen.components = [
    panelComponent("hud_shell", ["coins_badge", "gems_badge", "quest_bar"], {
      kind: "TopBar",
      layout: { flow: "horizontal", spacing: 18, padding: 18, size: { xScale: 1, xOffset: 0, yScale: 1, yOffset: 0 } },
      style: { surfaceToken: "panel_shell", borderToken: "panel_shell_border", borderWidth: 5, radiusToken: "buttonRadius", gradient: { fromToken: "panel_shell", toToken: "panel_shell_alt", rotation: 90 } }
    }),
    textComponent("coins_badge", "COINS: 1250", {
      kind: "PillBadge",
      size: 22,
      height: 54,
      layout: { size: { xScale: 0, xOffset: 220, yScale: 0, yOffset: 54 } },
      style: { surfaceToken: "yellow_feature", textToken: "white_text", borderToken: "orange_feature_2", borderWidth: 4, radiusToken: "badgeRadius", fontPreset: "button" }
    }),
    textComponent("gems_badge", "GEMS: 85", {
      kind: "PillBadge",
      size: 22,
      height: 54,
      layout: { size: { xScale: 0, xOffset: 200, yScale: 0, yOffset: 54 } },
      style: { surfaceToken: "purple_action", textToken: "white_text", borderToken: "purple_action_2", borderWidth: 4, radiusToken: "badgeRadius", fontPreset: "button" }
    }),
    { id: "quest_bar", kind: "ProgressBar", title: "QUEST: OPEN 3 CHESTS", progress: 0.66, layout: { size: { xScale: 1, xOffset: -456, yScale: 0, yOffset: 56 } }, style: { surfaceToken: "panel_cream", accentToken: "green_action", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "badgeRadius", textToken: "text_dark" } }
  ];

  return screen;
}

function buildPopupPrefab(themeRef, themeProfile, description = "") {
  const title = description ? titleCase(description.slice(0, 48)) : "ARE YOU SURE?";
  const screen = baseScreen({
    recipe: "popup",
    id: "popup_modal",
    name: "PopupModal",
    themeRef,
    themeProfile,
    width: 760,
    height: 420,
    visualProfile: `roblox_${themeProfile}_popup_v1`,
    notes: [
      "Generated by RobloxUI Engine from the built-in popup prefab recipe.",
      description ? `User intent: ${description}` : "Built for confirmation, warning, and callout surfaces."
    ]
  });

  screen.components = [
    panelComponent("popup_dialog", ["popup_title", "popup_copy", "popup_actions"], {
      kind: "Modal",
      layout: { flow: "vertical", spacing: 20, padding: 24, position: { xScale: 0.5, xOffset: 0, yScale: 0.5, yOffset: 0 }, size: { xScale: 0, xOffset: 660, yScale: 0, yOffset: 320 } },
      style: { surfaceToken: "shop_pink", borderToken: "panel_shell_border", borderWidth: 6, radiusToken: "panelRadius", gradient: { fromToken: "shop_pink", toToken: "shop_pink_alt", rotation: 90 } }
    }),
    textComponent("popup_title", title.toUpperCase(), { kind: "SectionHeader", size: 34, height: 46, props: { align: "center" }, style: { variant: "text.title", textToken: "white_text", textStrokeToken: "stroke_dark", fontPreset: "title" } }),
    panelComponent("popup_copy", ["popup_body"], { layout: { flow: "vertical", spacing: 8, padding: 16, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 132 } }, style: { surfaceToken: "panel_cream", borderToken: "stroke_soft", borderWidth: 2, radiusToken: "panelRadius" } }),
    textComponent("popup_body", "This action will update your UI setup and keep your Roblox project aligned with the engine-generated screen recipe.", { wrap: true, size: 20, height: 96, props: { align: "center" }, style: { textToken: "text_dark", textStrokeToken: "stroke_dark", textStrokeTransparency: 0.9 } }),
    panelComponent("popup_actions", ["popup_confirm", "popup_cancel"], { kind: "ActionButtonRow", layout: { flow: "horizontal", spacing: 18, padding: 0, size: { xScale: 1, xOffset: 0, yScale: 0, yOffset: 76 } }, style: { surfaceToken: "panel_shell", borderWidth: 0, surfaceTransparency: 1 } }),
    buttonComponent("popup_confirm", "CONFIRM", { size: 24, layout: { size: { xScale: 0.5, xOffset: -9, yScale: 0, yOffset: 72 } }, style: { variant: "button.success", surfaceToken: "green_action", borderToken: "green_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } }),
    buttonComponent("popup_cancel", "CANCEL", { size: 24, layout: { size: { xScale: 0.5, xOffset: -9, yScale: 0, yOffset: 72 } }, style: { variant: "button.danger", surfaceToken: "red_action", borderToken: "red_action_2", borderWidth: 5, radiusToken: "buttonRadius", textToken: "white_text", fontPreset: "button" } })
  ];

  return screen;
}

export function normalizeThemeProfile(themeProfile = "simulator") {
  return THEME_PROFILE_ALIASES.get(String(themeProfile).toLowerCase()) ?? "simulator";
}

export function createRobloxUiTheme(themeProfile = "simulator") {
  const profile = normalizeThemeProfile(themeProfile);
  const theme = mergeTheme(BASE_THEME, PROFILE_OVERRIDES[profile] ?? PROFILE_OVERRIDES.simulator);
  theme.id = `roblox_${profile}`;
  theme.metadata.themeProfile = profile;
  return theme;
}

export function uiEngineDocumentPath(projectDir) {
  return path.join(projectDir, "specs", "ui-engine", "document.yaml");
}

export async function readUiEngineDocument(projectDir) {
  const filePath = uiEngineDocumentPath(projectDir);
  if (!(await fileExists(filePath))) {
    return { filePath, document: null };
  }
  const document = await readYaml(filePath);
  await validateAgainstSchema("ui-engine.schema.json", document, path.relative(projectDir, filePath));
  return { filePath, document };
}

export function createUiEngineDocument(themeRef) {
  return {
    version: "1.0",
    meta: {
      source: "robloxui_engine",
      defaultTheme: themeRef,
      previewRenderer: "svg_v1",
      prefabFirst: true,
      legacyImportsFrozen: true
    },
    tokens: {
      activeTheme: themeRef,
      availableThemes: ["roblox_simulator", "roblox_tycoon", "roblox_rpg", "roblox_fighting", "roblox_obby", "roblox_horror"],
      allowlistedComponents: UI_PREFAB_ALLOWLIST
    },
    assets: {
      skinKit: [
        { id: "panel_base", type: "nine-slice", imageRef: "pending://panel_base_9slice", sliceCenter: [32, 32, 96, 96] },
        { id: "panel_shadow", type: "nine-slice", imageRef: "pending://panel_shadow_9slice", sliceCenter: [32, 32, 96, 96] },
        { id: "button_primary", type: "nine-slice", imageRef: "pending://button_primary_9slice", sliceCenter: [24, 24, 72, 72] },
        { id: "button_secondary", type: "nine-slice", imageRef: "pending://button_secondary_9slice", sliceCenter: [24, 24, 72, 72] },
        { id: "badge_pill", type: "nine-slice", imageRef: "pending://badge_pill_9slice", sliceCenter: [16, 16, 48, 48] }
      ],
      iconAtlases: [
        { id: "default_arcade", type: "atlas", imageRef: "pending://icon_set", note: "Replace pending assets with the shipped skin kit when available." }
      ]
    },
    responsive: {
      phone: { uiScale: 0.78, shellMaxWidth: 1120, gridColumns: 2 },
      tablet: { uiScale: 0.9, shellMaxWidth: 1280, gridColumns: 3 },
      desktop: { uiScale: 1, shellMaxWidth: 1400, gridColumns: 4 }
    },
    motion: {
      presets: {
        panel_enter: { kind: "spring_up", durationMs: 220 },
        button_press: { kind: "press_pop", durationMs: 120 },
        toast_in: { kind: "slide_down", durationMs: 180 }
      }
    },
    screens: []
  };
}

export async function ensureRobloxUiTheme(projectDir, themeProfile = "simulator") {
  const theme = createRobloxUiTheme(themeProfile);
  const filePath = path.join(projectDir, "specs", "ui-theme", `${theme.id}.yaml`);
  await writeText(filePath, YAML.stringify(theme));
  return { filePath, theme };
}

export function buildPrefabScreen(prefabName, options = {}) {
  const themeProfile = normalizeThemeProfile(options.themeProfile);
  const themeRef = options.themeRef ?? `roblox_${themeProfile}`;
  switch (prefabName) {
    case "shop":
      return buildShopPrefab(themeRef, themeProfile, options.description);
    case "inventory":
      return buildInventoryPrefab(themeRef, themeProfile, options.description);
    case "upgrade-menu":
      return buildUpgradeMenuPrefab(themeRef, themeProfile, options.description);
    case "settings":
      return buildSettingsPrefab(themeRef, themeProfile, options.description);
    case "daily-rewards":
      return buildDailyRewardsPrefab(themeRef, themeProfile, options.description);
    case "quest-log":
      return buildQuestLogPrefab(themeRef, themeProfile, options.description);
    case "leaderboard":
      return buildLeaderboardPrefab(themeRef, themeProfile, options.description);
    case "hud":
      return buildHudPrefab(themeRef, themeProfile, options.description);
    case "popup":
      return buildPopupPrefab(themeRef, themeProfile, options.description);
    default:
      throw new Error(`Unsupported RobloxUI prefab recipe: ${prefabName}`);
  }
}

export function classifyCustomUiIntent(description = "") {
  const normalized = String(description).toLowerCase();
  if (/(inventory|backpack|bag|equipment|loadout|items)/.test(normalized)) {
    return { recipe: "inventory", title: "CustomInventory", reason: "Matched inventory/backpack keywords." };
  }
  if (/(shop|store|purchase|buy|bundle|pack|gamepass|merchant)/.test(normalized)) {
    return { recipe: "shop", title: "CustomShop", reason: "Matched shop/store keywords." };
  }
  if (/(upgrade|boost|rebirth|evolve|enhance|level up)/.test(normalized)) {
    return { recipe: "upgrade-menu", title: "CustomUpgradeMenu", reason: "Matched upgrade/progression keywords." };
  }
  if (/(quest|mission|objective|task|journal)/.test(normalized)) {
    return { recipe: "quest-log", title: "CustomQuestLog", reason: "Matched quest/objective keywords." };
  }
  if (/(leaderboard|leaderboards|ranking|rankings|top players|scoreboard)/.test(normalized)) {
    return { recipe: "leaderboard", title: "CustomLeaderboard", reason: "Matched leaderboard/ranking keywords." };
  }
  if (/(reward|daily|streak|calendar|login)/.test(normalized)) {
    return { recipe: "daily-rewards", title: "CustomDailyRewards", reason: "Matched reward/streak keywords." };
  }
  if (/(hud|overlay|status|health|coins|currency|tracker)/.test(normalized)) {
    return { recipe: "hud", title: "CustomHud", reason: "Matched HUD/status keywords." };
  }
  if (/(settings|options|audio|video|controls|accessibility)/.test(normalized)) {
    return { recipe: "settings", title: "CustomSettings", reason: "Matched settings/options keywords." };
  }
  return { recipe: "popup", title: "CustomPopup", reason: "Defaulted to popup/modal because no stronger prefab match was found." };
}

export function validatePrefabAllowlist(screen) {
  const compiledAllowlist = new Set([
    ...UI_PREFAB_ALLOWLIST,
    "Text",
    "Button",
    "PanelHeader",
    "PillBadge",
    "SectionHeader",
    "ActionButtonRow",
    "CardGrid",
    "DetailHeroCard",
    "StatCard",
    "List"
  ]);
  const disallowed = [];
  for (const component of screen.components ?? []) {
    const logicalKind = component.metadata?.logicalKind ?? component.kind;
    if (!compiledAllowlist.has(logicalKind) && !compiledAllowlist.has(component.kind)) {
      disallowed.push(`${component.id}:${component.kind}`);
    }
  }
  if (disallowed.length > 0) {
    throw new Error(`Prefab screen contains unsupported components: ${disallowed.join(", ")}`);
  }
}

export async function upsertUiEngineDocument(projectDir, screen, themeRef, themeProfile) {
  const { filePath, document: existingDocument } = await readUiEngineDocument(projectDir);
  const document = existingDocument ?? createUiEngineDocument(themeRef);
  document.meta.defaultTheme = themeRef;
  document.tokens.activeTheme = themeRef;

  const previewStem = slugifyFileName(screen.id);
  const nextRecord = {
    id: `Screen.${titleCase(screen.id).replace(/\s+/g, "")}`,
    name: screen.name,
    recipe: screen.metadata?.prefabRecipe ?? "custom",
    specPath: `specs/ui-screen/${previewStem}.yaml`,
    previewSvgPath: `reports/ui-preview/${previewStem}.svg`,
    previewHtmlPath: `reports/ui-preview/${previewStem}.html`,
    themeRef,
    themeProfile
  };

  const existingIndex = document.screens.findIndex((entry) => entry.id === nextRecord.id || entry.specPath === nextRecord.specPath);
  if (existingIndex >= 0) {
    document.screens[existingIndex] = nextRecord;
  } else {
    document.screens.push(nextRecord);
  }

  await validateAgainstSchema("ui-engine.schema.json", document, path.relative(projectDir, filePath));
  await writeText(filePath, YAML.stringify(document));
  return { filePath, document };
}

function color(theme, token, fallback = [255, 255, 255]) {
  return theme.tokens.colors[token] ?? fallback;
}

function rgbCss(rgb) {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function rectSvg({ x, y, width, height, fill, stroke, strokeWidth = 0, rx = 0 }) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${rx}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${strokeWidth}"` : ""} />`;
}

function textSvg({ x, y, text, size, fill, anchor = "start", weight = 900 }) {
  const escaped = String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="Fredoka, Comic Sans MS, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${escaped}</text>`;
}

function defsForPreview(theme) {
  const gradients = [
    ["bg", color(theme, "background"), color(theme, "background_alt")],
    ["shell", color(theme, "panel_shell"), color(theme, "panel_shell_alt")],
    ["blue", color(theme, "shop_blue"), color(theme, "shop_blue_alt")],
    ["pink", color(theme, "shop_pink"), color(theme, "shop_pink_alt")],
    ["orange", color(theme, "shop_orange"), color(theme, "shop_orange_alt")],
    ["green", color(theme, "green_action"), color(theme, "green_action_2")],
    ["purple", color(theme, "purple_action"), color(theme, "purple_action_2")],
    ["cyan", color(theme, "cyan_action"), color(theme, "cyan_action_2")],
    ["red", color(theme, "red_action"), color(theme, "red_action_2")],
    ["yellow", color(theme, "yellow_feature"), color(theme, "orange_feature_2")],
    ["cream", color(theme, "panel_cream"), color(theme, "panel_cream_alt")]
  ];
  const stops = gradients
    .map(([id, from, to]) => `<linearGradient id="${id}" x1="0%" x2="0%" y1="0%" y2="100%"><stop offset="0%" stop-color="${rgbCss(from)}" /><stop offset="50%" stop-color="${rgbCss(from)}" /><stop offset="50%" stop-color="${rgbCss(to)}" /><stop offset="100%" stop-color="${rgbCss(to)}" /></linearGradient>`)
    .join("");
  return `<defs>${stops}</defs>`;
}

function renderShopPreview(screen, theme) {
  const offers = screen.initialState?.offers ?? [];
  const shellX = 40;
  const shellY = 75;
  const positions = [
    { x: shellX + 30, y: shellY + 118, width: 292, height: 500, gradient: "blue", icon: "LEAGUE" },
    { x: shellX + 348, y: shellY + 118, width: 292, height: 500, gradient: "pink", icon: "CHEST" },
    { x: shellX + 670, y: shellY + 118, width: 302, height: 214, gradient: "orange", icon: "CHAT", iconX: shellX + 761, iconY: shellY + 226, iconW: 120, iconH: 94 },
    { x: shellX + 998, y: shellY + 118, width: 302, height: 214, gradient: "orange", icon: "GIFT", iconX: shellX + 1089, iconY: shellY + 226, iconW: 120, iconH: 94 },
    { x: shellX + 670, y: shellY + 356, width: 630, height: 262, gradient: "orange", icon: "BAG", iconX: shellX + 919, iconY: shellY + 498, iconW: 132, iconH: 92 }
  ];

  const cards = offers.map((offer, index) => {
    const pos = positions[index];
    if (!pos) {
      return "";
    }
    const isTall = pos.height > 300;
    return [
      rectSvg({ x: pos.x, y: pos.y, width: pos.width, height: pos.height, rx: 24, fill: `url(#${pos.gradient})`, stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 6 }),
      textSvg({ x: pos.x + 24, y: pos.y + 44, text: String(offer.title).toUpperCase(), size: 22, fill: rgbCss(color(theme, "white_text")) }),
      textSvg({ x: pos.x + 24, y: pos.y + 84, text: String(offer.subtitle).toUpperCase(), size: 12, fill: rgbCss(color(theme, "white_text")), weight: 700 }),
      rectSvg({ x: isTall ? pos.x + 26 : pos.iconX, y: isTall ? pos.y + 184 : pos.iconY, width: isTall ? pos.width - 52 : pos.iconW, height: isTall ? 178 : pos.iconH, rx: 22, fill: "url(#cream)", stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 3 }),
      textSvg({ x: isTall ? pos.x + pos.width / 2 : pos.iconX + pos.iconW / 2, y: isTall ? pos.y + 290 : pos.iconY + pos.iconH / 2 + 8, text: pos.icon, size: isTall ? 32 : 26, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" }),
      ...(isTall
        ? [
            rectSvg({ x: pos.x + 22, y: pos.y + pos.height - 138, width: pos.width - 44, height: 60, rx: 18, fill: "url(#green)", stroke: rgbCss(color(theme, "green_action_2")), strokeWidth: 5 }),
            textSvg({ x: pos.x + pos.width / 2, y: pos.y + pos.height - 98, text: String(offer.primary).toUpperCase(), size: 24, fill: rgbCss(color(theme, "white_text")), anchor: "middle" }),
            rectSvg({ x: pos.x + 22, y: pos.y + pos.height - 66, width: pos.width - 44, height: 60, rx: 18, fill: "url(#purple)", stroke: rgbCss(color(theme, "purple_action_2")), strokeWidth: 5 }),
            textSvg({ x: pos.x + pos.width / 2, y: pos.y + pos.height - 24, text: String(offer.secondary).toUpperCase(), size: 24, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })
          ]
        : [])
    ].join("");
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="810" viewBox="0 0 1440 810">${defsForPreview(theme)}${rectSvg({ x: 0, y: 0, width: 1440, height: 810, fill: "url(#bg)" })}${rectSvg({ x: 24, y: 24, width: 1392, height: 760, rx: 28, fill: "url(#shell)", stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 8 })}${textSvg({ x: 74, y: 118, text: "shop!", size: 74, fill: rgbCss(color(theme, "white_text")) })}${rectSvg({ x: 818, y: 42, width: 210, height: 74, rx: 18, fill: "url(#cyan)", stroke: rgbCss(color(theme, "cyan_action_2")), strokeWidth: 5 })}${textSvg({ x: 924, y: 92, text: "GIFT!", size: 26, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${rectSvg({ x: 1040, y: 42, width: 228, height: 74, rx: 18, fill: rgbCss(color(theme, "shell")), stroke: rgbCss(color(theme, "stroke_soft")), strokeWidth: 5 })}${rectSvg({ x: 1058, y: 60, width: 58, height: 40, rx: 18, fill: rgbCss(color(theme, "gold_coin")), stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 3 })}${textSvg({ x: 1087, y: 88, text: "$", size: 28, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${textSvg({ x: 1170, y: 92, text: String(screen.initialState?.currency ?? 10), size: 28, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" })}${rectSvg({ x: 1288, y: 42, width: 82, height: 74, rx: 18, fill: "url(#green)", stroke: rgbCss(color(theme, "green_action_2")), strokeWidth: 5 })}${textSvg({ x: 1329, y: 92, text: "+", size: 34, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${rectSvg({ x: 1384, y: 42, width: 32, height: 74, rx: 18, fill: "url(#red)", stroke: rgbCss(color(theme, "red_action_2")), strokeWidth: 5 })}${cards}</svg>`;
}

function renderInventoryPreview(screen, theme) {
  const items = screen.initialState?.inventoryItems ?? [];
  const selected = screen.initialState?.selectedItem ?? items[0] ?? {};
  const cell = 96;
  const grid = items.slice(0, 8).map((item, index) => {
    const column = index % 4;
    const row = Math.floor(index / 4);
    const x = 64 + column * 118;
    const y = 166 + row * 118;
    return [
      rectSvg({ x, y, width: cell, height: cell, rx: 18, fill: "url(#cream)", stroke: rgbCss(color(theme, index === 0 ? "selection" : "stroke_soft")), strokeWidth: index === 0 ? 4 : 2 }),
      textSvg({ x: x + cell / 2, y: y + 58, text: String(item.badge ?? "★"), size: 26, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" }),
      textSvg({ x: x + 18, y: y + 24, text: String(item.rarityLabel ?? "").slice(0, 1), size: 12, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" }),
      rectSvg({ x: x + cell - 34, y: y + cell - 32, width: 26, height: 22, rx: 10, fill: rgbCss(color(theme, "panel_shell_border")) }),
      textSvg({ x: x + cell - 21, y: y + cell - 15, text: String(item.quantityLabel ?? "").replace(/x/i, ""), size: 11, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })
    ].join("");
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="810" viewBox="0 0 1440 810">${defsForPreview(theme)}${rectSvg({ x: 0, y: 0, width: 1440, height: 810, fill: "url(#bg)" })}${rectSvg({ x: 44, y: 36, width: 1352, height: 738, rx: 28, fill: "url(#shell)", stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 8 })}${rectSvg({ x: 64, y: 56, width: 868, height: 698, rx: 24, fill: rgbCss(color(theme, "panel_shell")), stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 4 })}${rectSvg({ x: 962, y: 56, width: 394, height: 698, rx: 24, fill: rgbCss(color(theme, "panel_shell")), stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 4 })}${rectSvg({ x: 88, y: 84, width: 220, height: 58, rx: 18, fill: "url(#cyan)", stroke: rgbCss(color(theme, "cyan_action_2")), strokeWidth: 4 })}${textSvg({ x: 198, y: 122, text: "ITEMS", size: 28, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${grid}${rectSvg({ x: 1012, y: 92, width: 292, height: 228, rx: 24, fill: "url(#blue)", stroke: rgbCss(color(theme, "stroke_dark")), strokeWidth: 3 })}${textSvg({ x: 1158, y: 222, text: String(selected.badge ?? "★"), size: 54, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${textSvg({ x: 1158, y: 372, text: String(selected.label ?? "ITEM").toUpperCase(), size: 34, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${rectSvg({ x: 1080, y: 390, width: 156, height: 36, rx: 14, fill: rgbCss(color(theme, "green_action")), stroke: rgbCss(color(theme, "green_action_2")), strokeWidth: 2 })}${textSvg({ x: 1158, y: 414, text: String(selected.rarityLabel ?? "").toUpperCase(), size: 18, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })}${rectSvg({ x: 1006, y: 450, width: 308, height: 150, rx: 20, fill: "url(#cream)", stroke: rgbCss(color(theme, "stroke_soft")), strokeWidth: 2 })}${textSvg({ x: 1028, y: 482, text: "DESCRIPTION", size: 16, fill: rgbCss(color(theme, "text_dark_soft")) })}${textSvg({ x: 1028, y: 526, text: String(selected.description ?? "").toUpperCase(), size: 18, fill: rgbCss(color(theme, "text_dark")) })}${rectSvg({ x: 1006, y: 622, width: 146, height: 86, rx: 18, fill: "url(#cream)", stroke: rgbCss(color(theme, "stroke_soft")), strokeWidth: 2 })}${rectSvg({ x: 1168, y: 622, width: 146, height: 86, rx: 18, fill: "url(#cream)", stroke: rgbCss(color(theme, "stroke_soft")), strokeWidth: 2 })}${textSvg({ x: 1080, y: 656, text: "TYPE", size: 16, fill: rgbCss(color(theme, "text_dark_soft")), anchor: "middle" })}${textSvg({ x: 1080, y: 690, text: String(selected.typeLabel ?? "").toUpperCase(), size: 24, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" })}${textSvg({ x: 1240, y: 656, text: "QUANTITY", size: 16, fill: rgbCss(color(theme, "text_dark_soft")), anchor: "middle" })}${textSvg({ x: 1240, y: 690, text: String(selected.quantityLabel ?? "").toUpperCase(), size: 24, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" })}</svg>`;
}

function renderShopPreviewV2(screen, theme) {
  const offers = screen.initialState?.offers ?? [];
  const shellX = 40;
  const shellY = 75;
  const positions = [
    { x: shellX + 30, y: shellY + 118, width: 292, height: 500, gradient: "blue", icon: "LEAGUE" },
    { x: shellX + 348, y: shellY + 118, width: 292, height: 500, gradient: "pink", icon: "CHEST" },
    { x: shellX + 670, y: shellY + 118, width: 302, height: 214, gradient: "orange", icon: "CHAT", iconX: shellX + 761, iconY: shellY + 226, iconW: 120, iconH: 94 },
    { x: shellX + 998, y: shellY + 118, width: 302, height: 214, gradient: "orange", icon: "GIFT", iconX: shellX + 1089, iconY: shellY + 226, iconW: 120, iconH: 94 },
    { x: shellX + 670, y: shellY + 356, width: 630, height: 262, gradient: "orange", icon: "BAG", iconX: shellX + 919, iconY: shellY + 498, iconW: 132, iconH: 92 }
  ];

  const cards = offers.map((offer, index) => {
    const pos = positions[index];
    if (!pos) {
      return "";
    }

    const isTall = pos.height > 300;
    return [
      rectSvg({ x: pos.x, y: pos.y, width: pos.width, height: pos.height, rx: 24, fill: `url(#${pos.gradient})`, stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 6 }),
      textSvg({ x: pos.x + 24, y: pos.y + 44, text: String(offer.title).toUpperCase(), size: 22, fill: rgbCss(color(theme, "white_text")) }),
      textSvg({ x: pos.x + 24, y: pos.y + 84, text: String(offer.subtitle).toUpperCase(), size: 12, fill: rgbCss(color(theme, "white_text")), weight: 700 }),
      rectSvg({ x: isTall ? pos.x + 26 : pos.iconX, y: isTall ? pos.y + 184 : pos.iconY, width: isTall ? pos.width - 52 : pos.iconW, height: isTall ? 178 : pos.iconH, rx: 22, fill: "url(#cream)", stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 3 }),
      textSvg({ x: isTall ? pos.x + pos.width / 2 : pos.iconX + pos.iconW / 2, y: isTall ? pos.y + 290 : pos.iconY + pos.iconH / 2 + 8, text: pos.icon, size: isTall ? 32 : 26, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" }),
      ...(isTall
        ? [
            rectSvg({ x: pos.x + 22, y: pos.y + pos.height - 138, width: pos.width - 44, height: 60, rx: 18, fill: "url(#green)", stroke: rgbCss(color(theme, "green_action_2")), strokeWidth: 5 }),
            textSvg({ x: pos.x + pos.width / 2, y: pos.y + pos.height - 98, text: String(offer.primary).toUpperCase(), size: 24, fill: rgbCss(color(theme, "white_text")), anchor: "middle" }),
            rectSvg({ x: pos.x + 22, y: pos.y + pos.height - 66, width: pos.width - 44, height: 60, rx: 18, fill: "url(#purple)", stroke: rgbCss(color(theme, "purple_action_2")), strokeWidth: 5 }),
            textSvg({ x: pos.x + pos.width / 2, y: pos.y + pos.height - 24, text: String(offer.secondary).toUpperCase(), size: 24, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })
          ]
        : [])
    ].join("");
  }).join("");

  const headerSvg = [
    rectSvg({ x: shellX, y: shellY, width: 1360, height: 660, rx: 28, fill: "url(#shell)", stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 8 }),
    textSvg({ x: shellX + 34, y: shellY + 88, text: "shop!", size: 74, fill: rgbCss(color(theme, "white_text")) }),
    rectSvg({ x: shellX + 802, y: shellY + 28, width: 182, height: 70, rx: 18, fill: "url(#cyan)", stroke: rgbCss(color(theme, "cyan_action_2")), strokeWidth: 5 }),
    textSvg({ x: shellX + 893, y: shellY + 75, text: "GIFT!", size: 26, fill: rgbCss(color(theme, "white_text")), anchor: "middle" }),
    rectSvg({ x: shellX + 1000, y: shellY + 28, width: 204, height: 70, rx: 18, fill: "url(#shell)", stroke: rgbCss(color(theme, "stroke_soft")), strokeWidth: 5 }),
    rectSvg({ x: shellX + 1018, y: shellY + 42, width: 56, height: 46, rx: 18, fill: rgbCss(color(theme, "gold_coin")), stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 3 }),
    textSvg({ x: shellX + 1046, y: shellY + 73, text: "$", size: 28, fill: rgbCss(color(theme, "white_text")), anchor: "middle" }),
    textSvg({ x: shellX + 1116, y: shellY + 76, text: String(screen.initialState?.currency ?? 10), size: 32, fill: rgbCss(color(theme, "text_dark")), anchor: "middle" }),
    rectSvg({ x: shellX + 1224, y: shellY + 28, width: 72, height: 70, rx: 18, fill: "url(#green)", stroke: rgbCss(color(theme, "green_action_2")), strokeWidth: 5 }),
    textSvg({ x: shellX + 1260, y: shellY + 76, text: "+", size: 34, fill: rgbCss(color(theme, "white_text")), anchor: "middle" }),
    rectSvg({ x: shellX + 1308, y: shellY + 28, width: 72, height: 70, rx: 18, fill: "url(#red)", stroke: rgbCss(color(theme, "red_action_2")), strokeWidth: 5 }),
    textSvg({ x: shellX + 1344, y: shellY + 76, text: "×", size: 34, fill: rgbCss(color(theme, "white_text")), anchor: "middle" })
  ].join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="810" viewBox="0 0 1440 810">${defsForPreview(theme)}${rectSvg({ x: 0, y: 0, width: 1440, height: 810, fill: "url(#bg)" })}${headerSvg}${cards}</svg>`;
}

function renderSimpleScreenPreview(screen, theme, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="810" viewBox="0 0 1440 810">${defsForPreview(theme)}${rectSvg({ x: 0, y: 0, width: 1440, height: 810, fill: "url(#bg)" })}${rectSvg({ x: 96, y: 78, width: 1248, height: 654, rx: 28, fill: "url(#shell)", stroke: rgbCss(color(theme, "panel_shell_border")), strokeWidth: 8 })}${textSvg({ x: 160, y: 158, text: title, size: 56, fill: rgbCss(color(theme, "white_text")) })}${textSvg({ x: 160, y: 220, text: String(screen.metadata?.notes?.[0] ?? "Prefab preview").toUpperCase(), size: 20, fill: rgbCss(color(theme, "text_dark")) })}</svg>`;
}

function previewSvgForScreen(screen, theme) {
  switch (screen.metadata?.prefabRecipe) {
    case "shop":
      return renderShopPreviewV2(screen, theme);
    case "inventory":
      return renderInventoryPreview(screen, theme);
    case "upgrade-menu":
      return renderSimpleScreenPreview(screen, theme, "UPGRADES");
    case "settings":
      return renderSimpleScreenPreview(screen, theme, "SETTINGS");
    case "daily-rewards":
      return renderSimpleScreenPreview(screen, theme, "DAILY REWARDS");
    case "quest-log":
      return renderSimpleScreenPreview(screen, theme, "QUEST LOG");
    case "leaderboard":
      return renderSimpleScreenPreview(screen, theme, "LEADERBOARD");
    case "hud":
      return renderSimpleScreenPreview(screen, theme, "HUD OVERLAY");
    case "popup":
      return renderSimpleScreenPreview(screen, theme, "POPUP");
    default:
      return renderSimpleScreenPreview(screen, theme, titleCase(screen.name ?? screen.id));
  }
}

function previewHtmlForScreen(screen, theme, svgFileName) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${screen.name} Preview</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: linear-gradient(to bottom, ${rgbCss(color(theme, "background"))}, ${rgbCss(color(theme, "background_alt"))});
        font-family: Fredoka, "Comic Sans MS", sans-serif;
      }
      main {
        width: min(92vw, 1440px);
        padding: 20px;
      }
      img {
        width: 100%;
        height: auto;
        display: block;
      }
    </style>
  </head>
  <body>
    <main>
      <img src="./${svgFileName}" alt="${screen.name} preview" />
    </main>
  </body>
</html>
`;
}

export async function writePreviewArtifacts(projectDir, screen, theme) {
  const outputDir = path.join(projectDir, "reports", "ui-preview");
  await ensureDir(outputDir);

  const stem = slugifyFileName(screen.id);
  const svgPath = path.join(outputDir, `${stem}.svg`);
  const htmlPath = path.join(outputDir, `${stem}.html`);
  const manifestPath = path.join(outputDir, `${stem}.json`);
  const svg = previewSvgForScreen(screen, theme);
  const html = previewHtmlForScreen(screen, theme, `${stem}.svg`);

  await writeText(svgPath, `${svg}\n`);
  await writeText(htmlPath, html);
  await writeJson(manifestPath, {
    screenId: screen.id,
    screenName: screen.name,
    recipe: screen.metadata?.prefabRecipe ?? null,
    themeRef: screen.themeRef,
    artifacts: {
      svg: path.relative(projectDir, svgPath).replaceAll(path.sep, "/"),
      html: path.relative(projectDir, htmlPath).replaceAll(path.sep, "/")
    }
  });

  return {
    outputDir,
    svgPath,
    htmlPath,
    manifestPath
  };
}
