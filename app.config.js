const EVALUATION_PROFILE = "evaluation";
const PRODUCTION_PROFILE = "production";
const EVALUATION_APPLICATION_SUFFIX = ".uievaluation";
const EVALUATION_FIXTURES = new Set(["empty", "small", "normal", "dense"]);

function createAppConfig(config, profile, evaluationFixture) {
  if (profile && profile !== EVALUATION_PROFILE && profile !== PRODUCTION_PROFILE) {
    throw new Error(
      `Unsupported HARPOC_BUILD_PROFILE "${profile}". Use "production" or "evaluation".`,
    );
  }

  if (profile !== EVALUATION_PROFILE) {
    if (evaluationFixture) {
      throw new Error("HARPOC_EVALUATION_FIXTURE is available only in the evaluation build profile.");
    }
    return config;
  }

  const fixture = evaluationFixture || "small";
  if (!EVALUATION_FIXTURES.has(fixture)) {
    throw new Error(`Unsupported HARPOC_EVALUATION_FIXTURE "${fixture}". Use empty, small, normal, or dense.`);
  }

  const productionApplicationId = config.android && config.android.package;
  if (!productionApplicationId) {
    throw new Error("Android package must be configured before creating an evaluation build.");
  }

  return {
    ...config,
    name: "Harpoc Evaluation",
    scheme: config.scheme ? `${config.scheme}-evaluation` : "harpoc-evaluation",
    android: {
      ...config.android,
      package: `${productionApplicationId}${EVALUATION_APPLICATION_SUFFIX}`,
      allowBackup: false,
    },
    extra: {
      ...config.extra,
      harpocEvaluation: {
        fixture,
      },
    },
  };
}

module.exports = ({ config }) => {
  const expoConfig = config || require("./app.json").expo;
  return createAppConfig(
    expoConfig,
    process.env.HARPOC_BUILD_PROFILE,
    process.env.HARPOC_EVALUATION_FIXTURE,
  );
};
