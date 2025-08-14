import { JobDetails } from "./JobDetails";
import { ApplicationError } from "./Errors";

export interface ApplicationResult {
  success: boolean;
  jobDetails: JobDetails;
  submissionId?: string;
  errors: ApplicationError[];
  screenshots: string[];
  duration: number;
  fieldsCompleted: number;
  fieldsTotal: number;
}
