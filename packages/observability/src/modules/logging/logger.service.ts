import logger, {
  configureLogger, getLoggerService, type LogBindings, type Logger, type LogLevel
} from "@nexload-sdk/logger";

/**
 * Configures the shared logger for one service. Call it once per runtime, from
 * the service entry point, before the service accepts traffic.
 */
export function configureServiceLogger (service: string): void {
  configureLogger({ service, });
}

function bindService (
  service: string, bindings: LogBindings
): Logger {
  // api and web create loggers at import time, before configureServiceLogger runs, so bind `service`
  // per call: only when the active root does not already emit it. Both SDK children are built once
  // here and cache their pino child per root.
  const bare = logger.child(bindings);
  const bound = logger.child({ ...bindings, service, });
  const log = (level: LogLevel): Logger["info"] => (objOrMsg, msg) => {
    if (!bare.isLevelEnabled(level)) return;
    (getLoggerService() === service ? bare : bound)[level](
      objOrMsg, msg
    );
  };

  return {
    trace: log("trace"), debug: log("debug"), info: log("info"), success: log("success"),
    warn: log("warn"), error: log("error"), fatal: log("fatal"),
    child: (more) => bindService(
      service, { ...bindings, ...more, }
    ),
    isLevelEnabled: (level) => bare.isLevelEnabled(level),
  };
}

export function createServiceLogger (
  service: string, component: string
): Logger {
  return bindService(
    service, { component, }
  );
}
