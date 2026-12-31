import { createServer } from "vite";

const TEST_FILES = [
  "/tests/worldClock.test.ts",
  "/tests/simulationEngine.test.ts",
  "/tests/saveContracts.test.ts",
  "/tests/worldCatalog.test.ts",
  "/tests/transitAndHours.test.ts",
  "/tests/itemContinuity.test.ts",
  "/tests/activitiesAndEconomy.test.ts",
  "/tests/characterCreation.test.ts",
  "/tests/narrativeAndExams.test.ts",
  "/tests/desktopShell.test.ts",
  "/tests/desktopCommsAndWeb.test.ts",
  "/tests/productionAndValidation.test.ts",
  "/tests/deepPcSimulator.test.ts",
  "/tests/spatialAnchorsAndAudio.test.ts",
  "/tests/pcFleetLiveSim.test.ts",
  "/tests/needsWeatherAndInk.test.ts",
  "/tests/webAudioAndStorylets.test.ts",
  "/tests/gameFlowAndVn.test.ts",
  "/tests/sceneAnchorsAndPbr.test.ts",
  "/tests/motelAndLayeredStage.test.ts",
  "/tests/sceneAtmosphere.test.ts",
  "/tests/sceneDiorama.test.ts",
  "/tests/characterSystemAndStudio.test.ts",
  "/tests/characterBible.test.ts",
  "/tests/painterlyUnifierShader.test.ts",
  "/tests/portraitPbrAndWetness.test.ts",
  "/tests/musicDirectorAndAudioPolish.test.ts",
  "/tests/netpulseInternetCafe.test.ts",
];

const server = await createServer({
  appType: "custom",
  logLevel: "error",
  server: {
    middlewareMode: true,
    hmr: false,
  },
});

let passed = 0;
let failed = 0;

try {
  for (const filePath of TEST_FILES) {
    const mod = await server.ssrLoadModule(filePath);
    const cases = Array.isArray(mod.tests) ? mod.tests : [];

    for (const testCase of cases) {
      try {
        await testCase.run();
        passed += 1;
        console.log(`PASS  ${testCase.name}`);
      } catch (error) {
        failed += 1;
        console.error(`FAIL  ${testCase.name}`);
        console.error(error);
      }
    }
  }
} finally {
  await server.close();
}

console.log(`\nTest summary: ${passed} passed, ${failed} failed`);

if (failed > 0 || passed === 0) {
  process.exit(1);
}
