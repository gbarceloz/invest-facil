/**
 * Config plugin M04: App Links e assinatura de release.
 *
 * - APP_LINK_HOST=https://... hosts (separados por vírgula) adiciona o
 *   intent-filter verificado do Android. Sem a variável, só o custom scheme
 *   `investfacil` é mantido.
 * - A assinatura de release lê as credenciais de variáveis de ambiente. Um
 *   build de release sem keystore falha, a menos que o operador peça
 *   explicitamente `-PallowDebugReleaseSigning=true` para um artefato local.
 */
const { withAndroidManifest, withAppBuildGradle, AndroidConfig } = require("expo/config-plugins");

function mainActivity(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  const activities = Array.isArray(application.activity)
    ? application.activity
    : application.activity
      ? [application.activity]
      : [];
  return { application, activity: activities.find((item) => item.$?.["android:name"] === ".MainActivity") };
}

function withAppLinks(config) {
  return withAndroidManifest(config, (mod) => {
    const hosts = (process.env.APP_LINK_HOST ?? "")
      .split(",")
      .map((host) => host.trim())
      .filter(Boolean);
    if (hosts.length === 0) return mod;

    const { activity } = mainActivity(mod.modResults);
    if (!activity) return mod;
    activity["intent-filter"] = Array.isArray(activity["intent-filter"])
      ? activity["intent-filter"]
      : activity["intent-filter"]
        ? [activity["intent-filter"]]
        : [];

    const alreadyPresent = activity["intent-filter"].some(
      (filter) => filter?.$?.["android:autoVerify"] === "true",
    );
    if (alreadyPresent) return mod;

    activity["intent-filter"].push({
      $: { "android:autoVerify": "true" },
      action: [{ $: { "android:name": "android.intent.action.VIEW" } }],
      category: [
        { $: { "android:name": "android.intent.category.DEFAULT" } },
        { $: { "android:name": "android.intent.category.BROWSABLE" } },
      ],
      data: hosts.flatMap((host) =>
        [
          "/app/aprender/aula",
          "/app/aprender/modulo",
          "/app/aprender/quiz",
          "/app/aprender",
          "/app/biblioteca",
          "/app/perfil",
          "/app/progresso",
          "/app/metas",
          "/app/paper",
          "/app/renda-fixa",
          "/app/mercado-financeiro",
          "/app/simulador",
          "/app/bitcoin",
          "/comecar",
          "/entrar",
          "/cadastro",
          "/recuperar-senha",
          "/redefinir-senha",
          "/verificar-email",
        ].map((pathPrefix) => ({
          $: {
            "android:scheme": "https",
            "android:host": host,
            "android:pathPrefix": pathPrefix,
          },
        })),
      ),
    });
    return mod;
  });
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") return mod;
    let gradle = mod.modResults.contents;

    if (!gradle.includes("M04_RELEASE_SIGNING")) {
      const marker = "android {";
      const signingBlock = `${marker}
    // M04_RELEASE_SIGNING: credenciais somente via ambiente; nunca no repositório.
    signingConfigs {
        release {
            def storePath = System.getenv("ANDROID_UPLOAD_KEYSTORE")
            if (storePath) {
                storeFile file(storePath)
                storePassword System.getenv("ANDROID_UPLOAD_STORE_PASSWORD")
                keyAlias System.getenv("ANDROID_UPLOAD_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_UPLOAD_KEY_PASSWORD")
            }
        }
    }
`;
      gradle = gradle.replace(marker, signingBlock);
    }

    // Um release sem keystore de upload não pode sair silenciosamente com a
    // assinatura debug. O opt-in é explícito e só para artefatos locais.
    if (!gradle.includes("M04_RELEASE_GUARD")) {
      gradle = `// M04_RELEASE_GUARD
def m04ReleaseTask = gradle.startParameter.taskNames.any { it.toLowerCase().contains("release") }
if (m04ReleaseTask && !System.getenv("ANDROID_UPLOAD_KEYSTORE") && !project.hasProperty("allowDebugReleaseSigning")) {
    throw new GradleException("Release exige ANDROID_UPLOAD_KEYSTORE e credenciais. Use -PallowDebugReleaseSigning=true apenas para teste local.")
}
${gradle}`;
    }

    // Altera somente o bloco release de buildTypes, não o signingConfigs.release
    // injetado acima nem o buildType debug.
    const buildTypesAt = gradle.indexOf("buildTypes {");
    if (buildTypesAt >= 0) {
      const head = gradle.slice(0, buildTypesAt);
      const tail = gradle.slice(buildTypesAt).replace(
        /(release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        "$1signingConfig System.getenv(\"ANDROID_UPLOAD_KEYSTORE\") ? signingConfigs.release : signingConfigs.debug",
      );
      gradle = head + tail;
    }

    mod.modResults.contents = gradle;
    return mod;
  });
}

module.exports = function withM04Android(config) {
  return withReleaseSigning(withAppLinks(config));
};
