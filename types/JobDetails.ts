export interface JobDetails {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  requirements: string[];
  salary?: {
    min: number;
    max: number;
  };
  remote: boolean;
  postedDate: Date;
}
