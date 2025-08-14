export interface ApplicationError {
  type:
    | "SYSTEM_ERROR"
    | "EXECUTION_ERROR"
    | "VALIDATION_ERROR"
    | "NETWORK_ERROR";
  message: string;
  timestamp: Date;
  context?: Record<string, any>;
}
