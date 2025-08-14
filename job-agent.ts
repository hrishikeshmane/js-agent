import { Stagehand } from "@browserbasehq/stagehand";
import { generateObject, generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import "dotenv/config";

// Import your existing types
import { WorkAuthorizationStatus } from "./types/enums.js";
import { ApplicationResult } from "./types/ApplicationResult.js";
import { ApplicationError } from "./types/Errors.js";
import { JobDetails } from "./types/JobDetails.js";

// User profile interfaces
export interface UserProfile {
  personalInfo: PersonalInfo;
  workExperience: WorkExperience[];
  education: Education[];
  skills: string[];
  preferences: ApplicationPreferences;
}

export interface PersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: Address;
  workAuthorization: WorkAuthorizationStatus;
  resumePath?: string;
  portfolioUrl?: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface WorkExperience {
  company: string;
  position: string;
  startDate: Date;
  endDate?: Date;
  description: string;
  current: boolean;
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  graduationDate: Date;
  gpa?: number;
}

export interface ApplicationPreferences {
  desiredSalary?: number;
  availableStartDate?: Date;
  willingToRelocate: boolean;
  remoteWorkPreference: boolean;
}

const JobFormFieldSchema = z.object({
  fieldType: z.enum([
    "text",
    "select",
    "radio",
    "checkbox",
    "textarea",
    "file",
  ]),
  label: z.string(),
  selector: z.string(),
  value: z.string().optional(),
  options: z.array(z.string()).optional(),
  required: z.boolean().default(false),
});

const JobApplicationPlanSchema = z.object({
  steps: z.array(
    z.object({
      action: z.enum([
        "fill_field",
        "select_option",
        "click_button",
        "upload_file",
        "wait",
      ]),
      description: z.string(),
      selector: z.string().optional(),
      value: z.string().optional(),
      waitTime: z.number().optional(),
    })
  ),
  estimatedTime: z.number(),
  confidence: z.number(),
});

// Model configuration
type ModelProvider = "openai" | "anthropic" | "google";

const getModel = (provider: ModelProvider) => {
  switch (provider) {
    case "openai":
      return openai("gpt-4-turbo");
    case "anthropic":
      return anthropic("claude-3-5-sonnet-20241022");
    case "google":
      return google("gemini-1.5-pro");
    default:
      throw new Error(`Unsupported model provider: ${provider}`);
  }
};

// User info tool
class UserInfoTool {
  private userProfile: UserProfile;

  constructor(userProfile: UserProfile) {
    this.userProfile = userProfile;
  }

  getBasicInfo() {
    return {
      firstName: this.userProfile.personalInfo.firstName,
      lastName: this.userProfile.personalInfo.lastName,
      email: this.userProfile.personalInfo.email,
      phone: this.userProfile.personalInfo.phone,
    };
  }

  getContactInfo() {
    return {
      ...this.userProfile.personalInfo,
      fullAddress: `${this.userProfile.personalInfo.address.street}, ${this.userProfile.personalInfo.address.city}, ${this.userProfile.personalInfo.address.state} ${this.userProfile.personalInfo.address.zipCode}, ${this.userProfile.personalInfo.address.country}`,
    };
  }

  getWorkAuthorization() {
    return {
      status: this.userProfile.personalInfo.workAuthorization,
      requiresSponsorship:
        this.userProfile.personalInfo.workAuthorization ===
        WorkAuthorizationStatus.REQUIRES_SPONSORSHIP,
    };
  }

  getCurrentExperience() {
    const currentJob = this.userProfile.workExperience.find(
      (exp) => exp.current
    );
    return currentJob || this.userProfile.workExperience[0];
  }

  getTotalExperience() {
    const totalMonths = this.userProfile.workExperience.reduce((total, exp) => {
      const startDate = new Date(exp.startDate);
      const endDate = exp.endDate ? new Date(exp.endDate) : new Date();
      const months =
        (endDate.getFullYear() - startDate.getFullYear()) * 12 +
        (endDate.getMonth() - startDate.getMonth());
      return total + months;
    }, 0);
    return Math.round((totalMonths / 12) * 10) / 10; // Years with 1 decimal
  }

  getEducation() {
    return this.userProfile.education.sort(
      (a, b) =>
        new Date(b.graduationDate).getTime() -
        new Date(a.graduationDate).getTime()
    )[0]; // Most recent education
  }

  getSkills() {
    return this.userProfile.skills;
  }

  getPreferences() {
    return this.userProfile.preferences;
  }

  getFullProfile() {
    return this.userProfile;
  }
}

// Main job application agent
export class JobApplicationAgent {
  private stagehand: Stagehand;
  private userInfoTool: UserInfoTool;
  private modelProvider: ModelProvider;

  constructor(
    userProfile: UserProfile,
    modelProvider: ModelProvider = "openai"
  ) {
    this.stagehand = new Stagehand({
      env: "LOCAL", // or 'LOCAL' for local development
      //   headless: false, // Set to true for production
      logger: console.log,
    });
    this.userInfoTool = new UserInfoTool(userProfile);
    this.modelProvider = modelProvider;
  }

  async initialize() {
    await this.stagehand.init();
  }

  async navigateToJob(jobUrl: string) {
    console.log(`Navigating to job posting: ${jobUrl}`);
    await this.stagehand.page.goto(jobUrl);
    // await this.stagehand.page.waitForLoadState("networkidle");
  }

  async analyzeJobForm(): Promise<any> {
    console.log("Analyzing job application form...");

    // Get the current page content
    const pageContent = await this.stagehand.page.content();

    // Define the schema outside the generateObject call
    const formAnalysisSchema = z.object({
      formFields: z.array(JobFormFieldSchema),
      submitButtonSelector: z.string(),
      hasFileUpload: z.boolean(),
      requiresCoverLetter: z.boolean(),
      estimatedComplexity: z.enum(["simple", "medium", "complex"]),
    });

    // Use AI to analyze the form structure
    const model = getModel(this.modelProvider);
    const analysis = await generateObject({
      model,
      output: "array",
      //   schema: formAnalysisSchema,
      prompt: `Analyze this Workday job application form HTML and identify all form fields that need to be filled:

${pageContent}

Focus on:
1. Input fields (text, email, phone, etc.)
2. Select dropdowns
3. Radio buttons
4. Checkboxes
5. Text areas
6. File upload fields
7. The submit/apply button

For each field, determine:
- The field type
- The label/question being asked
- The CSS selector to interact with it
- Whether it's required
- Available options for select/radio fields

Common Workday fields include:
- Personal information (name, email, phone, address)
- Work eligibility questions
- Resume/CV upload
- Cover letter (optional/required)
- Experience level
- Salary expectations
- Start date availability
- Custom screening questions`,
    });
    console.log("analysis", analysis.object);

    return analysis.object;
  }

  async generateApplicationPlan(formAnalysis: any): Promise<any> {
    console.log("Generating application plan...");

    const model = getModel(this.modelProvider);
    const userProfile = this.userInfoTool.getFullProfile();

    // Define the schema outside the generateObject call
    const applicationPlanSchema = JobApplicationPlanSchema;

    const plan = await generateObject({
      model,
      schema: applicationPlanSchema,
      prompt: `Create a step-by-step plan to fill out this job application form using the provided user profile.

      Form Analysis:
      ${JSON.stringify(formAnalysis, null, 2)}

      User Profile:
      ${JSON.stringify(userProfile, null, 2)}

      Generate a detailed plan with specific actions for each form field. Map user profile data to form fields intelligently.

      For each step, specify:
      - The action type (fill_field, select_option, click_button, etc.)
      - A clear description
      - The CSS selector
      - The value to use from the user profile
      - Any wait times if needed

      Handle common mappings:
      - Personal info → form fields
      - Work eligibility → legal questions
      - Experience → screening questions
      - Education → degree/university fields
      - Skills → relevant skill questions

      Provide a confidence score (0-1) for how likely this plan is to succeed.`,
    });

    return plan.object;
  }

  async executeApplicationPlan(plan: any): Promise<boolean> {
    console.log("Executing application plan...");

    try {
      for (const step of plan.steps) {
        console.log(`Executing: ${step.description}`);

        switch (step.action) {
          case "fill_field":
            await this.stagehand.page.act({
              action: `fill "${step.value}" in the field with selector ${step.selector}`,
            });
            break;
          case "select_option":
            await this.stagehand.page.act({
              action: `select "${step.value}" from the dropdown with selector ${step.selector}`,
            });
            break;
          case "click_button":
            await this.stagehand.page.act({
              action: `click the button with selector ${step.selector}`,
            });
            break;
          case "upload_file":
            // Handle file uploads (resume, cover letter)
            await this.handleFileUpload(step.selector, step.value);
            break;
          case "wait":
            await this.stagehand.page.waitForTimeout(step.waitTime || 1000);
            break;
        }

        // Small delay between actions
        await this.stagehand.page.waitForTimeout(500);
      }

      console.log("Application plan executed successfully");
      return true;
    } catch (error) {
      console.error("Error executing application plan:", error);
      return false;
    }
  }

  async handleFileUpload(selector: string, fileType: string) {
    // This would handle resume/cover letter uploads
    // You'd need to have these files prepared beforehand
    console.log(`Handling file upload for ${fileType} at selector ${selector}`);

    // Example file paths - adjust based on your setup
    const filePaths = {
      resume: "./documents/resume.pdf",
      coverLetter: "./documents/cover-letter.pdf",
    };

    const filePath = filePaths[fileType as keyof typeof filePaths];
    if (filePath) {
      await this.stagehand.page.setInputFiles(selector, filePath);
    }
  }

  async handleScreeningQuestions(): Promise<void> {
    console.log("Handling screening questions with AI...");

    // Get current page content to identify screening questions
    const pageContent = await this.stagehand.page.content();
    const model = getModel(this.modelProvider);

    const response = await generateText({
      model,
      prompt: `Analyze this page for custom screening questions and provide appropriate answers based on the user profile.

Page content: ${pageContent}

User profile: ${JSON.stringify(this.userInfoTool.getFullProfile(), null, 2)}

For each screening question found:
1. Identify the question
2. Provide an appropriate answer based on the user's background
3. Specify the selector to interact with

Common screening questions:
- Years of experience with specific technologies
- Willingness to relocate
- Salary expectations
- Start date availability
- Specific skill assessments

Provide answers in JSON format with question, answer, and selector.`,
    });

    // Parse and apply the screening question answers
    try {
      const screeningAnswers = JSON.parse(response.text);
      for (const qa of screeningAnswers) {
        await this.stagehand.page.act({
          action: `answer "${qa.answer}" to the question "${qa.question}"`,
        });
      }
    } catch (error) {
      console.error("Error handling screening questions:", error);
    }
  }

  async applyToJob(
    jobUrl: string,
    jobDetails: JobDetails
  ): Promise<ApplicationResult> {
    const startTime = Date.now();
    const errors: ApplicationError[] = [];
    const screenshots: string[] = [];
    let fieldsCompleted = 0;
    let fieldsTotal = 0;
    let submissionId: string | undefined;

    try {
      console.log(`Starting job application process for: ${jobUrl}`);

      // Take initial screenshot
      //   const initialScreenshot = await this.stagehand.page.screenshot();
      //   screenshots.push(initialScreenshot);

      // Navigate to the job posting
      await this.navigateToJob(jobUrl);

      // Find and click the apply button to start the application
      //   await this.stagehand.page.act({
      //     action: 'click the "Apply" or "Apply Now" button',
      //   });

      // Wait for application form to load
      await this.stagehand.page.waitForTimeout(2000);

      // Take screenshot after form loads
      //   const formScreenshot = await this.stagehand.page.screenshot({
      //     encoding: "base64",
      //   });
      //   screenshots.push(formScreenshot);

      // Analyze the form structure
      const formAnalysis = await this.analyzeJobForm();
      console.log("Form analysis complete:", formAnalysis);
      fieldsTotal = formAnalysis.formFields.length;

      // Generate application plan
      const applicationPlan = await this.generateApplicationPlan(formAnalysis);
      console.log("Application plan generated:", applicationPlan);

      // Execute the application
      const success = await this.executeApplicationPlan(applicationPlan);

      if (success) {
        // Handle any screening questions
        await this.handleScreeningQuestions();

        // Count completed fields
        fieldsCompleted = applicationPlan.steps.filter(
          (step: any) =>
            step.action === "fill_field" || step.action === "select_option"
        ).length;

        // Take final screenshot before submission
        // const finalScreenshot = await this.stagehand.page.screenshot({
        //   encoding: "base64",
        // });
        // screenshots.push(finalScreenshot);

        // Generate submission ID (you might want to extract this from the page)
        submissionId = `APP_${Date.now()}_${Math.random()
          .toString(36)
          .substring(2, 11)}`;

        // Final submit (be careful with this in testing!)
        // await this.stagehand.act({
        //   action: 'click the submit or final apply button'
        // });

        console.log("Job application completed successfully!");

        return {
          success: true,
          jobDetails,
          submissionId,
          errors,
          screenshots,
          duration: Date.now() - startTime,
          fieldsCompleted,
          fieldsTotal,
        };
      } else {
        errors.push({
          type: "EXECUTION_ERROR",
          message: "Failed to execute application plan",
          timestamp: new Date(),
          context: { step: "plan_execution" },
        } as ApplicationError);

        return {
          success: false,
          jobDetails,
          errors,
          screenshots,
          duration: Date.now() - startTime,
          fieldsCompleted,
          fieldsTotal,
        };
      }
    } catch (error) {
      console.error("Error in job application process:", error);

      // Take error screenshot
      //   try {
      //     const errorScreenshot = await this.stagehand.page.screenshot({
      //       encoding: "base64",
      //     });
      //     screenshots.push(errorScreenshot);
      //   } catch (screenshotError) {
      //     console.warn("Failed to take error screenshot:", screenshotError);
      //   }

      errors.push({
        type: "SYSTEM_ERROR",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date(),
        context: {
          error: error instanceof Error ? error.stack : String(error),
        },
      } as ApplicationError);

      return {
        success: false,
        jobDetails,
        errors,
        screenshots,
        duration: Date.now() - startTime,
        fieldsCompleted,
        fieldsTotal,
      };
    }
  }

  async close() {
    await this.stagehand.close();
  }
}

export { UserInfoTool, type ModelProvider };
