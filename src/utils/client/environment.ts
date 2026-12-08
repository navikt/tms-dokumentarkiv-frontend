const hostname = window.location.hostname;

const isLocalClientSide = hostname === "localhost" || hostname === "127.0.0.1";
const isDevelopmentClientSide =
  hostname === "intern.dev.nav.no" || hostname.endsWith(".intern.dev.nav.no");
const isAnsattClientSide =
  hostname === "www.ansatt.dev.nav.no" || hostname === "ansatt.dev.nav.no";
const isStagingClientSide = hostname.endsWith(".ansatt.dev.nav.no");

export const getEnvironmentClientSide = () => {
  if (isLocalClientSide) {
    return "local";
  }

  if (isDevelopmentClientSide) {
    return "dev";
  }

  if (isAnsattClientSide) {
    return "ansatt";
  }

  if (isStagingClientSide) {
    return "staging";
  }

  return "prod";
};
