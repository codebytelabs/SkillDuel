export * from "./worker-protocol.js";
export * from "./sql-runner.js";
export * from "./bug-hunt-runner.js";
export * from "./pyodide-hook.js";

import { runBugHuntInSandbox } from "./bug-hunt-runner.js";
import { createLazyPyodideLoader } from "./pyodide-hook.js";
import { disposeSqlSandboxes, runSqlInSandbox, warmSqlSchema } from "./sql-runner.js";
import type { SandboxWorkerRequest, SandboxWorkerResponse } from "./worker-protocol.js";

const defaultPyodideLoader = createLazyPyodideLoader();

export async function handleSandboxWorkerMessage(
  request: SandboxWorkerRequest
): Promise<SandboxWorkerResponse> {
  switch (request.type) {
    case "sql-warm": {
      const warmed = await warmSqlSchema({
        schemaSql: request.schemaSql,
        seedSql: request.seedSql,
      });
      return {
        id: request.id,
        type: "sql-warm",
        ...warmed,
      };
    }
    case "sql-run": {
      const result = await runSqlInSandbox(request.payload);
      return {
        id: request.id,
        type: "sql-run",
        result,
      };
    }
    case "sql-reset":
    case "dispose": {
      await disposeSqlSandboxes();
      return {
        id: request.id,
        type: request.type,
        ok: true,
      };
    }
    case "bug-hunt-run": {
      const result = await runBugHuntInSandbox(request.payload);
      return {
        id: request.id,
        type: "bug-hunt-run",
        result,
      };
    }
    case "pyodide-status": {
      return {
        id: request.id,
        type: "pyodide-status",
        status: defaultPyodideLoader.getStatus(),
      };
    }
  }
}
