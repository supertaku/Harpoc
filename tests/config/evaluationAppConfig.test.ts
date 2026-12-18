import { describe, expect, it } from "@jest/globals";
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const projectRoot = process.cwd();
const expoCli = path.join(projectRoot, "node_modules", "expo", "bin", "cli");
const expoStateDirectory = path.join(
  projectRoot,
  ".tmp",
  "phase3",
  "app-config-tests",
  "expo-home",
);

function readExpoConfig(profile: string, fixture?: string) {
  mkdirSync(expoStateDirectory, { recursive: true });

  const env = { ...process.env };
  delete env.HARPOC_BUILD_PROFILE;
  delete env.HARPOC_EVALUATION_FIXTURE;
  env.HARPOC_BUILD_PROFILE = profile;
  if (fixture !== undefined) env.HARPOC_EVALUATION_FIXTURE = fixture;
  env.EXPO_NO_TELEMETRY = "1";
  env.EXPO_NO_DOTENV = "1";
  env.__UNSAFE_EXPO_HOME_DIRECTORY = expoStateDirectory;

  const result = spawnSync(process.execPath, [expoCli, "config", "--json"], {
    cwd: projectRoot,
    encoding: "utf8",
    env,
    maxBuffer: 1024 * 1024,
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(result.stderr || `expo config exited with ${result.status}`);
  }

  return JSON.parse(result.stdout);
}

describe("isolated Android evaluation app config", () => {
  it("uses the Harpoc label and a distinct app ID with Android backup disabled", () => {
    const config = readExpoConfig("evaluation");

    expect(config.name).toBe("Harpoc");
    expect(config.scheme).toBe("harpoc-evaluation");
    expect(config.android.package).toBe("com.harpoc.app.uievaluation");
    expect(config.android.allowBackup).toBe(false);
    expect(config.extra.harpocEvaluation.fixture).toBe("small");
  });

  it("selects only a supported fixture for evaluation builds", () => {
    expect(readExpoConfig("evaluation", "dense").extra.harpocEvaluation.fixture).toBe("dense");
    expect(() => readExpoConfig("evaluation", "production-data")).toThrow(
      "Unsupported HARPOC_EVALUATION_FIXTURE",
    );
    expect(() => readExpoConfig("production", "dense")).toThrow(
      "available only in the evaluation build profile",
    );
  });

  it("keeps the production identity and security plugins unchanged", () => {
    const config = readExpoConfig("production");
    const sourceConfig = require("../../app.json").expo;

    expect(config.name).toBe(sourceConfig.name);
    expect(config.scheme).toBe(sourceConfig.scheme);
    expect(config.android.package).toBe(sourceConfig.android.package);
    expect(config.android.allowBackup).toBe(sourceConfig.android.allowBackup);
    expect(config.ios).toMatchObject(sourceConfig.ios);
    expect(config.plugins).toEqual(sourceConfig.plugins);
    expect(config.extra?.harpocEvaluation).toBeUndefined();
  });

  it("rejects unsupported build profiles instead of using production", () => {
    expect(() => readExpoConfig("preview")).toThrow("Unsupported HARPOC_BUILD_PROFILE");
  });
});
