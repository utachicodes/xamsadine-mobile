module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      [
        "module-resolver",
        {
          root: ["./"],
          alias: {
            "@": "./",
            "@/components": "./components",
            "@/contexts": "./contexts",
            "@/constants": "./constants",
            "@/hooks": "./hooks",
            "@/lib": "./lib",
          },
        },
      ],
      "react-native-reanimated/plugin",
    ],
  };
};
