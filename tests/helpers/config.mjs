import { stringifyYaml } from "../../suit/core/deck-core-init/scripts/haui-config.mjs";

export const PATHS = {
  src: "src",
  core: "src/core",
  lib: "src/lib",
  hooks: "src/hooks",
  components: "src/components",
  views: "src/views",
  store: "src/store",
  endpointDocs: "docs/endpoints",
};

export const configYaml = (extra = {}, paths = {}, approved = true) =>
  stringifyYaml({ version: 1, paths: { approved, ...PATHS, ...paths }, ...extra });
