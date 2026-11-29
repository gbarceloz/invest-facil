/**
 * Config dinâmica M04.
 *
 * O app.json continua sendo a fonte dos valores estáveis. Aqui entram somente
 * dados de ambiente que não podem ser fixados no repositório.
 */
module.exports = ({ config }) => {
  const appEnv = process.env.APP_ENV ?? "development";
  const appLinkHost = (process.env.APP_LINK_HOST ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean);

  return {
    ...config,
    extra: {
      ...config.extra,
      appEnv,
      appLinkHosts: appLinkHost,
      // Opcional: só é usado quando um projeto EAS/Firebase existir.
      easProjectId: process.env.EAS_PROJECT_ID ?? "",
    },
  };
};
