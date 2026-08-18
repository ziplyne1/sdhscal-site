// keystatic.config.ts
import { config } from "@keystatic/core";

export default config({
  storage: {
    kind: "cloud"
  },
  cloud: {
    project: "ziplight/ziplight-starter"
  }
});
