const readiness = {
  ready: false,
  database: "checking",
  checkedAt: null,
  errorCode: null,
};

export const getRuntimeReadiness = () => ({ ...readiness });

export const setDatabaseReadiness = ({ ready, errorCode = null } = {}) => {
  readiness.ready = Boolean(ready);
  readiness.database = readiness.ready ? "ready" : "unavailable";
  readiness.checkedAt = new Date().toISOString();
  readiness.errorCode = readiness.ready ? null : errorCode;
};
